// Reads shell words out of free text for tool-contexts.ts (TRDD-ZY42VOQ1). The text can be a command, a log, source code or serialized JSON, so a quote can carry backslashes and can also never close.
// WHY it is linear: each scan reads one character class, and a closing quote is searched from an opening quote only up to the next quote of the same form. No regex repeats a group that holds a quantifier.
// WHY every search for a quote with its backslashes starts with (?<!\\): without it a run of n backslashes that no quote ends is read again from each of them, which took 7 s for 64 KB.

/** `grouped`: quotes were read as grouping, so one without a body never closes. */
export type Word = { start: number; end: number; bodies: Array<[number, number]>; grouped: boolean }
/** `prose`: the value can also be the next word of a sentence about the command. */
export type Span = { start: number; end: number; quote: string; prose?: boolean }

const BACKSLASHES = /\\*/y
const PLAIN_RUN = /[^\s;|&()\x22\x27\x60\x5c]+/y
const VALUE_RUN = /[^\s\x22\x27\x60\x5c]+/y
const BLANKS = /[ \t]+/y

export const isQuote = (char: string): boolean => char === "\x22" || char === "\x27" || char === "\x60"

/** Whether no letter, digit, underscore or hyphen stands right before `at`, so a name found there is not the end of a longer one. A written backslash-n, r or t is a blank, not a letter. */
export const startsWord = (text: string, at: number): boolean => at === 0 || !/[A-Za-z0-9_-]/.test(text.charAt(at - 1)) || /^\\[nrt]$/.test(text.slice(Math.max(0, at - 2), at))

export function runEnd(re: RegExp, text: string, at: number): number {
  re.lastIndex = at
  return re.test(text) ? re.lastIndex : at
}

/**
 * Where the quote written as `delim` closes, or -1. In serialized text a quote carries the backslashes of its level, and the closing one has the same number. Elsewhere a shell decides: the next single quote
 * closes, and the next other quote that no backslash escapes. `escapes`: a dollar stands before the quote, and then a backslash escapes a single quote too.
 * WHY a quote inside a word must close on its line: an apostrophe in prose never closes, and would take the lines after it into the word.
 */
