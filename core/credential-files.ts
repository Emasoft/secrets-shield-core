// Values that the format of a file marks as credentials, where no rule by shape or by name finds them (secrets-shield-core#110): a line of .pgpass, the login of a Docker config.json, the login of an .npmrc,
// a private key in base64 (kubeconfig, Kubernetes Secret) and a YAML block scalar. Each is taken by the syntax of its file, so that ordinary text stays.
// This module imports nothing from patterns.ts, which runs it as its last pass.

/** A stretch of the text, and the kind it is counted under. */
export type CredentialSpan = { start: number; end: number; kind: "assignment" | "private-key" }

/** What `value` says when it is base64 of readable text; undefined when it is not. */
function readable(value: string): string | undefined {
  try {
    const text = atob(value.replace(/=+$/, "").replace(/-/g, "+").replace(/_/g, "/"))
    return /^[\x20-\x7e]+$/.test(text) ? text : undefined
  } catch {
    return undefined
  }
}

const isLogin = (value: string): boolean => /^[^:\s]+:.{3,}$/.test(readable(value) ?? "")

// `"auth": "<base64>"`, also in JSON that stands in a string. WHY the decoded text decides: `"auth": "required"` is ordinary.
const DOCKER_AUTH = /\\*"auth\\*"\s{0,8}:\s{0,40}\\*"([A-Za-z0-9+/_-]{8,4000}={0,2})\\*"/g
// `_auth=<base64>` and `_password=<base64>` behind the start of a line, a registry or `npm config set`. WHY no word and no dot before the name: `self._password = value` is code.
const NPM_LOGIN = /(?<![\w.$-])_(auth|password)(?:[ \t]*=[ \t]*|[ \t]+)["']?([A-Za-z0-9+/_-]{8,4000}={0,2})(?![A-Za-z0-9+/_=([.-])/g

// The five fields of .pgpass, whole on a line or in quotes. WHY no backslash at its end: in JSON that is read as text the quote behind it is an escaped one, and the line came back broken.
const PGPASS = /(?<=^|["'])(?:\*|[A-Za-z0-9][A-Za-z0-9.-]{0,252}|\[[0-9a-fA-F:]{2,45}\]):(\*|\d{1,5}):[A-Za-z0-9_.*$-]{1,63}:[A-Za-z0-9_.*$@+-]{1,63}:([^\s:"']{2,199}[^\s:"'\\])(?=\r?$|["'])/gm
// The ports of PostgreSQL and its poolers, with a digit before or behind for a mapped one. WHY any other port asks for a strong password: `file:12:a:b:c` is also a line of grep -n.
const POSTGRES_PORT = /^(?:\*|\d?543\d|6432)$/
const isStrong = (value: string): boolean => value.length >= 12 && /\d/.test(value) && /[a-z]/.test(value) && /[A-Z]/.test(value)

// `-----BEGIN ` in base64 is always the same, because the block starts the value; the kind of key decides what follows.
const KEY_HEAD = /(?<![A-Za-z0-9+/=])LS0tLS1CRUdJTi(?:BQUklWQVRFIEtFW|BSU0EgUFJJVkFURSBLRV|BFQyBQUklWQVRFIEtFW|BEU0EgUFJJVkFURSBLRV|BPUEVOU1NIIFBSSVZBVEUgS0VZ|BFTkNSWVBURUQgUFJJVkFURSBLRV|BQR1AgUFJJVkFURSBLRV)[A-Za-z0-9+/]*={0,2}/g
// A line of the same value, when the base64 is wrapped.
const KEY_LINE = /\r?\n[ \t]*([A-Za-z0-9+/]{4,}={0,2})[ \t]*(?=\r?\n|$)/y

// `name: |` and the line under it. The name is judged by the caller.
const YAML_BLOCK = /^([ \t]*(?:- +)?)["']?([A-Za-z_][\w.-]{0,99})["']?:[ \t]+[|>][1-9]?[+-]?[1-9]?[ \t]*(?:#[^\n]*)?\r?\n([ \t]+)(\S[^\r\n]*)(\r?\n|$)/gm

/** Every such value of `text`. `isSecretName` and `looksSecret` are the judges of patterns.ts. `isWalked`: a JSON document whose strings were read one by one before, so only a value that needs its key is left to find. */
export function credentialSpans(text: string, isSecretName: (name: string) => boolean, looksSecret: (value: string, isQuoted: boolean) => boolean, isWalked = false): CredentialSpan[] {
  const spans: CredentialSpan[] = []
  const add = (m: RegExpMatchArray, value: string, from: number): void => {
    const start = m.index! + m[0].indexOf(value, from)
    spans.push({ start, end: start + value.length, kind: "assignment" })
  }
  if (text.includes('auth')) {
    for (const m of text.matchAll(DOCKER_AUTH)) if (isLogin(m[1]!)) add(m, m[1]!, m[0].indexOf(":"))
  }
  if (isWalked) return spans
  if (text.includes("_auth") || text.includes("_password")) {
    for (const m of text.matchAll(NPM_LOGIN)) if (m[1] === "auth" ? isLogin(m[2]!) : readable(m[2]!) !== undefined) add(m, m[2]!, m[1]!.length + 1)
  }
  if (text.includes(":")) {
    for (const m of text.matchAll(PGPASS)) {
      const password = m[2]!
      if (!looksSecret(password, true) || !(POSTGRES_PORT.test(m[1]!) || isStrong(password))) continue
      spans.push({ start: m.index + m[0].length - password.length, end: m.index + m[0].length, kind: "assignment" })
    }
    for (const m of text.matchAll(YAML_BLOCK)) {
      const [whole, lead, name, indent, line] = [m[0], m[1]!, m[2]!, m[3]!, m[4]!.trimEnd()]
      if (indent.length <= lead.length || !isSecretName(name) || !looksSecret(line, true)) continue
      // WHY one line only: several lines under such a name are a script, a template or a certificate more often than a password.
      const after = text.slice(m.index + whole.length, m.index + whole.length + 400)
      const next = after.search(/\S/)
      if (next - after.lastIndexOf("\n", next) - 1 > lead.length) continue
      const start = m.index + whole.length - m[5]!.length - m[4]!.length
      spans.push({ start, end: start + line.length, kind: "assignment" })
    }
  }
  if (text.includes("LS0tLS1CRUdJTi")) {
    for (const m of text.matchAll(KEY_HEAD)) {
      let end = m.index + m[0].length
      // WHY only behind a line without padding: `=` ends the value.
      while (m[0].length >= 60 && text[end - 1] !== "=") {
        KEY_LINE.lastIndex = end
        const line = KEY_LINE.exec(text)
        if (line === null || (line[1]!.length < 60 && !/^[A-Za-z0-9+/]{4,}={0,2}$/.test(line[1]!))) break
        end += line[0].length
        if (line[1]!.length < 60) break
      }
      spans.push({ start: m.index, end, kind: "private-key" })
    }
  }
  spans.sort((a, b) => a.start - b.start || b.end - a.end)
  let last = 0
  return spans.filter(span => {
    if (span.start < last) return false
    last = span.end
    return true
  })
}
