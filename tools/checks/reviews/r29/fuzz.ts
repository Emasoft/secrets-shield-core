import { ROOTS } from "../recheck/versions.ts"
const N = await import(`${ROOTS.NEW}/core/patterns.ts`)
const O = await import(`${ROOTS.V050}/core/patterns.ts`)
const { redactAnsi: nA } = await import(`${ROOTS.NEW}/core/ansi.ts`)
const { redactAnsi: oA } = await import(`${ROOTS.V050}/core/ansi.ts`)
let seed = Number(process.argv[2] ?? 1)
const budget = Number(process.argv[3] ?? 50) * 1000
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const pick = <T>(a: readonly T[]): T => a[Math.floor(rnd() * a.length)]!
const AL = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwyz23456789"
const word = (n: number) => { let s = ""; for (let i = 0; i < n; i++) s += AL[Math.floor(rnd() * AL.length)]; return s }
const NAMES = ["password", "token", "api_key", "PASS", "session", "STORAGE_KEY", "DB_PASSWORD", "x", "Authorization", "nextToken", "secret"]
const SEP = ["=", ": ", ":", " = ", "=\\", "\" : \""]
const Q = ["'", '"', "`", "\\\"", "\\'", ""]
const B = ["", "", " ", "  ", "\t", "\\t", "\\n", "\n", "\u00a0", "\\u001b[0m", "\x1b[31m", "\r"]
const GLUE = ["", " ", ";", ",", "\n", "&", "/", ":", "@", "-", "=", " + ", "\\", "|", ")", "(", "{", "}", "]", "\x1b[0m", "[JANITOR-REDACTED:assignment]"]
const LEAD = ["", "", "sshpass -p ", "mysql -u root -p", "curl -u u:", "--password ", "--token=", "Cookie: session=", "https://u:", "setenv(\"API_KEY\", ", "Bearer ", "export ", "machine h password ", "Password=", "-----"]
type S = { s: string }
function gen(sec: string[]): string {
  let t = ""
  const n = 1 + Math.floor(rnd() * 4)
  for (let i = 0; i < n; i++) {
    const s = () => { if (sec.length && rnd() < 0.25) return pick(sec); const v = (rnd() < 0.15 ? "gh" + "p_" : "") + word(pick([6, 8, 12, 18, 36, 44])); sec.push(v); return v }
    const q = pick(Q), q2 = rnd() < 0.85 ? q : pick(Q)
    const inner = rnd() < 0.25 ? s() + pick(GLUE) + (rnd() < 0.5 ? pick(NAMES) + pick(SEP) + pick(Q) : "") + pick(B) + s() : s()
    t += pick(LEAD) + (rnd() < 0.85 ? pick(NAMES) + (rnd() < 0.15 ? pick(Q) : "") + pick(SEP) : "") + q + pick(B) + inner + pick(B) + q2 + pick(GLUE)
  }
  return t
}
// longest visible stretch of s in out
function vis(s: string, out: string): number { for (let l = s.length; l >= 4; l--) for (let i = 0; i + l <= s.length; i++) if (out.includes(s.slice(i, i + l))) return l; return 0 }
const shape = (t: string, sec: string[]) => { let r = t; [...sec].sort((a, b) => b.length - a.length).forEach(s => { r = r.split(s).join(`<S${sec.indexOf(s)}:${s.length}>`) }); return JSON.stringify(r) }
const parse = (l: string) => { try { return JSON.parse(l), true } catch { return false } }
const cnt: Record<string, number> = {}; const ex: Record<string, string[]> = {}
const note = (k: string, m: string) => { cnt[k] = (cnt[k] ?? 0) + 1; if ((ex[k] ??= []).length < 5 || m.length < Math.max(...ex[k]!.map(x => x.length))) { ex[k]!.push(m); ex[k]!.sort((a, b) => a.length - b.length); ex[k]!.length = Math.min(5, ex[k]!.length) } }
const run = (f: any, x: any): any => { try { return f(x) } catch (e) { return { err: String((e as Error).message) } } }
const t0 = Date.now(); let n = 0, diff = 0
while (Date.now() - t0 < budget) {
  const sec: string[] = []
  const text = gen(sec)
  const key = pick(["cmd", "password", "token", "text", "session"])
  const obj = rnd() < 0.5 ? { [key]: text, b: pick(sec) } : { a: JSON.stringify({ [key]: text }), n: 1 }
  const line = JSON.stringify(obj)
  const entries: Array<[string, any, any, any, boolean]> = [
    ["redact", N.redact, O.redact, text, false], ["redactText", N.redactText, O.redactText, text, false], ["ansi", nA, oA, text, false],
    ["redactJson", N.redact, O.redact, line, true], ["textJson", N.redactText, O.redactText, line, true], ["jsonLine", N.redactJsonLine, O.redactJsonLine, line, true], ["ansiJson", nA, oA, line, true], ["deep", N.redactDeep, O.redactDeep, obj, true],
  ]
  for (const [name, nf, of, input, isJson] of entries) {
    n++
    const a = run(nf, input), b = run(of, input)
    const at = name === "deep" ? JSON.stringify(a.value) : a.text, bt = name === "deep" ? JSON.stringify(b.value) : b.text
    if (a.err !== undefined || b.err !== undefined) { if (a.err !== b.err) note(name + " THROW new=" + a.err + " old=" + b.err, shape(line, sec)); continue }
    if (at === bt) continue
    diff++
    const sh = () => `${shape(typeof input === "string" ? input : JSON.stringify(input), sec)}\n      OLD ${shape(bt, sec)}\n      NEW ${shape(at, sec)}`
    for (const s of sec) { const va = vis(s, at), vb = vis(s, bt); if (va > vb) note(name + " LEAK", sh() + ` S${sec.indexOf(s)} visible new=${va} old=${vb}`) }
    if (Object.values(a.hits).reduce((x: any, y: any) => x + y, 0) === 0) note(name + " ZEROHITS", sh())
    if (isJson && !parse(at) && parse(bt)) note(name + " BROKENJSON", sh())
    const again = name === "deep" ? run(nf, a.value) : run(nf, at)
    const agt = name === "deep" ? JSON.stringify(again.value) : again.text
    if (agt !== at) { const ob = name === "deep" ? JSON.stringify(run(of, b.value).value) : run(of, bt).text; note(name + (ob !== bt ? " UNSTABLE-both" : " UNSTABLE-new-only"), sh() + `\n      2ND ${shape(agt ?? "ERR " + again.err, sec)}`) }
  }
}
console.log("calls", n, "differing", diff)
for (const k of Object.keys(cnt)) { console.log("##", k, cnt[k]); for (const m of ex[k]!) console.log("   -", m) }
