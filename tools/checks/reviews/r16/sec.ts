import { run, mask } from "./lib.ts"
const K = [3, 4].flatMap(i => JSON.parse(require("fs").readFileSync(import.meta.dir + `/a-tf${i}.json`, "utf8"))).filter((x: any) => x.q === "second")
for (const x of K) { let t = x.text; const sh = (t: string) => mask(t, {}).replace(/[A-Za-z0-9]{7,}/g, m => m.slice(0, 2) + "~" + m.length); console.log(x.fn, sh(t).slice(0, 1500)); for (let i = 1; i < 5; i++) { const r = run("NEW", x.fn, t); console.log("  run", i, r.text === t ? "same" : "changed", JSON.stringify(r.hits)); if (i < 3) console.log("   ", sh(r.text).slice(0, 1500)); t = r.text } }
