// The password arguments of command-line tools (TRDD-ZY42VOQ1, secrets-shield-core#7 request 3; the owner approved them on 2026-12-22): sshpass -p, docker login -p, curl -u, openssl -k / -K / -pass
// and the glued -p of the mysql family. WHY a reader of its own: such a value has no secret name beside it, so only the place it stands in tells what it is.
// Every position of a tool name is listed once and a command walk never reads a word twice, so the cost is linear.

import { isQuote, readWord, skipBlanks, startsWord, valueAt, type Span } from "./shell-words"

// WHY the character before the name is checked by startsWord and not by a lookbehind here: a lookbehind is tried at every position of the text and made this scan the main cost of the pass.
const TOOL = /(?:sshpass|docker|curl|openssl|mysql|mysqldump|mysqladmin|mysqlcheck|mysqlimport|mysqlshow|mariadb|mariadb-dump|mariadb-admin)(?:\.exe)?(?=[ \t]|\\\r?\n)/g
const TOOL_WORD = /(?:^|\/)(sshpass|docker|curl|openssl|mysql|mysqldump|mysqladmin|mysqlcheck|mysqlimport|mysqlshow|mariadb|mariadb-dump|mariadb-admin)(?:\.exe)?$/
// Every name TOOL accepts holds one of these.
const TOOL_LITERALS = ["sshpass", "docker", "curl", "openssl", "mysql", "mariadb"]
// Quotes nested deeper than this are not opened: each level reads its text again.
const MAX_DEPTH = 8

type Read = (text: string, value: Span) => Span | undefined

const MARK_START = /^\[JANITOR-REDACTED:[A-Za-z0-9_-]+\]/
/** The part after the colon of `user:password`. The user can be a marker, which holds a colon itself. */
const passwordOf: Read = (text, value) => {
  const whole = text.slice(value.start, value.end)
  const colon = whole.indexOf(":", MARK_START.exec(whole)?.[0].length ?? 0)
  return colon === -1 ? undefined : { ...value, start: value.start + colon + 1 }
}
/** The part after `pass:` of an openssl password argument. `env:`, `file:`, `fd:` and `stdin` name a place, not the password. */
const passphraseOf: Read = (text, value) => (text.startsWith("pass:", value.start) ? { ...value, start: value.start + 5 } : undefined)
const asIs: Read = (_text, value) => value

// -u and -U (the proxy), also after short flags that take no value (`-sSu`).
const CURL_USER = /^-[sSLkvifgGIOJN46#]*[uU]/
const CURL_USER_LONG = /^--(?:proxy-)?user(?:=|$)/
const OPENSSL_CIPHER = /^(?:enc|aes|des|bf|blowfish|camellia|rc[245]|cast|seed|idea|aria|sm4|chacha)/
// Long options written with one dash by mistake; `-p` glued to the rest would read as a password.
const MYSQL_NOT_PASSWORD = /^-p(?:ort|rotocol|rompt|ager|ipe|lugin)/

type Take = { read: Read; at: number }
const NEXT = -1
/** What `raw`, a word of the command of `tool`, takes as its password: a value glued at `at` characters, or (NEXT) the next word. */
function takes(tool: string, sub: string, raw: string): Take | undefined {
  if (tool === "sshpass") return raw === "-p" ? { read: asIs, at: NEXT } : raw.startsWith("-p") ? { read: asIs, at: 2 } : undefined
  if (tool === "docker") {
    if (sub !== "login") return undefined
    if (raw === "-p" || raw === "--password") return { read: asIs, at: NEXT }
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
  return raw.startsWith("-p") && raw.length > 2 && !MYSQL_NOT_PASSWORD.test(raw) ? { read: asIs, at: 2 } : undefined
}

/** Whether the word after the option `raw` can be its value, so it is not the subcommand. WHY sshpass has a list: the command it runs follows its options, and only -f, -d and -P take a value. */
const takesValue = (tool: string, raw: string): boolean => (tool === "sshpass" ? /^-[fdP]$/.test(raw) : raw.startsWith("-") && !raw.includes("="))

/** Reads the command at `from` word by word and returns where it ends. A tool name inside it (`sshpass -p x mysql -py`, `docker exec db mysql -py`) starts that tool. */
function readCommand(text: string, tools: readonly number[], from: number, to: number, outer: string, depth: number, out: Span[]): number {
  let at = from
  let tool = ""
  let sub = ""
  let afterFlag = false
  let pending: Read | undefined
  const push = (value: Span | undefined): void => {
    if (value !== undefined && value.end > value.start) out.push(value)
  }
  while (at < to) {
    const word = readWord(text, skipBlanks(text, at), to, outer)
    if (word.end <= word.start) break
    at = word.end
    if (depth < MAX_DEPTH) for (const [start, end] of word.bodies) readCommands(text, tools, start, end, depth + 1, out)
    const raw = text.slice(word.start, word.end)
    if (pending !== undefined) {
      const read = pending
      pending = undefined
      if (!raw.startsWith("-")) {
        push(read(text, valueAt(text, word, word.start)))
        continue
      }
    }
    // WHY only here: a word that ends in a tool name is a command only where one can start. `curl https://host/docker -u a:<v>` took the URL for docker and left the password of curl visible.
    const startsTool = tool === "" || tool === "sshpass" || (tool === "docker" && sub !== "login")
    const named = startsTool ? TOOL_WORD.exec(raw.slice(-64))?.[1] : undefined
    if (named !== undefined) {
      tool = named
      sub = ""
      afterFlag = false
      continue
    }
    if (tool === "") continue
    const take = takes(tool, sub, raw)
    if (take !== undefined) {
      if (take.at === NEXT) pending = take.read
      else push(take.read(text, valueAt(text, word, word.start + take.at)))
    } else if (!raw.startsWith("-") && sub === "" && !afterFlag) {
      // The first plain word: the subcommand of docker and openssl, or the command sshpass runs, whose options are not its own.
      if (tool === "sshpass") tool = ""
      else sub = raw.slice(0, 64)
    }
    afterFlag = take === undefined && takesValue(tool, raw)
  }
  return Math.max(at, from + 1)
}

/** Reads each command that starts at a tool name inside text[from, to). */
function readCommands(text: string, tools: readonly number[], from: number, to: number, depth: number, out: Span[]): void {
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
    at = readCommand(text, tools, start, to, text.slice(first, start), depth, out)
  }
}

/** Every password argument of the tools above in `text`, in no fixed order. */
export function toolPasswords(text: string): Span[] {
  const out: Span[] = []
  // WHY the includes() checks: a text that names no tool takes no scan by TOOL.
  if (!TOOL_LITERALS.some((name) => text.includes(name))) return out
  const tools = [...text.matchAll(TOOL)].map((match) => match.index).filter((at) => startsWord(text, at))
  readCommands(text, tools, 0, text.length, 0, out)
  return out
}
