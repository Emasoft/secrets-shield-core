import { V, PW } from "./lib.ts"
for (const n of [100000, 500000, 700000, 1000000, 1200000, 3000000]) { const m = Array.from({ length: n }, () => "x"); let r = "ok"; try { const g: string[] = []; g.push(...m); if (g.length !== n) r = "short" } catch (e) { r = String(e).slice(0, 60) } console.log("push", n, r) }
const a = "Qz7Lm2KdX4", b = "k9", o = { log: "API_" + "KEY=" + a, x: (a + b).repeat(700000), [PW]: a + b }
for (const ver of ["NEW", "BEFORE", "PREV"]) { const x = V[ver].core.redactDeep(o).value.x as string; console.log(ver, "rest k9 shown", x.split(b).length - 1) }
