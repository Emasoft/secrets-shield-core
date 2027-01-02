import { V, w, PW, TK, rand, rng, deep, mask, shown } from "./lib.ts"
const g = rng(12); const a = rand(g, 11) + "4", b = rand(g, 11) + "7", n = "4821337712", E = "\x1b[0m"
const N = { a, b, n }, AK = "API_" + "KEY="
const cs: Record<string, any> = {
  D1: { log: PW + "=" + a + b, x: "Bearer " + b + " " + a + b + E, [PW]: a + b },
  D1nocode: { log: PW + "=" + a + b, x: "Bearer " + b + " " + a + b, [PW]: a + b },
  D2: { x: AK + b + " " + a + b + E, log: PW + "=" + a + b, [PW]: a + b },
  D2nolog: { x: AK + b + " " + a + b + E, [PW]: a + b },
  D3: { q: AK + b, x: a + b + E + " Bear\x65r Zk39dkQpwk2k", log: PW + "=" + a + b, [PW]: a + b },
  D3nomember: { q: AK + b, x: a + b + E + " Bear\x65r Zk39dkQpwk2k", log: PW + "=" + a + b },
  D3nolog: { q: AK + b, x: a + b + E + " Bear\x65r Zk39dkQpwk2k", [PW]: a + b },
  D4number: { log: PW + "=" + a, x: `["${PW}=",${n},"y","${a}${b}"]`, [PW]: a + b },
  D4list: { log: PW + "=" + a, x: `["${PW}=",${n},"y"]\n${a}${b}`, [PW]: a + b },
  D5twomembers: { q: AK + b, x: AK + "Zk39dkQpwk2k " + E + a + b, [PW]: a + b, [TK]: a + b },
}
for (const [k, o] of Object.entries(cs)) { console.log(k, ["NEW", "BEFORE", "PREV", "V040"].map(ver => { const t = JSON.stringify(deep(ver, o).value); return ver + "=" + [a, b].map(s => shown(s, t)).join("/") }).join(" "), mask(JSON.stringify(o), N), "->", mask(JSON.stringify(deep("NEW", o).value), N)) }
// which value gives redact hides of number doc for redactJsonLine of the whole object
