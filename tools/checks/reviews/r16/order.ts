// NEW against BEFORE (the commit alone) and the places of the originals: deep values, order, equal strings. bun order.ts <seed>
import { V, w, PW, TK, rng, rand, shown, cnt } from "./lib.ts"
const g = rng(Number(process.argv[2])), end = Date.now() + 45000
const J = JSON.stringify, MK = /\[JANITOR-REDACTED:[a-z0-9-]*\]/g, names = [PW, TK, "a", "b", "7", "3", "Cookie", "set-cookie", "cred", "token.ts", "log", "__proto__x", "constructor"]
const strs = (o: any): string[] => typeof o === "string" ? [o] : o && typeof o === "object" ? Object.values(o).flatMap(strs) : []
const sub = (s: string, t: string) => { let i = 0; for (const c of t) if (i < s.length && s[i] === c) i++; return i === s.length }
const c: Record<string, number> = {}, ex: any[] = []; let n = 0, deepest = 0; const add = (k: string, o?: any) => { c[k] = (c[k] ?? 0) + 1; if (o && ex.length < 6) ex.push([k, o]) }
while (Date.now() < end) { n++
  const A = rand(g, 11) + "4", B = rand(g, 6) + "7", C = rand(g, 11) + "8", AB = A + B, vals = [A, AB, AB, C, C + AB, B + A]
  const code = "\x1b[0m", leaf = (): any => g.pick([() => g.pick(vals), () => "API_" + "KEY=" + A, () => "x " + g.pick(vals) + " y", () => g.pick(vals) + code + " z", () => J([g.pick(vals), g.pick(vals)]), () => J({ [PW]: g.pick(vals), q: `["${PW}=",${48213377},"y"]` }), () => "[JANITOR-" + "REDACTED:assignment] " + g.pick(vals), () => "sid=" + g.pick(vals), () => 5, () => null, () => ""])()
  const node = (d: number): any => d === 0 ? leaf() : g.chance(0.5) ? Array.from({ length: 1 + g.int(3) }, (_, i) => i ? leaf() : node(d - 1)) : Object.fromEntries(Array.from({ length: 1 + g.int(3) }, (_, i) => [g.pick(names), i ? leaf() : node(d - 1)]))
  const d = g.int(17); deepest = Math.max(deepest, d); const o = { z: leaf(), top: node(d), [PW]: AB, q: leaf(), y: node(g.int(3)) }
  const a = V.NEW.core.redactDeep(o), b = V.BEFORE.core.redactDeep(o)
  const so = strs(o), sa = strs(a.value), sb = strs(b.value)
  if (J(Object.keys(o)) !== J(Object.keys(a.value)) || so.length !== sa.length) { add("shape", o); continue }
  let bad = false
  for (let i = 0; i < so.length; i++) { if (sa[i] !== sb[i]) { add("strings the commit changed"); if (sb[i]!.replace(MK, "") === "" && sa[i]!.replace(MK, "") !== "") add("whole before, shows now", o) } if (!sub(sa[i]!.replace(MK, "").replace(/["\\]/g, ""), so[i]!.replace(/["\\]/g, ""))) { bad = true } if (vals.some(v => shown(v, sa[i]!) >= shown(v, sb[i]!) + 3 && shown(v, sa[i]!) >= 5)) add("shows more than before the commit", o); if ((so[i]!.match(/[\]}]$/) && so[i]![0]!.match(/[[{]/))) { try { JSON.parse(so[i]!); try { JSON.parse(sa[i]!) } catch { if (sa[i]!.replace(MK, "") !== "") { let prev = true; try { JSON.parse(sb[i]!) } catch { prev = false } add("inner document broken" + (prev ? ":ok before" : ""), o) } } } catch {} } }
  if (bad) add("text that is not of this string", o)
  if (J(a.hits) !== J(b.hits)) add("hits other than before")
}
console.log("order seed", process.argv[2], "objects", n, "deepest", deepest, J(c)); for (const [k, o] of ex) console.log(k, J(o).slice(0, 900))
