// bun deepfuzz.ts <seed> <seconds> <out>: redactDeep, per string, NEW against PREV and V040, with shrinking
import { V, w, PW, TK, rng, rand, shown, mask, cnt } from "./lib.ts"
import { gen } from "../r14b/gen.ts"
const seed = Number(process.argv[2]), g = rng(seed), end = Date.now() + Number(process.argv[3]) * 1000
const strs = (o: any): string[] => { const out: string[] = []; const f = (n: any, d: number) => { if (typeof n === "string") out.push(n); else if (n && typeof n === "object") for (const e of Object.values(n)) f(e, d + 1) }; f(o, 0); return out }
const vals = (k: string, o: any): string[] => k === "ID" ? strs(o) : strs(V[k].core.redactDeep(o).value)
type Find = { ref: string; s: string; i: number }
const dec = (s: string) => { let t = s; for (let i = 0; i < 3 && /\\/.test(t); i++) t = t.replace(/\\u([0-9a-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\(["\\/])/g, "$1"); return s + "\n" + t }
const finds = (own: string, o: any, secrets: string[], refs = ["PREV", "V040"]): Find[] => {
  const a = vals(own, o).map(dec), out: Find[] = []
  if (!secrets.some(s => a.some(t => shown(s, t) >= 6))) return out
  for (const ref of refs) { const b = vals(ref, o).map(dec); for (const s of new Set(secrets)) for (const [i, t] of a.entries()) { const x = shown(s, t); if (x >= 6 && x >= shown(s, b[i] ?? "") + 4) { out.push({ ref, s, i }); break } } }
  return out
}
const p1 = rand(g, 12) + "5"
for (const ref of ["PREV", "V040"]) if (finds("ID", { log: w("API_", "KEY=") + p1 }, [p1], [ref]).length !== 1) throw new Error("planted difference not seen for " + ref)
const names = [PW, TK, "DB_" + PW, "auth", "cred", "session", "Cookie", "set-cookie", "a", "x", "log", "cmd", "keys", w("sec", "ret")]
const M = "[JANITOR-" + "REDACTED:assignment]"
function make(): { o: any; secrets: string[] } {
  const base = Array.from({ length: 2 + g.int(3) }, () => g.chance(0.8) ? rand(g, 10 + g.int(8)) + g.int(10) : rand(g, 5 + g.int(4)) + g.int(10))
  const join = () => g.pick(["", "", "", "/", "+", "\"", "\\", "\n", " ", ",", ";", "-", "\t", "é", "😀"])
  const code = () => g.pick(["\x1b[31m", "\x1b[0m", "\x1b(B", "\\u001b[1m", "\\e[m", "\x1b]8;;"])
  const comb = Array.from({ length: 1 + g.int(3) }, () => g.pick(base) + join() + g.pick(base) + (g.chance(0.2) ? join() + g.pick(base) : ""))
  const val = () => g.chance(0.55) ? g.pick(comb) : g.pick(base)
  const num = () => String(1e8 + g.int(9e8))
  const piece = (): string => g.pick([val, val, val, () => PW + "=" + val(), () => "API_KEY=" + val(), () => TK + "=\"" + val() + "\"", () => "c\x75rl -u me:" + val() + " h", () => "Cookie: sid=" + val(), () => "sid=" + val() + "; Path=/", () => "https://u:" + val() + "@h.io", () => { const c = val(), k = 1 + g.int(c.length - 1); return c.slice(0, k) + code() + c.slice(k) }, () => code() + val() + code(), () => M, () => "x", () => PW + "=", () => "Bearer " + val(), () => encodeURIComponent(val()), () => "sshpass -p " + val()])()
  const str = (): string => { let s = piece(); while (g.chance(0.35)) s += g.pick([" ", "\n", "", "; ", ","]) + piece(); return s }
  const doc = (d: number): string => { const m = () => g.r() < 0.15 ? num() : g.r() < 0.15 && d > 0 ? JSON.stringify(doc(d - 1)) : JSON.stringify(str()); let t = g.chance(0.5) ? "[" + Array.from({ length: 1 + g.int(4) }, m).join(",") + "]" : "{" + Array.from({ length: 1 + g.int(4) }, () => JSON.stringify(g.pick(names)) + ":" + m()).join(",") + "}"; if (g.chance(0.15)) t = `["${PW}=",${num()},"y",${JSON.stringify(str())}]`; if (g.chance(0.15)) t = t.replaceAll("/", "\\/"); return t }
  const leaf = (): any => { const r = g.r(); if (r < 0.62) return str(); if (r < 0.85) return doc(2); if (r < 0.92) return str() + "\n" + doc(1) + g.pick(["", "\n" + str()]); if (r < 0.96) return JSON.stringify(JSON.parse(doc(1)), null, 2); return g.pick([1, true, null]) }
  const node = (d: number): any => { const r = g.r(); if (d <= 0 || r < 0.72) return leaf(); if (r < 0.84) return Array.from({ length: 1 + g.int(3) }, () => node(d - 1)); return Object.fromEntries(Array.from({ length: 1 + g.int(3) }, () => [g.pick(names), node(d - 1)])) }
  let o: any = Object.fromEntries(Array.from({ length: 2 + g.int(4) }, () => [g.pick(names) + (g.chance(0.3) ? g.int(9) : ""), node(2)]))
  if (g.chance(0.08)) { const deepv = (n: number): any => n ? (g.chance(0.5) ? { [g.pick(names)]: deepv(n - 1), b: str() } : [str(), deepv(n - 1)]) : { [PW]: val(), z: str() }; o = { ...o, q: deepv(9 + g.int(4)), z9: str() } }
  return { o, secrets: [...base.filter(b => b.length > 9), ...comb] }
}
const shrink = (o: any, bad: (o: any) => boolean): any => {
  let cur = o, moved = true
  const variants = function* (n: any): Generator<any> {
    if (typeof n === "string") { for (let size = n.length >> 1; size >= 1; size >>= 1) for (let i = 0; i + size <= n.length; i += size) yield n.slice(0, i) + n.slice(i + size); return }
    if (Array.isArray(n)) { for (let i = 0; i < n.length; i++) yield n.filter((_, j) => j !== i); for (let i = 0; i < n.length; i++) for (const x of variants(n[i])) yield n.map((e, j) => j === i ? x : e); return }
    if (n && typeof n === "object") { const e = Object.entries(n); for (let i = 0; i < e.length; i++) yield Object.fromEntries(e.filter((_, j) => j !== i)); for (let i = 0; i < e.length; i++) for (const x of variants(e[i]![1])) yield Object.fromEntries(e.map((p, j) => j === i ? [p[0], x] : p)) }
  }
  const stop = Date.now() + 2500
  while (moved && Date.now() < stop) { moved = false; for (const x of variants(cur)) { if (Date.now() > stop) break; let b = false; try { b = bad(x) } catch {} if (b) { cur = x; moved = true; break } } }
  return cur
}
const EX = process.argv[5] ? new RegExp(process.argv[5]) : undefined
const stats: Record<string, number> = {}, kept: any[] = []; let n = 0
const add = (k: string) => (stats[k] = (stats[k] ?? 0) + 1)
while (Date.now() < end) {
  n++
  const { o, secrets } = make()
  if (EX && EX.test(JSON.stringify(o))) { n--; continue }
  let f: Find[]
  try { f = finds("NEW", o, secrets) } catch (e) { add("throw"); kept.push({ q: "throw", o, e: String(e).slice(0, 80) }); continue }
  const r = V.NEW.core.redactDeep(o)
  if (cnt(r.hits) === 0 && JSON.stringify(r.value) !== JSON.stringify(o)) { add("changed-without-hits"); kept.push({ q: "nohits", o }) }
  if (n % 3 === 0) { const r2 = V.NEW.core.redactDeep(r.value); const t1 = JSON.stringify(r.value), t2 = JSON.stringify(r2.value); if (t1 !== t2) { add("second-changes"); const p = V.PREV.core.redactDeep(o).value; const pc = JSON.stringify(V.PREV.core.redactDeep(p).value) !== JSON.stringify(p); if (!pc) { add("second-changes:prev-stable"); kept.push({ q: "second", o }) } const t3 = JSON.stringify(V.NEW.core.redactDeep(r2.value).value); if (t3 !== t2) { add("third-changes"); kept.push({ q: "third", o }) } } }
  for (const x of f) { add("leak:" + x.ref); if (kept.filter(k => k.ref === x.ref).length < 14) { const m = shrink(o, c => finds("NEW", c, [x.s], [x.ref]).length > 0); kept.push({ q: "leak", ref: x.ref, s: x.s, o: m, secrets, both: finds("NEW", m, [x.s]).map(y => y.ref) }) } }
}
await Bun.write(process.argv[4]!, JSON.stringify(kept))
console.log("deepfuzz seed", seed, "objects", n, JSON.stringify(stats))
