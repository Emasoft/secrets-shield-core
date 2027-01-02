// bun deep.ts <seed> <seconds> <out>: redactDeep on objects with named members and copies.
import { V, rng, rand, shown, cnt, PW, TK, w } from "./lib.ts"
const g = rng(Number(process.argv[2])), end = Date.now() + Number(process.argv[3]) * 1000
const odd = ["\"", "\\", "/", ",", "é", " ", "{", "}", "[", "\x27", "\n", "\t", ";", "=", ":", "\x1b[m", "\\n", "%20", "<", "&", "😀", ".", "-", "_"]
const names = [PW, TK, "access_" + TK, "API_" + "KEY", w("sec", "ret"), "sessionId", w("Coo", "kie"), "auth", "credential", PW + "=", "db." + PW, "a", "log", "x-api-key", TK + ".ts", "passwd", "key", "KEY_ID", "monkey"]
let n = 0
const stats: Record<string, number> = {}, found: any[] = []
const strings = (v: any): string => JSON.stringify(v, (_, x) => x) // compared decoded below
const all = (v: any): string => typeof v === "string" ? v : v && typeof v === "object" ? Object.values(v).map(all).join("\u0000") : String(v)
while (Date.now() < end) {
  n++
  const S: string[] = []
  const mk = () => { if (S.length && g.chance(0.5)) { const b = g.pick(S); const k = g.r(); if (k < 0.5) return b; const v = k < 0.6 ? b + rand(g, 8) + "4" : k < 0.7 ? rand(g, 8) + "4" + b : k < 0.8 ? b + g.pick(odd) + rand(g, 6) + "7" : b; if (v !== b) S.push(v); return v } let v = rand(g, 6 + g.int(12)) + g.int(10); while (g.chance(0.3)) v += g.pick(odd) + rand(g, 1 + g.int(8)); S.push(v); return v }
  const str = (d: number): string => g.pick([() => mk(), () => mk(), () => mk(), () => "x " + mk() + " y", () => PW + "=" + mk(), () => "a " + TK + "=\"" + mk() + "\"", () => "c\x75rl -u me:" + mk() + " h", () => "https://u:" + mk() + "@h.io", () => "\n" + mk() + "\n" + PW + "=" + mk(), () => d > 0 ? JSON.stringify(obj(d - 1)) : mk(), () => d > 0 ? JSON.stringify(obj(d - 1), null, 2) : "z", () => mk() + "," + mk(), () => "[]", () => "sshpass -p " + mk()])()
  const obj = (d: number): any => Object.fromEntries(Array.from({ length: 1 + g.int(3) }, () => [g.pick(names), g.chance(0.15) && d > 0 ? obj(d - 1) : g.chance(0.1) ? [str(d), str(d)] : str(d)]))
  const o = obj(2)
  const r = Object.fromEntries(["NEW", "PREV", "V040"].map(k => [k, V[k].core.redactDeep(o)]))
  const t = Object.fromEntries(["NEW", "PREV", "V040"].map(k => [k, all(r[k].value)]))
  for (const s of new Set(S)) { const x = shown(s, t.NEW!), y = shown(s, t.PREV!), z = shown(s, t.V040!); if (x >= 5 && x >= Math.min(y, z) + 3) { const k = (y + 3 <= x ? "prev" : "") + (z + 3 <= x ? "v040" : ""); stats["leak:" + k] = (stats["leak:" + k] ?? 0) + 1; found.push({ q: k, o, s, S, x, y, z }) } }
  const same = JSON.stringify(r.NEW!.value) === JSON.stringify(o)
  if (same && cnt(r.NEW!.hits)) { stats.hits0 = (stats.hits0 ?? 0) + 1; found.push({ q: "hits0", o, S }) }
  if (!same && !cnt(r.NEW!.hits)) { stats.nohits = (stats.nohits ?? 0) + 1; found.push({ q: "nohits", o, S }) }
  const two = V.NEW!.core.redactDeep(r.NEW!.value).value
  if (JSON.stringify(two) !== JSON.stringify(r.NEW!.value)) { const p2 = V.PREV!.core.redactDeep(r.PREV!.value).value; const k = JSON.stringify(p2) === JSON.stringify(r.PREV!.value) ? "twice:prevstable" : "twice:prevun"; stats[k] = (stats[k] ?? 0) + 1; found.push({ q: k, o, S }) }
}
await Bun.write(process.argv[4]!, JSON.stringify(found))
console.log("deep", n, JSON.stringify(stats))
const mask = (t: string, s: string[]) => { [...new Set(s)].sort((a, b) => b.length - a.length).forEach((v, i) => { for (const f of [v, JSON.stringify(v).slice(1, -1), JSON.stringify(JSON.stringify(v).slice(1, -1)).slice(1, -1)]) t = t.replaceAll(f, "{v" + i + ":" + v.replace(/[A-Za-z0-9]+/g, m => "w" + m.length) + "}") }); return t.replace(/\[JANITOR-REDACTED:([a-z-]+)\]/g, "<<$1>>").replaceAll(PW, "pw_").replaceAll(TK, "tk_").replaceAll("secr\x65t", "se_").replaceAll("API_K\x45Y", "AK_").replaceAll("Cookie", "Ck_") }
for (const q of ["prev", "prevv040", "v040", "hits0", "nohits", "twice:prevstable"]) {
  const L = found.filter(x => x.q === q).sort((a, b) => JSON.stringify(a.o).length - JSON.stringify(b.o).length).slice(0, 5)
  for (const x of L) { console.log("--", q, x.x, x.y, x.z, "\nIN  ", mask(JSON.stringify(x.o), x.S)); for (const k of ["NEW", "PREV", "V040"]) { const r = V[k].core.redactDeep(x.o); console.log(k.padEnd(4), mask(JSON.stringify(r.value), x.S), JSON.stringify(r.hits)) } }
}
