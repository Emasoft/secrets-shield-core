// Where a tool argument, a netrc entry, a `config set` or a URL query takes a password (TRDD-ZY42VOQ1, secrets-shield-core#7 request 3; the owner approved all eight contexts on 2026-12-22).
// WHY it only says where a candidate stands and patterns.ts (toolContextHides) decides: the name and value gates live there, so this file does not import them and there is no cycle.
// Each scan reads one character class and never goes back, so the cost is linear.

import { readWord, runEnd, skipBlanks, startsWord, valueAt, type Span } from "./shell-words.ts"
import { toolPasswords } from "./tool-commands.ts"

/** One value: text[start, end), with the quote around it. `name`: the option or parameter it belongs to, when it has one. `sure`: the context alone says it is a password, so its shape is not judged. */
export type ToolValue = Span & { name?: string; sure: boolean }

const CONFIG_SET = /config(?:ure)?[ \t]+set(?=[ \t])/g
/** `aws configure set aws_secret_access_key <v>`, `npm config set //host/:_authToken <v>`, `npm config set name=<v>`. */
function configValues(text: string, out: ToolValue[]): void {
  CONFIG_SET.lastIndex = 0
  for (let match = CONFIG_SET.exec(text); match !== null; match = CONFIG_SET.exec(text)) {
    if (!startsWord(text, match.index)) continue
    let at = CONFIG_SET.lastIndex
    let name: string | undefined
    let afterFlag = false
    for (;;) {
      const word = readWord(text, skipBlanks(text, at), text.length, "")
      if (word.end <= word.start) break
      at = word.end
      if (name === undefined && text.charAt(word.start) === "-") {
        afterFlag = !text.slice(word.start, word.end).includes("=")
        continue
      }
      const value = valueAt(text, word, word.start)
      if (name !== undefined) {
        out.push({ ...value, name, sure: false })
        // WHY one more pair after a flag: in `--profile dev <name> <v>` the first word is the value of the flag, in `-g <name> <v>` it is the name. Both pairs are listed and the name gate picks.
        if (!afterFlag) break
        afterFlag = false
      }
      const key = text.slice(value.start, value.end)
      const equals = key.indexOf("=")
      const whole = equals === -1 ? key : key.slice(0, equals)
      name = whole.slice(Math.max(whole.lastIndexOf(":"), whole.lastIndexOf("/")) + 1)
      if (equals === -1) continue
      // `name=<v>`, or `name="<v>"` whose value opens its own quote.
      const inner = value.start + equals + 1
      out.push({ ...(inner < value.end ? { ...value, start: inner } : valueAt(text, word, inner)), name, sure: false })
      break
    }
    CONFIG_SET.lastIndex = Math.max(at, CONFIG_SET.lastIndex)
  }
}

const NETRC_ENTRY = /(?:machine|default)(?=[\s\x5c])/g
const NETRC_GAP = /\s+/y
const NETRC_TOKEN = /[^\s\x22\x27\x60\x5c]+/y
/** The netrc token after the whitespace at `from`; whitespace can also be written as backslash-n in serialized text. */
function netrcToken(text: string, from: number): [number, number] {
  let at = from
  for (;;) {
    const next = runEnd(NETRC_GAP, text, at)
    if (next > at) at = next
    else if (/^\\[nrt]$/.test(text.slice(at, at + 2))) at += 2
    else break
  }
  return at === from ? [at, at] : [at, runEnd(NETRC_TOKEN, text, at)]
}
/** A netrc entry: `machine <host> login <user> password <v>`, on one line or on several. */
function netrcValues(text: string, out: ToolValue[]): void {
  NETRC_ENTRY.lastIndex = 0
  for (let match = NETRC_ENTRY.exec(text); match !== null; match = NETRC_ENTRY.exec(text)) {
    if (!startsWord(text, match.index) || text.charAt(match.index - 1) === ".") continue
    let at = NETRC_ENTRY.lastIndex
    if (match[0] === "machine") at = netrcToken(text, at)[1]
    let login = false
    for (;;) {
      const [start, end] = netrcToken(text, at)
      const key = end - start <= 8 ? text.slice(start, end) : ""
      if (key !== "login" && key !== "account" && key !== "password") break
      let [from, to] = netrcToken(text, end)
      if (to === from && from > end) {
        // `password "<v>"`: the token is the inside of the quotes, or the run after a quote that never closes.
        const word = readWord(text, from, text.length, "")
        const inside = valueAt(text, word, from)
        ;[from, to] = [inside.start, inside.end]
        if (text.slice(from, to).includes("\n")) break
      }
      if (to === from) break
      // WHY sure only after a login: `machine learning password reset` and `default password is ...` are prose; with a login before it the text is a netrc entry.
      if (key === "password") out.push({ start: from, end: to, quote: "", sure: login })
      if (key === "login") login = true
      at = to
    }
    NETRC_ENTRY.lastIndex = Math.max(at, NETRC_ENTRY.lastIndex)
  }
}

