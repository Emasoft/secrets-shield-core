import { ROOTS } from "../recheck/versions.ts"
const N = await import(`${ROOTS.NEW}/core/patterns.ts`)
const O = await import(`${ROOTS.V050}/core/patterns.ts`)
const V = ["Zq7Lm4", "Rt9Wx2kV"].join(""), sp = (n: number, c = " ") => c.repeat(n)
const ms = (f: any, x: string) => { const c = process.cpuUsage(); f(x); const d = process.cpuUsage(c); return Math.round((d.user + d.system) / 1000) }
const K: Record<string, (n: number) => string> = {
  "two runs: password='<n blanks>V' y='<n blanks>'": n => `x password='${sp(n)}${V}' y='${sp(n)}'`,
  "one hidden run, line of n blanks after": n => `password="${sp(n)}${V}"\n${sp(n)}end`,
  "one hidden run only": n => `password="${sp(n)}${V}"`,
  "control: run of letter a instead of blanks (no blank)": n => `password="${sp(n, "a")}${V}"\n${sp(n, "a")}end`,
  "8 hidden runs of n/8": n => Array.from({ length: 8 }, (_, i) => `password="${sp(n / 8)}${V}${i}"`).join("\n"),
  "tabs written, JSON": n => JSON.stringify({ password: sp(n) + V, b: sp(n) }),
  "json distinct 2 passwords": n => JSON.stringify({ password: sp(n) + V, api_key: sp(n) + V + "q" }),
  "n/32 distinct short": n => Array.from({ length: n / 32 }, (_, i) => `password=" Zk${i}Qw${i * 7}xY"`).join("\n"),
  "marks and blanks": n => `password="${sp(n / 24, " [JANITOR-REDACTED:x-y]")}"`,
}
const only = process.argv[2]
for (const [k, mk] of Object.entries(K)) {
  if (only && !k.includes(only)) continue
  for (const [e, nf, of] of [["redact", N.redact, O.redact], ["redactText", N.redactText, O.redactText]] as const) {
    const r: string[] = []
    for (const n of [2000, 4000, 8000, 16000]) { const t = mk(n), a = ms(nf, t), b = ms(of, t); r.push(`${n}:${a}/${b}`); if (a > 6000) break }
    console.log(k, "|", e, "| CPU ms new/old", r.join("  "))
  }
}
