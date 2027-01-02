// CPU of a line that opens a bracket and holds a run of blanks; and very long blocks
import { V, w, rng, rand, FNS } from "./lib.ts"
const g = rng(4), kv = () => w("API_", "KEY") + "=" + rand(g, 12) + "7"
const m = (k: string, fn: string, t: string) => { for (const n of ["NEW", "PREV", "V040"]) { const s = process.cpuUsage(); let r = ""; try { const x = FNS[fn]!(V[n], t); r = "ok len " + x.text.length } catch (e) { r = "THROWS " + (e as Error).name + " " + (e as Error).message } const e = process.cpuUsage(s); console.log(k, fn, n, "len=" + t.length, ((e.user + e.system) / 1000).toFixed(0) + " ms", r) } }
if (process.argv[2] === "blanks") for (const b of [10000, 20000, 40000]) for (const fn of ["redact", "redactText", "blocks"]) { m("blanks=" + b, fn, "x\n{\"a\":\"" + kv() + "\"," + " ".repeat(b) + "\"b\":1}\ny"); if (b === 20000) m("no document, blanks=" + b, fn, "{ " + kv() + " " + " ".repeat(b) + "x") }
else for (const n of [100000, 400000, 1000000]) m("block lines=" + n, "redact", "x\n[\n\"" + kv() + "\",\n" + "1,\n".repeat(n) + "1\n]")
