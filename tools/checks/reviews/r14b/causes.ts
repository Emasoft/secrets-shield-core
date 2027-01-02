// bun keep.ts <seed> <seconds>: keepDocuments alone; random stretches of a document replaced by marks, small alphabet so that pieces repeat.
import { V, rng, isDoc } from "./lib.ts"
const keep = V.NEW.core.keepDocuments, M = "[JANITOR-" + "REDACTED:", g = rng(Number(process.argv[2])), end = Date.now() + Number(process.argv[3]) * 1000
const MK = /\[JANITOR-REDACTED:[A-Za-z0-9_-]+\]/g
const V5 = (await import(process.env.VERSIONS + '/k5/core/patterns.ts') as any).keepDocuments; const size = (v: any): number => 1 + (v && typeof v === 'object' ? Object.values(v).reduce((n: number, x) => n + size(x), 0) : 0)
const stats: any = { n: 0, broken: 0, moreShown: 0, notDoc: 0, same: 0, threw: 0, emptied: 0 }, ex: any = {}
const AL = "ab1-:,\"\\\n é😀\u2028\ue000/u"
const S = () => Array.from({ length: g.int(9) }, () => g.pick([...AL])).join("") + (g.chance(0.1) ? M + "x]" : "")
const node = (d: number): any => d > 0 && g.chance(0.55) ? (g.chance(0.5) ? Array.from({ length: g.int(4) }, () => node(d - 1)) : Object.fromEntries(Array.from({ length: g.int(4) }, () => [S(), node(d - 1)]))) : g.chance(0.15) ? JSON.stringify([node(d - 1), S()]) : g.chance(0.25) ? g.pick([1, 11, -1.5e10, 1e-7, 1111]) : g.chance(0.1) ? g.pick([true, null]) : S()
const plain = (t: string) => t.replace(MK, "\u0001")
const sub = (a: string, b: string) => { let i = 0; for (let k = 0; k < b.length; k++) if (i < a.length && a[i] === b[k]) i++; return i === a.length }
// characters that are no sign, blank or quote, outside markers, without the words of JSON
const letters = (t: string) => plain(t).replace(/true|false|null/g, "").replace(/[\s{}[\],:"\\\u0001]/g, "")
while (Date.now() < end) {
  const o = g.chance(0.5) ? [node(3), node(2)] : { a: node(3), [S()]: node(2) }
  const t = JSON.stringify(o, null, g.pick([undefined, undefined, 1, 2])), k = Math.min(4, 1 + g.int(4))
  let cuts = Array.from({ length: k * 2 }, () => 1 + g.int(t.length)).sort((a, b) => a - b), out = "", at = 0
  if (new Set(cuts).size !== cuts.length) continue
  // no cut inside an existing marker
  let bad = false
  for (const m of t.matchAll(MK)) if (cuts.some(c => c > m.index && c < m.index + m[0].length)) bad = true
  if (bad) continue
  for (let i = 0; i < cuts.length; i += 2) { out += t.slice(at, cuts[i]) + M + "k" + i + "]"; at = cuts[i + 1]! }
  out += t.slice(at); stats.n++
  let r = ""
  try { r = keep(t, out) } catch (e) { stats.threw++; ex.threw ??= [t, out, String(e)]; continue }
  if (!isDoc(out)) { stats.broken++; if (!isDoc(r)) { const q = V5(t, out); let c = 'other'; if (isDoc(q)) { const dup = (x: any, d: string) => size(JSON.parse(x)) !== size(JSON.parse(d)); c = dup(t, q) ? 'hidden names would merge' : 'repaired before, not now'; } else if (out.replace(MK, '') === '') c = 'hidden whole'; stats['cause: ' + c] = (stats['cause: ' + c] ?? 0) + 1; stats.notDoc++; ex.notDoc ??= [t, out, r] } }
  if (!sub(letters(r).replace(/u/g, ""), letters(out).replace(/u/g, "")) ) { stats.moreShown++; if (!ex.more || ex.more[0].length > t.length) ex.more = [t, out, r] }
  if (r === t) { stats.same++; ex.same ??= [t, out] }
}
console.log(JSON.stringify(stats)); console.log(JSON.stringify(ex, null, 1).replaceAll("JANITOR-REDACTED", "JR"))
