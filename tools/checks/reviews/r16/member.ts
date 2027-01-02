// The value of a secret member that holds a shorter value found elsewhere: how much of the rest shows, in the member and in a copy
import { V, PW } from "./lib.ts"
const a = "Qz7Lm2KdX4", AK = "API_" + "KEY="
const rests = ["k", "k9", "k9Z", "k9Zr", "k9ZrT", "k9ZrTb", "k9ZrTbX", "k9ZrTbXw", "abcde", "abcdefgh", "-k9ZrTbXw", "/k9ZrTbXw", "=k9ZrTbXw", ";k9ZrTbXw", ",k9ZrTbXw", " k9ZrTbXw", ")k9ZrTbXw", "$k9ZrTbXw", "&k9ZrTbXw", "'k9ZrTbXw", "\"k9ZrTbXw", "\nk9ZrTbXw", ":k9ZrTbXw", "@k9ZrTbXw", "#k9ZrTbXw", "|k9ZrTbXw", "<k9ZrTbXw", "}k9ZrTbXw", "48213377", "-k9-Zr"]
let out: string[] = []
for (const side of ["behind", "before"]) for (const b of rests) { const s = side === "behind" ? a + b : b + a, o = { log: AK + a, x: "x " + s + " y", [PW]: s }; const r = ["NEW", "BEFORE", "PREV", "V040"].map(ver => { const v = V[ver].core.redactDeep(o).value; return (v[PW].includes(b) ? "M" : "-") + (v.x.includes(b) ? "C" : "-") }); if (r[0] !== "--" || r[2] !== "--") out.push(side + " " + JSON.stringify(b) + " " + r.join(" ")) }
console.log("M: rest shows in the member, C: in the copy; NEW BEFORE PREV V040\n" + out.join("\n"))
// without any other member: does the member alone hide?
console.log("alone", ["NEW", "PREV", "V040"].map(ver => V[ver].core.redactDeep({ [PW]: a + "k9" }).value[PW].includes("k9")))