function closingQuote(text: string, delim: string, from: number, to: number, multiline: boolean, serialized: boolean, escapes: boolean): number {
  const quote = delim.charAt(delim.length - 1)
  for (let at = text.indexOf(quote, from); at !== -1 && at < to; at = text.indexOf(quote, at + 1)) {
    let first = at
    while (first > from && text.charAt(first - 1) === "\\") first--
    const closes = serialized ? at - first === delim.length - 1 : (quote === "\x27" && !escapes) || (at - first) % 2 === 0
    if (closes) return multiline || !text.slice(from, first).includes("\n") ? (serialized ? first : at) : -1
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

// The caret of cmd.exe and the backtick of PowerShell, each at the end of a line. WHY only behind a blank: a backtick right behind a word closes inline code in Markdown.
const CONTINUATION = /(?<=[ \t])[\x60^]\r?\n|\\\r?\n/y
/** The length of an escaped line end at `at`, or 0. */
const continuation = (text: string, at: number): number => runEnd(CONTINUATION, text, at) - at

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

// A written line end and a Windows folder that starts with n look the same (`started\nssh`, `out\new`). The word before them tells them apart only when it cannot be a path.
// WHY the characters of a plain word are listed and not the signs of a path: four lists of path signs in a row each missed one (`--output=.`, `-sSoC:`, `build/out`), and the password after it stayed visible.
const NOT_PLAIN = /[^\p{L}\p{N}_.,:;!?()\x22\x27\x60\x5c -]|\\(?!\\{0,8}[\x22\x27\x60])/u
// Plain characters that still make a path: a drive, a dot folder, or a variable of cmd.exe between exclamation marks.
const PLAIN_PATH = /(?:^|[^A-Za-z]|^-[A-Za-z]+)[A-Za-z]:|(?:^|[^\p{L}\p{N}.)]|^-[A-Za-z]+)\.{1,2}(?:\\{0,8}[\x22\x27\x60])?$|![A-Za-z0-9_]+!/u
// Words with other signs that no folder can follow: a URL, `2>&1` and `/dev/null`.
const NEVER_PATH = /^[\x5c\x22\x27\x60(<]*https?:\/\/[^\x5c]*(?:\\+[\x22\x27\x60])?$|\d>&\d$|\/dev\/null$/
// A path after the backslash: a further backslash or a file extension before the word ends. WHY also a backslash before a quote: `\x27C:\my dir\new\\\x27` ends in one.
const PATH_REST = /[^\s\x22\x27\x60\x5c]*(?:\.[A-Za-z0-9]{1,5}(?![A-Za-z0-9_])|\\{1,8}[^nrt\s\x5c])/y
const WRITTEN_COLOUR = /\\{1,8}(?:u001[bB]|x1[bB]|033|e)\[[0-9;]*[mK]/g
// Written characters that start no folder name in practice: `\u2713` and the slash JSON may escape.
const WRITTEN_CHARACTER = /\\{1,8}(?:u[0-9a-fA-F]{4}|\/)/g
const WRITTEN_BLANKS = /(?:\\[rt]){1,4}$/
/** Whether `word` ends in a closing quote and holds what no Windows path can: a colon and a blank (`"Accept: a/b"`), or a JSON key (`\x27{"a":1}\x27`). WHY: a header is the most common argument before a line end, and reading on hid the options of the next line. */
const isQuotedText = (word: string): boolean => isQuote(word.charAt(word.length - 1)) && (word.includes(": ") || (/["\x27]:/.test(word) && /[}\]]\\*[\x22\x27\x60]$/.test(word)))
/** Whether the backslash and the n before `next` can stand in a Windows path of the word at `start`. WHY unsure means yes: reading on can only hide more, and ending the command there left the password after it visible. */
function inPath(text: string, start: number, at: number, next: number, quotes: boolean): boolean {
  // WHY colour codes, and a written \r or \t at the end, are taken off first: `done\r\n` and `done\u001b[0m\n` are line ends too, and their backslashes would read as a path.
  const word = text.slice(start, at).replace(WRITTEN_COLOUR, "").replace(WRITTEN_CHARACTER, "").replace(WRITTEN_BLANKS, "")
  // WHY not a word that ends in a quote when quotes group nothing: it is the last part of an argument (`"Accept: a/b"`), and the reading that groups judges the whole of it.
  if (!quotes && isQuote(word.charAt(word.length - 1))) return false
  if (NEVER_PATH.test(word) || isQuotedText(word)) return false
  return NOT_PLAIN.test(word) || PLAIN_PATH.test(word) || runEnd(PATH_REST, text, next) > next
}

/** The shell word that starts at `at`, with the inside of each quoted piece and each group. It ends at whitespace, at the end of the command or at `outer`, the quote the command stands in. With `quotes` false a quote groups nothing; with `serialized` false (the command stands in no string) a quote behind a backslash is an ordinary sign. */
export function readWord(text: string, at: number, to: number, outer: string, quotes = true, serialized = true): Word {
  const bodies: Array<[number, number]> = []
  let isPath = false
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
      if (after > i && !serialized) {
        // Outside any string a backslash makes a quote an ordinary sign; two backslashes are one sign, and the quote after them opens.
        i = (after - i) % 2 === 1 ? after + 1 : after
        continue
      }
      const close = quotes ? closingQuote(text, delim, after + 1, to, i === at || /[=$]/.test(text.charAt(i - 1)), serialized, i > at && text.charAt(i - 1) === "$") : -1
      if (close !== -1) bodies.push([after + 1, close])
      i = close === -1 ? after + 1 : close + delim.length
    } else if (after > i) {
      // A written line end of the string around the command ends it, but the same two characters also stand in a Windows path (`C:\new\a.txt`, `.\notes.txt`).
      if (serialized && !isPath && (after - i) % 2 === 1 && text.charAt(after) === "n") {
        if (!inPath(text, at, i, after + 1, quotes)) break
        // WHY it is kept: judging a long word again at each of its line ends would cost the square of its length.
        isPath = true
      }
      // An escaped sign or blank belongs to the word, also with the backslash doubled in serialized text. WHY not a blank before a hyphen: in `C:\tmp\ -u a:<v>` the backslash ends a Windows folder and an option follows.
      const escapes = /\s/.test(text.charAt(after)) ? (serialized || (after - i) % 2 === 1) && /^[ \t][^\s-]/.test(text.slice(after, after + 2)) : true
      i = after + (escapes ? 1 : 0)
    } else {
      i = Math.max(runEnd(PLAIN_RUN, text, i), i + 1)
    }
  }
  return { start: at, end: Math.min(i, to), bodies, grouped: quotes }
}

/** The end of the unquoted run that starts at `at`. A backslash that escapes a sign or a blank (`pa\$word`, `pass\ word`) is a part of it; one before n, r, t or u reads as an escape of serialized text, and one before a quote is left to the caller. */
function plainEnd(text: string, at: number, to: number): number {
  let end = runEnd(VALUE_RUN, text, at)
  while (end < to && text.charAt(end) === "\\") {
    const after = runEnd(BACKSLASHES, text, end)
    if (after >= to || /[\nnrtu\x22\x27\x60]/.test(text.charAt(after))) break
    // A blank inside the word is an escaped one: readWord ends the word at any other.
    end = runEnd(VALUE_RUN, text, /\s/.test(text.charAt(after)) ? after + 1 : after)
  }
  return Math.min(end, to)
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
  return { start, end: plainEnd(text, start, word.end), quote: "" }
}

// What follows the string around a command: `"... -p pw","next":"x"`, `"... -p pw"); f("x")`, `"... -p" + pw + "..."`.
const AFTER_STRING = /[\s,:;{}()[\]+.]/
// Right behind the option a password can start with a bracket, and code cannot.
const AFTER_OPTION = /[\s,;)+.]/
const SENTENCE_END = /[,.;:!?)}\]]*/y

