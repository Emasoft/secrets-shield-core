// bun fuzz.ts <seed> <seconds>: random texts through all functions, NEW against PREV and V040.
import { V, rng, run, isDoc, shown, cnt, FNS } from "./lib.ts"
import { gen } from "./gen.ts"
import { docsOf } from "./docs.ts"
const seed = Number(process.argv[2]), end = Date.now() + Number(process.argv[3]) * 1000
const out = process.argv[4]!
const MARK = /\[JANITOR-REDACTED:[A-Za-z0-9_-]+\]/g
const shape = (v: any): any => (Array.isArray(v) ? v.map(shape) : v && typeof v === "object" ? Object.values(v).map(shape) : typeof v === "number" ? 1 : typeof v === "string" ? 1 : v)
const found: any[] = []
const stats: Record<string, number> = {}
const add = (k: string) => (stats[k] = (stats[k] ?? 0) + 1)
let n = 0, runs = 0
const g = rng(seed)
while (Date.now() < end) {
  const c = gen(g); n++
  const fns = ["redact", "redactText", "deepStr", "all", ...(g.chance(0.3) ? ["blocks", "ansi"] : []), ...(isDoc(c.text) && !c.text.includes("\n") ? ["jsonLine"] : [])]
  for (const fn of fns) {
    const c0 = process.cpuUsage(); const a = run("NEW", fn, c.text); const c1 = process.cpuUsage(c0); const c2 = process.cpuUsage(); const b = run("PREV", fn, c.text); const c3 = process.cpuUsage(c2)
    const [ta, tb] = [(c1.user + c1.system) / 1000, (c3.user + c3.system) / 1000]
    if (ta > 100 && ta > 4 * tb) { add("slow:" + fn); found.push({ q: "SLOW", fn, ...c, ta, tb }) }
    runs++
    if (a.err) { add("newErr:" + fn); found.push({ q: "ERR", fn, ...c, err: a.err, prevErr: b.err }); continue }
    if (b.err) add("prevErr:" + fn)
    let z: any
    for (const s of new Set(c.secrets)) {
      const x = shown(s, a.text); if (x < 5) continue
      const y = b.err ? 0 : shown(s, b.text)
      if (x >= y + 3 && !/[<>][A-Za-z_]+\s*[=:]/.test(c.text)) { z ??= run("V040", fn, c.text); add("leakPrev:" + fn + (b.err ? ":prevErr" : "")); found.push({ q: "LEAK", fn, ...c, s, x, y, v40: z.err ? "err" : shown(s, z.text), prevErr: b.err }) }
    }
    if (fn !== "ansi") {
      const L = a.text.split("\n")
      const ds = docsOf(c.text)
      if (ds.length && ds[0]![0] < 0) {
        if (!isDoc(a.text)) { add("broke:" + fn); found.push({ q: "BROKE", fn, ...c, prev: isDoc(b.text) }) }
        else if (JSON.stringify(shape(JSON.parse(a.text))) !== JSON.stringify(shape(JSON.parse(c.text)))) { const p = isDoc(b.text) && JSON.stringify(shape(JSON.parse(b.text))) === JSON.stringify(shape(JSON.parse(c.text))); add("shape:" + (p ? "prevok" : "prevbad") + ":" + fn); if (p || !isDoc(b.text)) found.push({ q: "SHAPE", fn, ...c, prev: p }) }
      } else if (ds.length && L.length === c.text.split("\n").length) for (const [i, j] of ds) {
        const x = L.slice(i, j + 1).join("\n").trimEnd().replace(/,$/, "")
        if (!isDoc(x) && !c.text.includes("BEGIN")) { const p = b.text.split("\n").slice(i, j + 1).join("\n").trimEnd().replace(/,$/, ""); add("brokeBlock:" + (isDoc(p) ? "prevok" : "prevbad") + ":" + fn); found.push({ q: "BLOCK", fn, ...c, i, j, prev: isDoc(p) }) }
      }
    }
    const marks = (t: string) => (t.match(MARK) ?? []).length
    if (a.text === c.text && cnt(a.hits) > 0) { add("hitsNoChange:" + fn); found.push({ q: "HITS0", fn, nested: /"[\\nrt\s]*[{[]/.test(c.text), ...c, prevSame: b.text === c.text && cnt(b.hits) > 0 }) }
    if (cnt(a.hits) === 0 && a.text !== c.text) { add("changeNoHits:" + fn); found.push({ q: "NOHITS", fn, ...c, prevSame: cnt(b.hits) === 0 && b.text !== c.text }) }
    if (g.chance(0.4)) {
      const a2 = run("NEW", fn, a.text)
      if (a2.text !== a.text) { const b2 = b.err ? b : run("PREV", fn, b.text); const ps = !b.err && b2.text === b.text; add("unstable:" + (ps ? "prevstable" : "prevun") + ":" + fn); if (ps) found.push({ q: "TWICE", fn, ...c, err2: a2.err }) }
    }
  }
}
await Bun.write(out, JSON.stringify(found))
console.log("seed", seed, "texts", n, "runs", runs, JSON.stringify(stats))
