import { V, PW, TK, rng, rand } from "./lib.ts"
const g = rng(Number(process.argv[2])), end = Date.now() + 45000, AK = "API_" + "KEY="
const sg = "!#$%&()*+,-./:;<=>?@[]^_{|}~'\"\\", c: Record<string, number> = {}, ex: Record<string, string[]> = {}
const rest = () => { let s = ""; const n = 4 + g.int(12); while (s.length < n) s += g.chance(0.22) ? sg[g.int(sg.length)] : rand(g, 1); return s }
let n = 0; const names = [PW, TK, "apiKey", "secret", "auth", "session", "cred", "DB_" + PW, "accessKey"]
const vis = (v: string, r: string) => { let k = 0; for (const p of r.split(/(?<=.{4})/s)) if (p.length === 4 && v.includes(p)) k += 4; return k }
while (Date.now() < end) { n++
  const a = rand(g, 10 + g.int(5)) + g.int(10), r = rest(), side = g.int(3), r2 = side === 2 ? rest() : "", s = side === 0 ? a + r : side === 1 ? r + a : r + a + r2, name = g.pick(names)
  const o = { log: AK + a, x: "x " + s + " y", [name]: s }
  const vs = ["NEW", "PREV", "V040"].map(k => { const v = V[k].core.redactDeep(o).value; return [vis(v[name], r + r2), vis(v.x, r + r2)] as const })
  const key = (i: number, w: string) => { if (vs[0]![i]! >= vs[1]![i]! + 4) { const k = w + " worse than PREV"; c[k] = (c[k] ?? 0) + 1; const at = s.indexOf(a), sh = (side === 1 ? "before:" + s[at - 1] : "behind:" + s[at + a.length]); const kk = k + " " + sh; c[kk] = (c[kk] ?? 0) + 1; if ((ex[k] ??= []).length < 6) ex[k]!.push(JSON.stringify(s.replace(a, "<a>")) + " NEW " + JSON.stringify(V.NEW.core.redactDeep(o).value[i ? "x" : name].replace(/\[JANITOR-REDACTED:[a-z-]*\]/g, "<M>")) + " V040 shows " + vs[2]![i]) } if (vs[0]![i]! >= vs[2]![i]! + 4) { const k = w + " worse than V040"; c[k] = (c[k] ?? 0) + 1; if ((ex[k] ??= []).length < 6) ex[k]!.push(JSON.stringify(s.replace(a, "<a>"))) } }
  key(0, "member"); key(1, "copy")
}
console.log("objects", n, JSON.stringify(c, null, 1), JSON.stringify(ex, null, 1))
