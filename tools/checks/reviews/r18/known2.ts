// search for copies: hideKnown of two versions called directly. usage: bun known.ts <old root> <seed> <secs>
import { seed, rnd, pick, word } from "./lib.ts"
const [o, sd, secs] = process.argv.slice(2) as string[]
const A: any = await import(o + "/core/patterns.ts"), B: any = await import(import.meta.dir + "/x/new/core/patterns.ts")
seed(Number(sd)); const M = (k: string) => "[JANITOR-" + "REDACTED:" + k + "]", kinds = ["assignment", "jwt", "url-password", "npm-token"]
const alpha = ["ab1", "abcu0019\\", "aB3\"/%&", "ab12 -\n"]
const w = (n: number, a: string) => Array.from({ length: n }, () => a[rnd(a.length)]).join("")
let n = 0, hid = 0, bad = 0, many = 0, plant = 0
const PL = process.argv[5]; const end = Date.now() + Number(secs) * 1000
while (Date.now() < end) {
  const a = pick(alpha), big = rnd(4) !== 0, vals: string[] = []
  const k = big ? 270 + rnd(150) : 1 + rnd(8)
  for (let i = 0; i < k; i++) vals.push(vals.length && rnd(2) ? pick([() => pick(vals) + w(1 + rnd(4), a), () => w(1 + rnd(4), a) + pick(vals), () => pick(vals).slice(1 + rnd(3)) || "x1", () => encodeURIComponent(pick(vals)), () => JSON.stringify(pick(vals)).slice(1, -1), () => pick(vals) + pick(vals)])().slice(0, 60) : big && rnd(3) ? word(8 + rnd(8)) : w(3 + rnd(10), a))
  let t = ""; const m = 2 + rnd(14)
  for (let i = 0; i < m; i++) t += pick([() => pick(vals), () => pick(vals), () => pick(vals).slice(rnd(3)), () => encodeURIComponent(pick(vals)), () => JSON.stringify(pick(vals)).slice(1, -1), () => w(rnd(6), a), () => pick(["\\", "\\u", "\\u0", "\\u00", "\\u001", "\\\\", " "]), () => M(pick(kinds)), () => w(20, a)])()
  // values added in steps, with a call between, so that the prepared state grows; a late one can be short
  const fa = new Map<string, string>(), fb = new Map<string, string>(), all = new Map<string, string>(), before = new Map<string, string>(), rest = new Map<string, string>()
  const cut = rnd(vals.length + 1), twoMaps = rnd(3) === 0
  let i = 0
  for (const v of vals) { if (v === "") continue; const kd = pick(kinds); if (!all.has(v)) (i < cut ? before : rest).set(v, kd); if (!all.has(v)) all.set(v, kd); fa.has(v) || (fa.set(v, kd), fb.set(v, kd)); if (i++ % 7 === 3) { A.xHideKnown(t, fa); B.xHideKnown(t, fb) } }
  let p: string, q: string
  try { p = A.xHideKnown(t, twoMaps ? new Map(all) : fa) } catch (e) { p = "ERR" + e }
  try { q = twoMaps ? B.xHideKnown(t, rest, before) : B.xHideKnown(t, fb) } catch (e) { q = "ERR" + e }
  if (PL && n % 50 === 0) q = q.replace("assignment", "jwt"); n++; if (big) many++; if (p !== t) hid++
  if (n === 5 && p !== t && p + " " !== q) plant++
  if (p !== q && bad++ < 4) console.log("DIFF", twoMaps, k, JSON.stringify([...t].join("·")).slice(0, 700), "\n A", p.slice(0, 400), "\n B", q.slice(0, 400), "\n vals", vals.slice(0, 9).map(v => [...v].join("·")).join(" | "))
}
console.log("known", o.split("/").pop(), "seed", sd, "texts", n, "with a mark", hid, "over the limit maybe", many, "different", bad)