/** Where the line at `at` ends, or the string around it: at the first quote in `open`. */
function lineEnd(text: string, at: number, open: ReadonlySet<string>): number {
  const line = text.indexOf("\n", at)
  const rest = text.slice(at, line === -1 ? text.length : line)
  for (const quote of rest.matchAll(/(?<!\\)\\*[\x22\x27\x60]/g)) if (open.has(quote[0])) return at + quote.index
  return at + rest.trimEnd().length
}
/** `value` up to its first line end. WHY: a password has one line, and a quote opened in prose can close at an apostrophe many lines later. */
function firstLine(text: string, value: Span): Span {
  const line = text.slice(value.start, value.end).search(/\r?\n/)
  return line === -1 ? value : { ...value, end: value.start + line }
}

/**
 * The password that starts at `at` and runs to the end of `word`, through every piece a shell joins: admin:"<v>" with the quotes around the password only, pa"ss"word in pieces, pass\ word with an escaped blank.
 * One piece is given without its quotes, more pieces with them.
 * WHY not valueAt: that ends at the first quote, so a password quoted on its own, the usual way to protect its special characters, stayed visible.
 * WHY `open` (the quotes opened on the line before the command and not closed): only such a quote can end the string around the command, so only there is the text after it read as code. Guessing from the
 * text after the quote alone took a password piece like \x27(9)\x27 for code and left it visible.
 */
export function joinedValueAt(text: string, word: Word, at: number, open: ReadonlySet<string>): Span | undefined {
  const pieces: Array<{ inner: Span; start: number; end: number }> = []
  let pos = at
  let next = 0
  const around = word.bodies.find(([start, end]) => start <= at && at <= end && isQuote(text.charAt(start - 1)))
  if (around !== undefined) {
    pos = runEnd(BACKSLASHES, text, around[1]) + 1
    if (around[1] > at) pieces.push({ inner: { start: at, end: around[1], quote: text.charAt(pos - 1) }, start: at, end: pos })
  }
  while (pos < word.end) {
    // The dollar of $"..." and of the same form with single quotes belongs to the quote.
    const dollar = text.charAt(pos) === "$" && isQuote(text.charAt(runEnd(BACKSLASHES, text, pos + 1))) ? 1 : 0
    const inside = runEnd(BACKSLASHES, text, pos + dollar) + 1
    if (isQuote(text.charAt(inside - 1))) {
      const delim = text.slice(pos + dollar, inside)
      // The bodies stand in order, so each is passed once.
      while (next < word.bodies.length && word.bodies[next]![0] < inside) next++
      const body = word.bodies[next]?.[0] === inside ? word.bodies[next] : undefined
      if (open.has(delim) && (body === undefined || (pieces.length > 0 ? AFTER_STRING : AFTER_OPTION).test(text.charAt(body[0])))) break
      if (body === undefined) {
        // A quote that never closes, in a cut line: the text behind it still belongs to the password, and when it opens the password, so do the blanks up to the end of the line.
        // WHY only a bare quote outside a string: there a backslash makes it an ordinary sign, which opens nothing.
        if (word.grouped && pieces.length === 0 && (delim.length === 1 || open.size > 0)) return { start: inside, end: lineEnd(text, inside, open), quote: "" }
        pos = inside
        continue
      }
      const end = runEnd(BACKSLASHES, text, body[1]) + 1
      if (body[1] > body[0]) pieces.push({ inner: { start: body[0], end: body[1], quote: text.charAt(inside - 1) }, start: pos, end })
      pos = end
      continue
    }
    if (pieces.length > 0 && runEnd(SENTENCE_END, text, pos) >= word.end) break
    const end = plainEnd(text, pos, word.end)
    if (end <= pos) break
    pieces.push({ inner: { start: pos, end, quote: "" }, start: pos, end })
    pos = end
  }
  const first = pieces[0]
  const last = pieces.at(-1)
  if (first === undefined || last === undefined) return undefined
  const whole = pieces.length === 1 || text.slice(first.inner.start, first.inner.end).includes("\n")
  return firstLine(text, whole ? first.inner : { start: first.start, end: last.end, quote: "" })
}
