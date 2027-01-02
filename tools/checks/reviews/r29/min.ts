import { ROOTS } from "../recheck/versions.ts"
const N = await import(`${ROOTS.NEW}/core/patterns.ts`)
const O = await import(`${ROOTS.V050}/core/patterns.ts`)
const { redactAnsi: nA } = await import(`${ROOTS.NEW}/core/ansi.ts`)
const { redactAnsi: oA } = await import(`${ROOTS.V050}/core/ansi.ts`)
const j = (...p: string[]) => p.join("")
const S: Record<string, string> = { "<A>": j("Kd7Rm4Tz9", "Wx2kVb8Hd5q"), "<B>": j("Pn3Gh6Jc8", "Lf4sYw9Tb2m"), "<C>": j("Zq7L", "m4Rt9") }
const E = "\x1b[0m"
// tokens; greedy removal keeps the leak
const start = ["x api_key=", '"', " ", " ", "<A>", "/", "password=", "<A>", " ", " ", '"', " ", "session=", '"', E, " ", "<A>", ",", "-u bob:", "'", "\\t", "<A>", " ", '"', "-", "<A>", "x api_key=", "`", E, " ", "<B>", "-", "Password=", "`", "<C>", "`", "="]
const real = (t: string[]) => t.map(x => S[x] ?? x).join("")
const shown = (o: string) => Object.keys(S).filter(k => o.includes(S[k]!))
const leaks = (t: string[]) => { const x = real(t), a = shown(nA(x).text), b = shown(oA(x).text); return a.some(k => !b.includes(k)) }
const shape = (o: string) => { for (const k in S) o = o.split(S[k]!).join(k); return JSON.stringify(o) }
let cur = start; console.log("start leaks", leaks(cur))
for (let ch = true; ch; ) { ch = false; for (let i = 0; i < cur.length; i++) { const t = [...cur.slice(0, i), ...cur.slice(i + 1)]; if (leaks(t)) { cur = t; ch = true; i-- } } }
const show = (t: string) => console.log(shape(t), "\n   ansi OLD", shape(oA(t).text), "\n   ansi NEW", shape(nA(t).text), "\n   text OLD", shape(O.redactText(t).text), "\n   text NEW", shape(N.redactText(t).text))
show(real(cur))
console.log("--- variants"); const [A, B, C] = Object.values(S) as [string, string, string]
for (const t of [`token=\`${E} ${B}-Password=\`${C}\``, `token=\`${E}${B}-Password=\`${C}\``, `token=' ${E}${B} password='${C}'`, `token="${E} ${B};password="${C}"`, `token="${B} ${E}password="${C}"`, `token=' ${B}-password='${C}'`, `echo "password: ${E} " + x; token="${C}"`]) show(t)
console.log("--- unstable controls (no blank), old copy only")
for (const t of [`token: \`${C}\`${A}`, `Password="${C}"${A}`, `password='${C}'-${A}`]) { const a = O.redact(t).text; console.log(shape(t), shape(a), "2nd", shape(O.redact(a).text)) }
console.log("--- ansi over JSON with a code, old copy, no blank / new, blank")
for (const t of [JSON.stringify({ cmd: `token: '${C}${E}'` }), JSON.stringify({ cmd: `token: '${C}'${E}` }), JSON.stringify({ cmd: `token: '${E}${C}'` }), JSON.stringify({ cmd: `token: '${C}${E} '` })]) show(t)
