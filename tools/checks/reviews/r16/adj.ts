import { V, w, PW, mask, run, rng, rand } from "./lib.ts"
const a = "Qz7Lm2KdX4", AK = "API_" + "KEY="
const N = (b: string) => ({ a, b })
for (const b of ["k9", "k9Zr", "k9ZrTb", "k9ZrTbXw55"]) for (const [k, x] of [["one", a + b], ["two glued", a + b + a + b], ["three glued", (a + b).repeat(3)], ["two, blank", a + b + " " + a + b], ["in text", "x " + a + b + " y"]] as const) { const o = { log: AK + a, x, [PW]: a + b }; console.log(b.length, k.padEnd(11), ["NEW", "BEFORE", "PREV", "V040"].map(ver => ver + " " + mask(JSON.stringify(V[ver].core.redactDeep(o).value.x), N(b)) + (ver === "NEW" ? " member " + mask(V[ver].core.redactDeep(o).value[PW], N(b)) : "")).join(" | ")) }
