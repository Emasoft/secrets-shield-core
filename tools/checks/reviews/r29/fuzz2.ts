import { ROOTS } from "../recheck/versions.ts"
// short, blank-focused texts; every entry point only when redact or redactText differs
const N = await import(`${ROOTS.NEW}/core/patterns.ts`)
const O = await import(`${ROOTS.V050}/core/patterns.ts`)
const { redactAnsi: nA } = await import(`${ROOTS.NEW}/core/ansi.ts`)
const { redactAnsi: oA } = await import(`${ROOTS.V050}/core/ansi.ts`)
let seed = Number(process.argv[2])
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const pick = <T>(a: readonly T[]): T => a[Math.floor(rnd() * a.length)]!
const AL = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwyz"
const word = (n: number) => { let s = ""; for (let i = 0; i < n; i++) s += i % 4 === 2 ? pick([..."23456789"]) : pick([...AL]); return s }
const NAME = ["password=", "token: ", "x api_key=", "--password ", "\"password\": ", "setenv('API_KEY', ", "nextToken=", "session=", "sshpass -p ", "-u bob:", "https://u:", "Cookie: a=", "password = c ? ", "Password="]
const Q = ["'", "\"", "`", "\\\"", "\\'"], B = [" ", "\t", "  ", "\\t", "\n", "\x1b[0m ", " \x1b[0m", "\u00a0"], J = ["", " ", ";", ",", "\n", "@h ", "&token=", "/", ":", "\\", "-", "="]
const lcp = (s: string, o: string) => { for (let l = s.length; l > 3; l--) for (let i = 0; i + l <= s.length; i++) if (o.includes(s.slice(i, i + l))) return l; return 0 }
const cnt: Record<string, number> = {}, ex: Record<string, string> = {}
const note = (k: string, m: () => string) => { cnt[k] = (cnt[k] ?? 0) + 1; const s = m(); if (ex[k] === undefined || s.length < ex[k]!.length) ex[k] = s }
const run = (f: any, x: string) => { try { return f(x).text as string } catch (e) { return "THROW " + (e as Error).message } }
const deep = (m: typeof N) => (x: string) => ({ text: JSON.stringify(m.redactDeep(JSON.parse(x)).value) })
const t0 = Date.now(); let n = 0, d = 0
while (Date.now() - t0 < 52000) {
  const sec: string[] = []; const s = () => { if (sec.length && rnd() < 0.3) return pick(sec); const v = word(pick([6, 9, 14, 20, 44])); sec.push(v); return v }
  let t = ""
  for (let i = 0, k = pick([1, 2, 2, 3]); i < k; i++) { const q = pick(Q), q2 = rnd() < 0.8 ? q : pick(Q), nest = rnd() < 0.3; t += pick(NAME) + q + (rnd() < 0.7 ? pick(B) : "") + (nest ? s() + pick(J) + pick(NAME) + pick([...Q, ""]) + (rnd() < 0.5 ? pick(B) : "") : "") + s() + (rnd() < 0.5 ? pick(B) : "") + q2 + pick(J) + (rnd() < 0.2 ? s() : "") }
  const w = rnd() < 0.5 ? t : JSON.stringify({ [pick(["cmd", "password"])]: t }), isJ = w !== t
  n++
  const a0 = run(N.redact, w), b0 = run(O.redact, w)
  if (a0 === b0) continue
  d++
  const sh = (x: string) => { let r = x; [...sec].sort((p, q) => q.length - p.length).forEach(v => { r = r.split(v).join(`<S${sec.indexOf(v)}:${v.length}>`) }); return JSON.stringify(r) }
  const E: Array<[string, any, any]> = [["redact", N.redact, O.redact], ["redactText", N.redactText, O.redactText], ["redactAnsi", nA, oA]]
  if (isJ) E.push(["redactJsonLine", N.redactJsonLine, O.redactJsonLine], ["redactDeep", deep(N), deep(O)])
  for (const [k, nf, of] of E) {
    const a = run(nf, w), b = run(of, w), m = () => `${sh(w)}\n   OLD ${sh(b)}\n   NEW ${sh(a)}`
    if (a.startsWith("THROW") !== b.startsWith("THROW")) note(k + " THROW-differs", m)
    for (const v of sec) { const x = lcp(v, a), y = lcp(v, b); if (x > y) note(k + " LEAK", () => m() + `\n   S${sec.indexOf(v)} new=${x} old=${y}`) }
    if (isJ) { let ok = true; try { JSON.parse(a) } catch { ok = false } let okO = true; try { JSON.parse(b) } catch { okO = false } if (!ok) note(k + (okO ? " BROKEN-new-only" : " BROKEN-both"), m) }
    const a2 = run(nf, a); if (a2 !== a) { note(k + (run(of, b) !== b ? " UNSTABLE-both" : " UNSTABLE-new-only"), () => m() + `\n   2ND ${sh(a2)}`); for (const v of sec) if (lcp(v, a2) > lcp(v, a)) note(k + " 2ND-SHOWS", m) }
  }
}
console.log("texts", n, "differing", d); for (const k of Object.keys(cnt).sort()) console.log("##", k, cnt[k], "\n   ", ex[k])