// The value ends at what ends a parameter or the URL in its text: `&`, `#`, whitespace, a quote, a backslash, or a bracket, comma, semicolon or bar of the text around it.
const QUERY_PAIR = /[?&]([A-Za-z_][A-Za-z0-9_.-]*)=([^&#\s\x22\x27\x60\x5c<>()[\]{},;|]+)/g
// The same with the value in quotes. WHY it must start with a letter or a digit: `"?token="+tok+"&x"` and `\x27?token=\x27.$tok.\x27` are code between two strings.
const QUOTED_QUERY_PAIR = /[?&]([A-Za-z_][A-Za-z0-9_.-]*)=\\*([\x22\x27])([A-Za-z0-9][^\s\x22\x27\x60\x5c<>]*)(?=\\*\2)/g
// The signature of a presigned URL (AWS, Google Cloud, an Azure SAS): who has it has the file until it expires (secrets-shield-core#35). `&` is also written `&amp;` in HTML and `\u0026` in JSON of Go programs, and a URL that is the
// parameter of another one has `%26` and `%3D`. WHY only in a query and from 20 characters with a digit: `signature` names many other things. Under these names 26 values of that length stood in 5.7 GB of real files, all of them test
// data or signature-like by their shape, none a checksum.
const SIGNATURE_PAIR = /(?:[?&]|&amp;|\\u0026|%26|%3f)(?:x-amz-signature|x-goog-signature|signature|sig)(?:=|%3d)((?=[A-Za-z%+/=_.~-]{0,200}\d)(?:[A-Za-z0-9+/=_.~-]|%(?!26)){20,})/gi
/** `https://host/path?api_key=<v>&page=2`: the parameters of a URL query, also of a query written without its URL. */
function queryValues(text: string, out: ToolValue[]): void {
  for (const match of text.matchAll(QUERY_PAIR)) {
    const end = match.index + match[0].length
    out.push({ start: end - (match[2] ?? "").length, end, quote: "", name: match[1] ?? "", sure: false })
  }
  for (const match of text.matchAll(QUOTED_QUERY_PAIR)) {
    const end = match.index + match[0].length
    out.push({ start: end - (match[3] ?? "").length, end, quote: match[2] ?? "", name: match[1] ?? "", sure: false })
  }
  for (const match of text.matchAll(SIGNATURE_PAIR)) {
    const end = match.index + match[0].length
    out.push({ start: end - (match[1] ?? "").length, end, quote: "", sure: true })
  }
}

/** Every value of `text` that stands where one of the eight contexts takes a password, in no fixed order. */
export function toolValues(text: string): ToolValue[] {
  const out: ToolValue[] = toolPasswords(text).map((value) => ({ ...value, sure: true }))
  if (text.includes("config")) configValues(text, out)
  if (text.includes("password")) netrcValues(text, out)
  if (text.includes("=")) queryValues(text, out)
  return out
}
