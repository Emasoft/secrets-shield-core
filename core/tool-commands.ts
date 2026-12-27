// The password arguments of command-line tools (TRDD-ZY42VOQ1, secrets-shield-core#7 request 3; the owner approved them on 2026-12-22): sshpass -p, docker login -p, curl -u, openssl -k / -K / -pass
// and the glued -p of the mysql family. WHY a reader of its own: such a value has no secret name beside it, so only the place it stands in tells what it is.
// Every position of a tool name is listed once and a command walk never reads a word twice, so the cost is linear.

import { isQuote, joinedValueAt, readWord, skipBlanks, startsWord, type Span, type Word } from "./shell-words"

// WHY the character before the name is checked by startsWord and not by a lookbehind here: a lookbehind is tried at every position of the text and made this scan the main cost of the pass.
// The name can close a quoted path: `"/usr/bin/curl" -u a:<v>`.
const TOOL = /(?:curl|sshpass|docker|openssl|mysql|mysqldump|mysqladmin|mysqlcheck|mysqlimport|mysqlshow|mariadb|mariadb-dump|mariadb-admin)(?:\.exe)?(?=[ \t]|\\\r?\n|\\*[\x22\x27\x60][ \t])/g
// A name can also follow a separator inside a word (`x;docker login`), because shell-words.ts goes on over it.
const TOOL_WORD = /(?:^|[\/\x5c;|&(=\x22\x27\x60])(sshpass|docker|curl|openssl|mysql|mysqldump|mysqladmin|mysqlcheck|mysqlimport|mysqlshow|mariadb|mariadb-dump|mariadb-admin)(?:\.exe)?\\*[\x22\x27\x60]?$/
// Every name TOOL accepts holds one of these.
const TOOL_LITERALS = ["sshpass", "docker", "curl", "openssl", "mysql", "mariadb"]
// Quotes nested deeper than this are not opened: each level reads its text again.
const MAX_DEPTH = 8

/** Reads the password from the argument that starts at `at` inside `word`; `open` holds the quotes of the strings the command stands in. */
type Read = (text: string, word: Word, at: number, open: ReadonlySet<string>) => Span | undefined

const MARK = /\[JANITOR-REDACTED:[A-Za-z0-9_-]+\]/g
/** The part after the colon of `user:password`. The user can be a marker or hold one (`svc-<token>:<v>`), which has a colon itself, and can hold a quote (`"o\x27brien:<v>"`), but not the one that ends the string around the command. */
const passwordOf: Read = (text, word, at, open) => {
  const raw = text.slice(at, word.end)
  const colon = raw.replace(MARK, each => "-".repeat(each.length)).indexOf(":")
  if (colon === -1) return undefined
  for (const quote of raw.slice(0, colon).matchAll(/(?<!\\)\\*[\x22\x27\x60]/g)) if (quote.index > 0 && open.has(quote[0])) return undefined
  return joinedValueAt(text, word, at + colon + 1, open)
}
const PASS_PREFIX = /^\\*[\x22\x27\x60]?pass:/
/** The part after `pass:` of an openssl password argument. `env:`, `file:`, `fd:` and `stdin` name a place, not the password. */
const passphraseOf: Read = (text, word, at, open) => {
  const prefix = PASS_PREFIX.exec(text.slice(at, word.end))?.[0]
  return prefix === undefined ? undefined : joinedValueAt(text, word, at + prefix.length, open)
}
const asIs: Read = joinedValueAt
/** The argument of `docker login -p`, a phrase that prose also uses (`docker login -p with a literal credential`). WHY not of `sshpass -p`: a weak password can be such a word (`sshpass -p with ssh host`), and prose about sshpass is rare. */
const maybeProse: Read = (text, word, at, open) => {
  const value = joinedValueAt(text, word, at, open)
  return value === undefined ? undefined : { ...value, prose: true }
}

// -u and -U (the proxy), also after short flags that take no value (`-sSu`, `-nu`). WHY every such flag is listed: one that is not ends the search, and the password after u stayed visible.
const CURL_USER = /^-[0-46aBfgGiIjJklLMnNOpqRsSvVZ#]*[uU]/
const CURL_USER_LONG = /^--(?:proxy-)?user(?:=|$)/
const OPENSSL_CIPHER = /^(?:enc|aes|des|bf|blowfish|camellia|rc[245]|cast|seed|idea|aria|sm4|chacha)/
// Long options written with one dash by mistake, and the options of find (`find /var/lib/mysql -print`); `-p` glued to the rest would read as a password.
const MYSQL_NOT_PASSWORD = /^-p(?:ort|rotocol|rompt|ager|ipe|lugin|(?:rint|rint0|rintf|erm|ath|rune|id)$)/
// `docker run -p8080:80`, read by mysql when its name stands earlier in the command.
const PORT_MAPPING = /^-p[\d.:]+:\d+(?:\/(?:tcp|udp))?$/
// `docker exec mysql ssh -p2222 host`: after one of these commands a glued -p with up to 5 digits is a port.
const PORT_TOOL = /(?:^|[\/\x5c;|&(=\x22\x27\x60])(?:ssh|scp|sftp|autossh|mosh|ssh-copy-id|ssh-keyscan|nmap)$/
const PORT = /^-p\d{1,5}$/
const LONG_OPTION = /^--[a-z][a-z-]*$/
/** `raw` without the quotes and brackets that close the text around the command. WHY: the last word of a command in serialized JSON is `-print"}`, and an option or a port was not recognised there. */
const bare = (raw: string): string => raw.replace(/[\x22\x27\x60\x5c)\]},;]{1,16}$/, "")

