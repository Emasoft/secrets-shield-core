import { ROOTS } from "../recheck/versions.ts"
const N = await import(`${ROOTS.NEW}/core/patterns.ts`)
const O = await import(`${ROOTS.V050}/core/patterns.ts`)
const V = ["Zq7Lm4", "Rt9Wx2kV"].join(""), sp = (n: number, c = " ") => c.repeat(n)
const ms = (f: () => unknown) => { const c = process.cpuUsage(); f(); const d = process.cpuUsage(c); return Math.round((d.user + d.system) / 1000) }
for (const c of [" ", "a"]) for (const n of [2000, 4000, 8000]) { const form = sp(n, c) + V, t = `y='${sp(4 * n, c)}'`; console.log("bare engine calls", JSON.stringify(c), n, "includes", ms(() => t.includes(form)), "split", ms(() => t.split(form))) }
const K: Record<string, (n: number) => string> = {
  "control letter a, y='<n a>'": n => `x password='${sp(n, "a")}${V}' y='${sp(n, "a")}'`,
  "blanks, double quotes": n => `x password="${sp(n)}${V}" y="${sp(n)}"`,
  "blanks behind V": n => `x password='${V}${sp(n)}' y='${sp(n)}'`,
  "blanks, tail 4n": n => `x password='${sp(n)}${V}' y='${sp(4 * n)}'`,
}
for (const [k, mk] of Object.entries(K)) { const r: string[] = []; for (const n of [2000, 4000, 8000]) { const t = mk(n); r.push(`${n}:${ms(() => N.redact(t))}/${ms(() => O.redact(t))}`) } console.log(k, "| new/old CPU ms", r.join("  ")) }
