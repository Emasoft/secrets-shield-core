import { V, w, PW, TK, rand, rng, deep, mask, shown } from "./lib.ts"
const g = rng(9); const v = rand(g, 8), x = rand(g, 8) + "7"
const N = { v, x }
for (const [k, o] of Object.entries({ C1: { [PW]: v + x, a: v + "\x1b[31m" + x + " sshpass -pLb9" }, C2: { [PW]: v + x, a: v + "\x1b[31m" + x + " API_" + "KEY=Zq83kLm2" }, C3: { [PW]: v + x, a: "API_" + "KEY=Zq83kLm2 done\n" + v + "\x1b[31m" + x }, C4: { a: "API_" + "KEY=Zq83kLm2 done\n" + v + "\x1b[31m" + x, [PW]: v + x } })) { console.log(k, ["NEW", "BEFORE", "PREV", "V040"].map(ver => { const t = JSON.stringify(deep(ver, o).value); return ver + "=" + [v, x].map(s => shown(s, t)).join("/") }).join(" "), mask(JSON.stringify(o), N)) }