type Take = { read: Read; at: number }
const NEXT = -1
/** What `raw`, a word of the command of `tool`, takes as its password: a value glued at `at` characters, or (NEXT) the next word. */
function takes(tool: string, sub: string, raw: string): Take | undefined {
  if (tool === "sshpass") return raw === "-p" ? { read: asIs, at: NEXT } : raw.startsWith("-p") ? { read: asIs, at: 2 } : undefined
  if (tool === "docker") {
    if (sub !== "login") return undefined
    if (raw === "-p" || raw === "--password") return { read: maybeProse, at: NEXT }
    if (raw.startsWith("--password=")) return { read: asIs, at: 11 }
    return raw.startsWith("-p") ? { read: asIs, at: raw.charAt(2) === "=" ? 3 : 2 } : undefined
  }
  if (tool === "curl") {
    const flag = (CURL_USER.exec(raw) ?? CURL_USER_LONG.exec(raw))?.[0]
    if (flag === undefined) return undefined
    return { read: passwordOf, at: flag.length === raw.length && !flag.endsWith("=") ? NEXT : flag.length }
  }
  if (tool === "openssl") {
    if (raw === "-pass" || raw === "-passin" || raw === "-passout") return { read: passphraseOf, at: NEXT }
    return (raw === "-k" || raw === "-K") && OPENSSL_CIPHER.test(sub) ? { read: asIs, at: NEXT } : undefined
  }
  // The mysql family. WHY glued only: `mysql -p name` reads `name` as the database and asks for the password.
  if (raw.startsWith("--password=")) return { read: asIs, at: 11 }
  return raw.startsWith("-p") && raw.length > 2 && !MYSQL_NOT_PASSWORD.test(bare(raw)) && !PORT_MAPPING.test(bare(raw)) ? { read: asIs, at: 2 } : undefined
}

// The options of docker itself that take the next word; any other one before the subcommand is a switch. WHY a list: `docker -D login -p <v>` read the word login as the value of -D, and the password stayed visible.
const DOCKER_VALUE_OPTION = /^(?:--(?:config|context|host|log-level|tlscacert|tlscert|tlskey)|-D*[cHl])$/
/** Whether the word after the option `raw` can be its value, so it is not the subcommand. WHY sshpass has a list: the command it runs follows its options, and only -f, -d and -P take a value. */
const takesValue = (tool: string, raw: string): boolean => (tool === "sshpass" ? /^-[fdP]$/.test(raw) : tool === "docker" ? DOCKER_VALUE_OPTION.test(raw) : raw.startsWith("-") && !raw.includes("="))

/** What one tool named in a command has read so far. `ports`: a later command of the same line takes -p for a port. */
type Reading = { sub: string; afterFlag: boolean; pending: Read | undefined; ended: boolean; ports: boolean }

/** One pass over a text: the positions of the tool names, the strings around each, whether a quote groups words, and the values found. */
type Scan = { text: string; tools: readonly number[]; around: ReadonlyMap<number, Around>; quotes: boolean; out: Span[] }
const NO_STRING: Around = { open: new Set(), string: -1 }
// Strings inside strings deeper than this are not decoded: each level reads its text again.
const MAX_LEVEL = 3
const OPEN_QUOTE = /^\\*[\x22\x27\x60]/
const CLOSE_QUOTE = /(?<!\\)\\*[\x22\x27\x60]$/

