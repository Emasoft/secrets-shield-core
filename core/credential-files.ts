// Values that the format of a file marks as credentials, where no rule by shape or by name finds them (secrets-shield-core#110): a line of .pgpass, the login of a Docker config.json, the login of an .npmrc,
// a private key in base64 (kubeconfig, Kubernetes Secret) and a YAML block scalar. Each is taken by the syntax of its file, so that ordinary text stays.
// This module imports nothing from patterns.ts, which runs it behind its other passes.

/** A stretch of the text, and the kind it is counted under. `isPassword`: a password as a person types it, whose copies elsewhere are worth hunting for; a login or a key in base64 is not. */
export type CredentialSpan = { start: number; end: number; kind: "assignment" | "private-key"; isPassword: boolean }

/** What `value` says when it is base64 of readable text; undefined when it is not. WHY UTF-8 and then Latin-1 behind a plain user: a password can hold any letter. */
function readable(value: string): string | undefined {
  let text: string
  try {
    text = atob(value.replace(/[\\=]+/g, "").replace(/-/g, "+").replace(/_/g, "/"))
  } catch {
    return undefined
  }
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(text, c => c.charCodeAt(0)))
  } catch {
    if (!/^[\x20-\x7e]{1,64}:/.test(text)) return undefined
  }
  text = text.replace(/\r?\n$/, "")
  return /(?!\t)\p{Cc}/u.test(text) || text === "" ? undefined : text
}

/** Base64 of `user:password`. WHY not with two slashes behind the colon: that is the address of a server. */
const isLogin = (value: string): boolean => /^[^:]*:(?!\/\/).{3,}$/.test(readable(value) ?? "")

