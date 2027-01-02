import { V, rng, run, shown, FNS } from "./lib.ts"
import { gen } from "./gen.ts"
const g = rng(1), cpu: Record<string, number> = {}, cases: any[] = []
const time = (k: string, f: () => void) => { const s = process.cpuUsage(); f(); const e = process.cpuUsage(s); const ms = (e.user + e.system) / 1000; cpu[k] = (cpu[k] ?? 0) + ms; return ms }
for (let i = 0; i < 40; i++) { let c: any; time("gen", () => { c = gen(g) }); for (const n of ["NEW", "PREV"]) for (const f of ["redact", "redactText", "all"]) { let r: any; const ms = time(n + f, () => { r = run(n, f, c.text) }); if (ms > 60) cases.push([n, f, c.text.length, Math.round(ms), i]); time("shown", () => { for (const s of c.secrets) shown(s, r.text) }) } }
console.log(cpu, cases.slice(0, 30))