/** The password `word` gives to `tool`, if any, and the next step of its reading. */
function readArgument(text: string, tool: string, reading: Reading, word: Word, open: ReadonlySet<string>): Span | undefined {
  const { pending } = reading
  reading.pending = undefined
  // WHY also a word that starts with a hyphen: the tools take the next word whatever it is, so `sshpass -p -x9...` is a password. A plain long option is not one (`docker login -p --password-stdin`).
  if (pending !== undefined && !LONG_OPTION.test(bare(text.slice(word.start, word.end)))) return pending(text, word, word.start, open)
  // The option can stand in quotes of its own: `curl "-u" a:<v>`, `mysql "-p<v>"`.
  const written = text.slice(word.start, word.end)
  const lead = OPEN_QUOTE.exec(written)?.[0].length ?? 0
  const raw = lead === 0 ? written : written.slice(lead).replace(CLOSE_QUOTE, "")
  if (!reading.afterFlag && PORT_TOOL.test(raw)) reading.ports = true
  const take = reading.ports && PORT.test(bare(raw)) ? undefined : takes(tool, reading.sub, raw)
  if (take === undefined) {
    if (!raw.startsWith("-") && reading.sub === "" && !reading.afterFlag) {
      // The first plain word: the subcommand of docker and openssl, or the command sshpass runs, whose options are not its own.
      reading.sub = raw.slice(0, 64)
      reading.ended = tool === "sshpass"
    }
    reading.afterFlag = takesValue(tool, raw)
    return undefined
  }
  reading.afterFlag = false
  if (take.at !== NEXT) return take.read(text, word, word.start + lead + take.at, open)
  reading.pending = take.read
  return undefined
}
/**
 * Reads the command at `from` word by word and returns where it ends.
 * WHY every tool named in it reads every later word, and no word ends the reading of another tool: a name can be a command (`docker exec db mysql -py`), but also a user, a host, a file or the end of a URL
 * (`sudo -u mysql curl -u a:<v>`, `curl https://host/docker -u a:<v>`), and the text does not say which. Picking one left the password of the other visible, twice. There are at most as many readings as tool names.
 */
function readCommand(scan: Scan, from: number, to: number, outer: string, depth: number): number {
  const { text, out } = scan
  let at = from
  const { open } = scan.around.get(from) ?? NO_STRING
  const readings = new Map<string, Reading>()
  while (at < to) {
    // The quote the command stands in groups nothing either in the second reading: `run "curl -H "Accept: x" -u a:<v>"` holds the same quote inside.
    const word = readWord(text, skipBlanks(text, at), to, scan.quotes ? outer : "", scan.quotes, open.size > 0)
    if (word.end <= word.start) break
    at = word.end
    if (depth < MAX_DEPTH) for (const [start, end] of word.bodies) readCommands(scan, start, end, depth + 1)
    const raw = text.slice(word.start, word.end)
    for (const [tool, reading] of readings) {
      const value = reading.ended ? undefined : readArgument(text, tool, reading, word, open)
      if (value !== undefined && value.end > value.start) out.push(value)
    }
    const named = TOOL_WORD.exec(raw.slice(-64))?.[1]
    if (named === undefined) continue
    // WHY a reading that already knows its subcommand is kept: in `docker login host/docker -p <v>` the second name is an address, not a new command.
    const held = readings.get(named)
    if (held !== undefined && !held.ended && (held.sub === "login" || OPENSSL_CIPHER.test(held.sub))) continue
    readings.set(named, { sub: "", afterFlag: false, pending: undefined, ended: false, ports: false })
  }
  return Math.max(at, from + 1)
}

/** Reads each command that starts at a tool name inside text[from, to). */
function readCommands(scan: Scan, from: number, to: number, depth: number): void {
  const { text, tools } = scan
  let low = 0
  let high = tools.length
  while (low < high) {
    const middle = (low + high) >> 1
    if (tools[middle]! < from) low = middle + 1
    else high = middle
  }
  let at = from
  for (let i = low; i < tools.length && tools[i]! < to; i++) {
    const start = tools[i]!
    if (start < at) continue
    // The quote the command stands in, with its backslashes, when the tool name opens it.
    let first = start
    if (start > from && isQuote(text.charAt(start - 1))) {
      first = start - 1
      while (first > from && text.charAt(first - 1) === "\\") first--
    }
    at = readCommand(scan, start, to, text.slice(first, start), depth)
  }
}

/** The strings a tool name stands in: the quotes opened before it on its line and not closed, each with its backslashes, and where the text of the outermost one starts (-1: in no string). */
type Around = { open: ReadonlySet<string>; string: number }

/**
 * The strings around each tool position. WHY the outermost quote is followed on its own: inside it any other quote is text (`echo "it\x27s up" && curl ...`), so nothing in it can still be open once it closes.
 * WHY an apostrophe between two letters opens nothing: it is one of prose.
 */
