import { run, V, w } from "./lib.ts"
const x = [3, 4].flatMap(i => JSON.parse(require("fs").readFileSync(import.meta.dir + `/a-tf${i}.json`, "utf8"))).filter((x: any) => x.q === "second")[0]
const sig = (v: string, t: string) => { const a = run(v, x.fn, t), b = run(v, x.fn, a.text), c = run(v, x.fn, b.text); return v + (a.err ? " threw" : ` 2nd ${b.text === a.text ? "same" : "changed"} 3rd ${c.text === b.text ? "same" : "changed"}`) }
console.log("found", ["NEW", "BEFORE", "PREV", "V040"].map(v => sig(v, x.text)).join(" | "))
const tok = w("gl", "pat-") + "Zk39dkQpwk2kaaB7xQz4", e = "\x1b[31m", s = "Qz7Lm2KdX4k9ZrTbXw5"
for (const d of [0, 1, 2]) for (const lead of [" curl -u\t", "curl -u ", "x "]) { let t = `${lead}${tok}${e}-secret=${s}`; let j = JSON.stringify([t]); for (let i = 0; i < d; i++) j = JSON.stringify([j]); console.log(d, JSON.stringify(lead), ["NEW", "BEFORE", "PREV", "V040"].map(v => sig(v, j)).join(" | ")) }
