import { ROOTS } from "../recheck/versions.ts"
const N = await import(`${ROOTS.NEW}/core/patterns.ts`)
const O = await import(`${ROOTS.V050}/core/patterns.ts`)
const V = ["Zq7Lm4", "Rt9Wx2kV"].join(""), sp = (n: number, c = " ") => c.repeat(n)
const ms = (f: () => unknown) => { const c = process.cpuUsage(); f(); const d = process.cpuUsage(c); return Math.round((d.user + d.system) / 1000) }
const K: Record<string, (n: number) => string> = {
  "blanks, y='<n blanks>'": n => `x password='${sp(n)}${V}' y='${sp(n)}'`,
  "blanks, bare tail n blanks": n => `x password='${sp(n)}${V}' ${sp(n)}`,
  "blanks, newline tail n blanks end": n => `x password='${sp(n)}${V}'\n${sp(n)}end`,
  "blanks, tail 4n blanks": n => `x password='${sp(n)}${V}' y='${sp(4 * n)}'`,
  "blanks behind V, tail": n => `x password='${V}${sp(n)}' y='${sp(n)}'`,
  "control letter a, y='<n a>'": n => `x password='${sp(n, "a")}${V}' y='${sp(n, "a")}'`,
  "control letter a, y='<4n a>'": n => `x password='${sp(n, "a")}${V}' y='${sp(4 * n, "a")}'`,
}
for (const [k, mk] of Object.entries(K)) { const r: string[] = []; for (const n of [4000, 8000, 16000, 32000]) { const t = mk(n); const a = ms(() => N.redact(t)), b = ms(() => O.redact(t)); r.push(`${n}:${a}/${b}`); if (a > 8000) break } console.log(k, "| new/old CPU ms", r.join("  ")) }
for (const c of [" ", "a"]) for (const n of [8000, 16000, 32000]) { const form = sp(n, c) + V, t = `y='${sp(4 * n, c)}'`; console.log("bare includes()", JSON.stringify(c), n, ms(() => t.includes(form)), "split", ms(() => t.split(form))) }