function stringsAround(text: string, tools: readonly number[], multiline = false): ReadonlyMap<number, Around> {
  const found = new Map<number, Around>()
  let outer = ""
  let start = -1
  let inner = new Set<string>()
  let i = 0
  const upTo = (at: number): void => {
    for (; i < tools.length && tools[i]! < at; i++) found.set(tools[i]!, outer === "" ? NO_STRING : { open: new Set([outer, ...inner]), string: start })
  }
  // WHY at most 7 backslashes: that is three levels of serialized text; without a bound the set, copied for each tool, could grow with the text.
  for (const match of text.matchAll(/(?<!\\)\\*[\x22\x27\x60]|\n/g)) {
    const end = match.index + match[0].length
    const quote = match[0].charAt(match[0].length - 1)
    upTo(end)
    const isPlain = match[0].length % 2 === 1
    if (quote === "\n" && multiline) continue
    if (quote === "\n" || (quote === outer && isPlain)) {
      outer = ""
      start = -1
      inner = new Set()
    } else if (quote === "\x27" && isPlain && /[A-Za-z]/.test(text.charAt(end - 2)) && /[A-Za-z]/.test(text.charAt(end)) && !inner.has(match[0])) {
      continue
    } else if (outer === "") {
      if (!isPlain) continue
      outer = quote
      start = end
    } else if (match[0].length <= 8 && !inner.delete(match[0])) {
      inner.add(match[0])
    }
  }
  upTo(Infinity)
  return found
}

/** The content of the string whose text starts at `start` and holds position `at`, without its escapes, and for each character of it (and its end) the place in `text`. */
function decodeString(text: string, start: number, at: number, multiline: boolean): { content: string; places: number[] } {
  const quote = text.charAt(start - 1)
  let end = at
  while (end < text.length && (multiline || text.charAt(end) !== "\n") && text.charAt(end) !== quote) end += text.charAt(end) === "\\" ? 2 : 1
  end = Math.min(end, text.length)
  const places: number[] = []
  let content = ""
  for (let i = start; i < end; ) {
    places.push(i)
    const next = text.charAt(i + 1)
    if (text.charAt(i) !== "\\" || i + 1 >= end) {
      content += text.charAt(i)
      i++
    } else if (next === "u" && /^[0-9a-fA-F]{4}$/.test(text.slice(i + 2, i + 6)) && i + 6 <= end) {
      content += String.fromCharCode(parseInt(text.slice(i + 2, i + 6), 16))
      i += 6
    } else {
      content += next === "n" ? "\n" : next === "r" ? "\r" : next === "t" ? "\t" : next
      i += 2
    }
  }
  places.push(end)
  return { content, places }
}

/** Every password argument of the tools above in `text`, in no fixed order. */
export function toolPasswords(text: string, level = 0): Span[] {
  const out: Span[] = []
  // WHY the includes() checks: a text that names no tool takes no scan by TOOL.
  if (!TOOL_LITERALS.some((name) => text.includes(name))) return out
  const tools = [...text.matchAll(TOOL)].map((match) => match.index).filter((at) => startsWord(text, at))
  const around = stringsAround(text, tools)
  readCommands({ text, tools, around, quotes: true, out }, 0, text.length, 0)
  // WHY a second reading in which a quote groups nothing: in prose, a cut log line or a broken command a quote never closes, or closes at the quote of another line, and the first reading then takes the option
  // and its password for quoted text. No text says which reading is right, so what either finds is hidden (as QUOTE_READINGS does for the cookies of curl).
  if (/[\x22\x27\x60]/.test(text)) readCommands({ text, tools, around, quotes: false, out }, 0, text.length, 0)
  if (level === MAX_LEVEL) return out
  // WHY a third one, of each string on its own and without its escapes: a command in JSON, in source code or in `sh -c "..."` has two levels of quotes and backslashes, and a reader of the raw text can only guess
  // which level a backslash belongs to. Each string is decoded once, so a level costs one pass over the text.
  readStrings(text, tools, around, false, level, out)
  // A string can also go on over lines, as in a script inside `sh -c "..."`. WHY that is read apart: in prose one quote that never closes would turn every later line inside out.
  if (text.includes("\n")) readStrings(text, tools, stringsAround(text, tools, true), true, level, out)
  return out
}

/** Reads each string that holds a tool name as a text of its own and adds what it finds to `out`. */
function readStrings(text: string, tools: readonly number[], around: ReadonlyMap<number, Around>, multiline: boolean, level: number, out: Span[]): void {
  let done = 0
  for (const at of tools) {
    const start = around.get(at)?.string ?? -1
    if (start === -1 || at < done) continue
    const { content, places } = decodeString(text, start, at, multiline)
    done = places[places.length - 1]!
    for (const span of toolPasswords(content, level + 1)) out.push({ ...span, start: places[span.start]!, end: places[span.end]! })
  }
}
