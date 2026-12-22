// Reads shell words out of free text for tool-contexts.ts (TRDD-ZY42VOQ1). The text can be a command, a log, source code or serialized JSON, so a quote can carry backslashes and can also never close.
// WHY it is linear: each scan reads one character class, and a closing quote is searched from an opening quote only up to the next quote of the same form. No regex repeats a group that holds a quantifier.

export type Word = { start: number; end: number; bodies: Array<[number, number]> }
export type Span = { start: number; end: number; quote: string }

const BACKSLASHES = /\\*/y
const PLAIN_RUN = /[^\s;|&()\x22\x27\x60\x5c]+/y
const VALUE_RUN = /[^\s\x22\x27\x60\x5c]+/y
const BLANKS = /[ \t]+/y

export const isQuote = (char: string): boolean => char === "\x22" || char === "\x27" || char === "\x60"

/** Whether no letter, digit, underscore or hyphen stands right before `at`, so a name found there is not the end of a longer one. */
export const startsWord = (text: string, at: number): boolean => at === 0 || !/[A-Za-z0-9_-]/.test(text.charAt(at - 1))

export function runEnd(re: RegExp, text: string, at: number): number {
  re.lastIndex = at
  return re.test(text) ? re.lastIndex : at
}

/**
 * Where the quote written as `delim` (a quote, with the backslashes in front of it in serialized text) closes, or -1.
 * WHY a quote inside a word must close on its line: an apostrophe in prose never closes, and would take the lines after it into the word.
 */
function closingQuote(text: string, delim: string, from: number, to: number, multiline: boolean): number {
  const quote = delim.charAt(delim.length - 1)
  for (let at = text.indexOf(quote, from); at !== -1 && at < to; at = text.indexOf(quote, at + 1)) {
    let first = at
    while (first > from && text.charAt(first - 1) === "\\") first--
    if (at - first === delim.length - 1) return multiline || !text.slice(from, first).includes("\n") ? first : -1
  }
  return -1
}

/**
 * Whether the command ends at `at`. WHY a separator in the middle of a word does not end it: `curl https://h/a?x=1&y=2 -u a:<v>` is written without quotes in docs and logs, and ending there left the password visible.
 * Reading too far can only hide more; ending too soon leaks.
 */
function endsCommand(text: string, at: number, inWord: boolean): boolean {
  const char = text.charAt(at)
  if (char === "\n" || char === "(" || char === ")") return true
  if (char !== ";" && char !== "|" && char !== "&") return false
  const next = text.charAt(at + 1)
  if (char === "&" && (text.charAt(at - 1) === ">" || next === ">")) return false
  return !inWord || next === "" || next === char || /\s/.test(next)
}

/** The length of a line end escaped with a backslash at `at`, or 0. */
const continuation = (text: string, at: number): number => (text.startsWith("\\\n", at) ? 2 : text.startsWith("\\\r\n", at) ? 3 : 0)

/** The position after the blanks and escaped line ends at `at`. */
export function skipBlanks(text: string, at: number): number {
  for (;;) {
    const next = runEnd(BLANKS, text, at)
    const line = continuation(text, next)
    if (line === 0) return next
    at = next + line
  }
}

// The furthest a group is read for its closing parenthesis. A bound, because many groups that never close would each read the rest of the text.
const GROUP_REACH = 512
/** The end of the group whose parenthesis stands at `at` (`$(...)`, `<(...)`, `a(...)`), or -1 when it does not close. A parenthesis in quotes does not count. */
function groupEnd(text: string, at: number, to: number): number {
  let open = 0
  let quote = ""
  for (let i = at; i < Math.min(to, at + GROUP_REACH); i++) {
    const char = text.charAt(i)
    if (quote !== "") quote = char === quote ? "" : quote
    else if (isQuote(char)) quote = char
    else if (char === "(") open++
    else if (char === ")" && --open === 0) return i + 1
  }
  return -1
}

/** The shell word that starts at `at`, with the inside of each quoted piece and each group. It ends at whitespace, at the end of the command or at `outer`, the quote the command stands in. With `quotes` false a quote groups nothing. */
export function readWord(text: string, at: number, to: number, outer: string, quotes = true): Word {
  const bodies: Array<[number, number]> = []
  let i = at
  while (i < to) {
    if (i > at && text.charAt(i) === "(") {
      const group = groupEnd(text, i, to)
      if (group !== -1) bodies.push([i + 1, group - 1])
      i = group === -1 ? i + 1 : group
      continue
    }
    if (/\s/.test(text.charAt(i)) || endsCommand(text, i, i > at) || continuation(text, i) > 0) break
    const after = runEnd(BACKSLASHES, text, i)
    if (after < to && isQuote(text.charAt(after))) {
      const delim = text.slice(i, after + 1)
      if (delim === outer) break
      const close = quotes ? closingQuote(text, delim, after + 1, to, i === at || text.charAt(i - 1) === "=") : -1
      if (close !== -1) bodies.push([after + 1, close])
      i = close === -1 ? after + 1 : close + delim.length
    } else if (after > i) {
      // An odd run escapes the character after it.
      i = after + ((after - i) % 2 === 1 && !/\s/.test(text.charAt(after)) ? 1 : 0)
    } else {
      i = Math.max(runEnd(PLAIN_RUN, text, i), i + 1)
    }
  }
  return { start: at, end: Math.min(i, to), bodies }
}

/** The value written at `at` inside `word`: the inside of a quoted piece, or the run up to a quote, whitespace or the end of the word. */
export function valueAt(text: string, word: Word, at: number): Span {
  const after = runEnd(BACKSLASHES, text, at)
  const quote = text.charAt(after)
  let start = at
  if (after < word.end && isQuote(quote)) {
    const body = word.bodies.find(([from]) => from === after + 1)
    if (body !== undefined) return { start: body[0], end: body[1], quote }
    start = after + 1
  }
  let end = runEnd(VALUE_RUN, text, start)
  // `pa\$word`: the backslash escapes a sign of the password. Before a letter or a digit it is an escape of serialized text (backslash-n), which ends the value.
  while (end + 1 < word.end && text.charAt(end) === "\\" && !/[\sA-Za-z0-9\x22\x27\x60\x5c]/.test(text.charAt(end + 1))) end = runEnd(VALUE_RUN, text, end + 1)
  return { start, end: Math.min(end, word.end), quote: "" }
}
