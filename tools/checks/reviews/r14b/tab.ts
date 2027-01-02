// the second cause under B: a value with a line end or a tab, and its written copy
import { V, rng, rand, PW, shown } from "./lib.ts"
const g = rng(5), a = rand(g, 9) + "7", b = rand(g, 9) + "8"
for (const [l, sep] of [["tab", "\t"], ["line end", "\n"], ["quote", "\""], ["backslash", "\\"]] as const) for (const [f, copy] of [["raw copy", a + sep + b], ["written copy", JSON.stringify(a + sep + b).slice(1, -1)]] as const) for (const [h, val] of [["url", "db://u:" + a + sep + b + "@h"], ["plain", a + sep + b]] as const) {
  const o = { [PW]: val, x: copy }
  console.log(l, "|", f, "|", h, "|", ["NEW", "PREV", "V040"].map(n => { const r = V[n].core.redactDeep(o).value; return n + " member shows " + Math.max(shown(a, r[PW]), shown(b, r[PW])) + "/10, x shows " + shown(a, r.x) + "+" + shown(b, r.x) }).join(" ; "))
}