// `"auth": "<base64>"`, also in JSON that stands in a string, and with the slashes written `\/`. WHY the decoded text decides: `"auth": "required"` is ordinary.
// WHY `identitytoken` and `registrytoken` here and not among the names of secrets: there the value was hunted for everywhere, and a mark in front of `mysql` made that the start of a command, which took the next one with it.
// WHY up to the next quote, and the letters checked afterwards: with the letters and the backslashes before the quote in the pattern, a long run of backslashes was read again from each of its places.
const DOCKER_AUTH = /"(auth|identitytoken|registrytoken)\\*"\s{0,8}:\s{0,40}\\*"([^"\s\\][^"\s]{5,4000})"/g
const DOCKER_NAME = /"(?:auth|identitytoken|registrytoken)\\*"/
const BASE64 = /^[A-Za-z0-9+/_\\-]+={0,2}$/
// The whole config.json in base64, in a Kubernetes pull secret; its value is read by endOfBase64.
const DOCKER_CONFIG = /\.dockerconfigjson\\*"?\s{0,8}:\s{0,40}\\*"?(?=[A-Za-z0-9+/]{40})/g
// `_auth=<base64>` and `_password=<base64>` at the start of a word, behind a registry, `npm config set`, `--` or NPM_CONFIG_. WHY no other letter and no dot before the name: `self._password = value` is code.
// WHY the look back behind the `_`: a pattern that begins with one is tried at every character, which cost a tenth of the time of redact.
const NPM_NAME = /_(?<=(?:(?<![\w.$-])|npm_config_|(?<![\w-])--)_)(auth|password)[ \t=:"'\\]/i
const NPM_LOGIN = new RegExp(String.raw`${NPM_NAME.source}{1,12}([A-Za-z0-9+/_-]{8,4000}={0,2})(?![A-Za-z0-9+/_=([.-])`, "gi")
const YARN_LOGIN = /(?<![\w.$-])npmAuthIdent[ \t=:"'\\]{1,12}([^\s"'\\]{5,4000})/g

// The five fields of .pgpass: host, port, database, user, password.
const PG_HOST = String.raw`(\*|[A-Za-z0-9][A-Za-z0-9._-]{0,252}|\[[0-9a-fA-F:]{2,45}\])`
const PG_FIELDS = String.raw`${PG_HOST}:(\*|\d{1,5}):([A-Za-z0-9_.*$-]{1,63}):[A-Za-z0-9_.*$@+-]{1,63}:`
// Alone on a line, also behind `echo`, the number of `cat -n`, or the name of the file and a number as search tools print them. The password can hold quotes, and a colon with a backslash before it.
// A file can start with a byte order mark.
const BOM = String.fromCharCode(0xfeff)
// What each such line holds, and each head of a YAML block. WHY asked first: most texts hold neither, and the whole patterns cost several times as much.
const PG_SIGN = /:(?:\*|\d{1,5}):[\w.*$-]{1,63}:[\w.*$@+-]{1,63}:/
const YAML_SIGN = /:[ \t]+[!&|>]/
const PG_LINE = new RegExp(String.raw`^${BOM}?[ \t]*(?:\d{1,6}\t|[\w./~-]{0,200}pgpass[\w.-]{0,40}:(?:\d{1,6}:)?|echo[ \t]+)?${PG_FIELDS}([^\s\x00-\x1f\x7f-\x9f]{3,200})(?=[ \t]*(?:\r?$|>))`, "gm")
// In quotes. WHY no backslash at the end of the password: in JSON that is read as text the quote behind it is an escaped one, and the line came back broken.
const PG_QUOTED = new RegExp(String.raw`(["'])${PG_FIELDS}([^\s:"'\x00-\x1f\x7f-\x9f]{2,199}[^\s:"'\\\x00-\x1f\x7f-\x9f])(?=\1)`, "g")
// The ports of PostgreSQL and its poolers, with a digit before for a mapped one.
const POSTGRES_PORT = /^(?:\*|\d?543\d|6432)$/
const SOURCE_FILE = /^[^.]*\.(?:[cm]?[jt]sx?|py|go|rs|rb|java|kt|c|h|cc|cpp|hpp|cs|php|swift|scala|sh|bash|zsh|md|txt|log|ya?ml|json|toml|ini|cfg|conf|html?|s?css|vue|sql|xml|lock)$/i
const LOG_LEVEL = /^(?:LOG|DEBUG\d?|INFO|NOTICE|WARN|WARNING|ERROR|FATAL|PANIC|TRACE|HINT|DETAIL|STATEMENT|CONTEXT)$/i
const isStrong = (value: string): boolean => value.length >= 12 && /\d/.test(value) && /[a-z]/.test(value) && /[A-Z]/.test(value)
/** WHY any other port asks for a strong password and the name of a server: `name:12:a:b:c` is the form of many lines. */
function isPgEntry(host: string, port: string, database: string, password: string): boolean {
  if (SOURCE_FILE.test(host) || LOG_LEVEL.test(database) || password.replace(/\\./g, "").includes(":")) return false
  return POSTGRES_PORT.test(port) || (port.length >= 4 && /\.|^localhost$/.test(host) && isStrong(password))
}

// `-----BEGIN ` in base64 is always the same, because the block starts the value; the kind of key decides what follows. A certificate begins differently. WHY `ENCRYPTED` without the words behind it: a line of 40 characters ends before them.
const KEY_START = "LS0tLS1CRUdJTi"
const KEY_HEAD = /(?<![A-Za-z0-9+/])LS0tLS1CRUdJTi(?:BQUklWQVRFIEtFW|BSU0EgUFJJVkFURSBLRV|BFQyBQUklWQVRFIEtFW|BEU0EgUFJJVkFURSBLRV|BPUEVOU1NIIFBSSVZBVEUgS0VZ|BFTkNSWVBURUQg|BQR1AgUFJJVkFURSBLRV)/g
// The next line of the same value, when the base64 is wrapped, with a line end as a character or written `\n`.
const KEY_LINE = /(?:\r?\n|(?:\\+r)?\\+n)([ \t]*)([A-Za-z0-9+/]{1,4000}={0,2})(?=[ \t]*(?:\r?\n|\\|["']|$))/y
// WHY: the beginning alone stands in scripts that look for such keys.
const SHORTEST_KEY = 80

const BASE64_LETTER = /[A-Za-z0-9+/]/
/** Where the base64 at `at` ends, its padding included. WHY by hand: the engine of Node gives up with a RangeError on a pattern that takes some millions of letters. */
function endOfBase64(text: string, at: number): number {
  let end = at
  while (end < text.length && BASE64_LETTER.test(text[end]!)) end++
  for (let i = 0; i < 2 && Object.is(text[end], "="); i++) end++
  return end
}

/** The end of the key that starts at `start` and whose first stretch ends at `end`. */
function endOfKey(text: string, start: number, end: number): number {
  let total = end - start
  let width = total
  let indent = ""
  while (!Object.is(text[end - 1], "=")) {
    KEY_LINE.lastIndex = end
    const line = KEY_LINE.exec(text)
    if (line === null) break
    const size = line[2]!.length
    // WHY: a last line is shorter and fills the base64 up to a multiple of four. Another word under the key (`done`, `EOF1`) can do that too, but it has no padding and does not stand indented like the lines before it.
    const isLast = size < Math.min(width, 32)
    if (isLast && ((total + size) % 4 !== 0 || (total % 4 === 0 && !line[2]!.endsWith("=") && size < 16 && (indent === "" || line[1] !== indent)))) break
    end += line[0].length
    total += size
    width = size
    indent = line[1]!
    if (isLast) break
  }
  return total >= SHORTEST_KEY ? end : start
}

// `name: |`, with a tag or an anchor before the sign and a comment behind it.
const YAML_HEAD = /^([ \t]*(?:- +)?)["']?([A-Za-z_][\w./-]{0,99})["']?[ \t]{0,4}:[ \t]+(?:[!&]\S{1,60}[ \t]+)?[|>][1-9]?[+-]?[1-9]?[ \t]*(?:#[^\r\n]*)?\r?$/gm
// `id=npmrc,src=.npmrc`, not base64 that ends in `=`. An assignment in a block is read by the rules for assignments.
const NAME_AND_VALUE = /^[A-Za-z_][\w.-]*=(?!=*$)/
const PATH = /^(?:~|\.{1,2})?\/[\w./-]*$/

/** The one line with text in the block that starts behind `at`; undefined when the block has none or more than one. */
function onlyLine(text: string, at: number, lead: number): { start: number; line: string } | undefined {
  let found: { start: number; line: string } | undefined
  let indent = 0
  for (let from = text.indexOf("\n", at) + 1; from > 0 && from < text.length; ) {
    const next = text.indexOf("\n", from)
    const line = text.slice(from, next < 0 ? text.length : next).trimEnd()
    const width = line.search(/\S/)
    if (width >= 0) {
      if (found === undefined) {
        if (width <= lead) return undefined
        found = { start: from + width, line: line.slice(width) }
        indent = width
        // A comment with less indent than the value does not belong to the block.
      } else if (!(line[width] === "#" && width < indent)) return width > lead ? undefined : found
    }
    if (next < 0) break
    from = next + 1
  }
  return found
}

// NPM_NAME, also behind a written line end: in the raw text of a JSON line the letter of `\n` stands in front of the name.
const NPM_SIGN = /_(?<=(?:(?<![\w.$-])|npm_config_|(?<![\w-])--|\\(?:[bfnrt]|u[0-9a-f]{4}))_)(?:auth|password)[ \t=:"'\\]/i
const SIGNS = [DOCKER_NAME, NPM_SIGN, /npmAuthIdent/, /\.dockerconfigjson/, new RegExp(KEY_START), PG_SIGN, YAML_SIGN]
// WHY a wider question first, without the look back of NPM_SIGN: with it redact took a quarter more instructions, and `DB_PASSWORD=` alone, which is no login of npm, stands in many sources.
const ANY_SIGN = new RegExp([DOCKER_NAME.source, String.raw`_(?:auth|password)[ \t=:"'\\]`, "npmAuthIdent", String.raw`\.dockerconfigjson`, KEY_START, PG_SIGN.source, YAML_SIGN.source].join("|"), "i")
/** Whether `text` can hold any of these values. WHY: most texts hold none, and the question costs less than the patterns, the readings without terminal codes and a second look at each line of JSON. */
export const canHoldFormat = (text: string): boolean => ANY_SIGN.test(text) && SIGNS.some(sign => sign.test(text))
/** The name of a member whose value only the name marks. */
export const FORMAT_NAME = /(?:^|_)(?:auth|password)$|^(?:identitytoken|registrytoken|npmAuthIdent|\.dockerconfigjson)$/i

/**
 * Every such value of `text`. `isSecretName` and `looksSecret` are the judges of patterns.ts. `isWalked`: a member written as `"name":"value"` whose value was read on its own before, so only a value that needs its name is left to find.
 */
export function credentialSpans(text: string, isSecretName: (name: string) => boolean, looksSecret: (value: string, isQuoted: boolean) => boolean, isWalked = false): CredentialSpan[] {
  const spans: CredentialSpan[] = []
  const add = (start: number, value: string, isPassword = false): void => {
    spans.push({ start, end: start + value.length, kind: "assignment", isPassword })
  }
  /** The place of group 1 or 2, which ends its match but for quotes and backslashes. */
  const placeOf = (m: RegExpMatchArray, value: string): number => m.index! + m[0].lastIndexOf(value)
  for (const m of text.matchAll(DOCKER_AUTH)) {
    let end = m[2]!.length
    while (Object.is(m[2]![end - 1], "\\")) end--
    const value = m[2]!.slice(0, end)
    if (Object.is(m[1], "auth") ? value.length >= 8 && BASE64.test(value) && isLogin(value) : looksSecret(value, false)) add(placeOf(m, value), value)
  }
  if (NPM_NAME.test(text)) {
    for (const m of text.matchAll(NPM_LOGIN)) if (m[1]!.toLowerCase() === "auth" ? isLogin(m[2]!) : readable(m[2]!) !== undefined) add(placeOf(m, m[2]!), m[2]!)
  }
  if (text.includes("npmAuthIdent")) {
    for (const m of text.matchAll(YARN_LOGIN)) {
      // `user:password` or its base64. WHY the judge: `${NPM_USER}:${NPM_PASS}` names variables.
      const colon = m[1]!.indexOf(":")
      if (colon < 0 ? isLogin(m[1]!) : looksSecret(m[1]!.slice(colon + 1), true)) add(placeOf(m, m[1]!), m[1]!)
    }
  }
  if (text.includes(".dockerconfigjson")) for (const m of text.matchAll(DOCKER_CONFIG)) add(m.index + m[0].length, text.slice(m.index + m[0].length, endOfBase64(text, m.index + m[0].length)))
  if (!isWalked && PG_SIGN.test(text)) {
    for (const m of text.matchAll(PG_LINE)) if (isPgEntry(m[1]!, m[2]!, m[3]!, m[4]!) && looksSecret(m[4]!, true)) add(placeOf(m, m[4]!), m[4]!, true)
    for (const m of text.matchAll(PG_QUOTED)) if (isPgEntry(m[2]!, m[3]!, m[4]!, m[5]!) && looksSecret(m[5]!, true)) add(placeOf(m, m[5]!), m[5]!, true)
  }
  if (!isWalked && YAML_SIGN.test(text)) {
    for (const m of text.matchAll(YAML_HEAD)) {
      // `app.io/password` is a name with the domain of its owner.
      if (!isSecretName(m[2]!.slice(m[2]!.lastIndexOf("/") + 1))) continue
      const only = onlyLine(text, m.index + m[0].length, m[1]!.length)
      // WHY judged without quotes, like the same value on the line of its name: that is how `name: <v>` is judged today.
      if (only && !NAME_AND_VALUE.test(only.line) && !PATH.test(only.line) && looksSecret(only.line, false)) add(only.start, only.line, true)
    }
  }
  if (text.includes(KEY_START)) {
    let done = 0
    for (const m of text.matchAll(KEY_HEAD)) {
      if (m.index < done) continue
      const end = endOfKey(text, m.index, endOfBase64(text, m.index + m[0].length))
      if (Object.is(end, m.index)) continue
      spans.push({ start: m.index, end, kind: "private-key", isPassword: false })
      done = end
    }
  }
  spans.sort((a, b) => a.start - b.start || b.end - a.end)
  const out: CredentialSpan[] = []
  for (const span of spans) {
    const last = out[out.length - 1]
    if (last === undefined || span.start >= last.end) out.push(span)
    else last.end = Math.max(last.end, span.end)
  }
  return out
}
