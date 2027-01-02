// finer steps, median of 3, same process
import { ROOTS, seed, cpu } from "./lib1.ts"; import { S } from "./cost.ts"
const [v, s] = process.argv.slice(2) as string[]; const m = await import(ROOTS[v!]! + "/core/patterns.ts"); seed(5); const out: string[] = []
for (const n of [10000, 20000, 40000, 60000, 80000, 120000, 160000]) { const x = S[s!]!(n), r = [0, 0, 0].map(() => cpu(() => m.redactText(x))).sort((a, b) => a - b); out.push(`${n}:${r[1]}`) }
console.log(s, v, out.join(" "))
