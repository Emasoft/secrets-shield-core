// a copy in front of a tool password with a terminal code: is the text between the two still there?
import { FN, VS, j, PW, docs, mask, type V } from './lib.ts'
const E = '\x1b', vals: Record<string, string> = { time: 'T10:07:00Z', date: '2026-12-24T10:07:00Z', strong: j('7m4Xv9!Tz2', 'Lp7Rc8Wd3'), colon: j('Qz7:Lm2', 'KdXc9'), hex: j('7c1e9a4f', '2b8d6035'), colonEnd: j('Qz7Lm2', 'KdXc:9'), plus: j('Qz7+Lm2', 'KdXc9'), nine1: j('Qz7+Lm2', 'KdX') }
const cmds: Record<string, (z: string) => string> = { 'n="C z"': z => `N="${E}(B${z}"`, 'n="C[0m z"': z => `N="${E}[0m${z}"`, "n='C z'": z => `N='${E}[31m${z}'`, 'n="z C"': z => `N="${z}${E}[0m"`, 'C n="z"': z => `${E}[0mN="${z}"`, 'n=C z': z => `N=${E}[0m${z}`, '"n=C z"': z => `"N=${E}[0m${z}"`, 'n="z" C behind': z => `N="${z}" h${E}[0m`, 'n="z\'" C behind': z => `N="${z}'" h${E}[0m`, 'n="written z"': z => `N="\\e[0m${z}"` }
const names = ['API_KEY', 'DB_' + PW, 'APIKEY'], tools = ['curl -u ', 'sshpass -p ', 'mysql -p'], mid = 'MIDDLE'
let runs = 0; const seen = new Map<string, number>()
for (const [vn, z] of Object.entries(vals)) for (const [cn, c] of Object.entries(cmds)) for (const n of names) for (const t of tools) for (const [wn, w] of Object.entries({ json: (a: string) => `{"id":"${z}"}\n${mid}\n${a}`, plain: (a: string) => `use ${z} ${mid} ${a}`, after: (a: string) => `${a} \n${mid} {"id":"${z}"}\n` })) for (const f of ['redact', 'redactText', 'redactAll']) {
  const text = w(t + c(z).replace('N', () => n)); runs++
  const m = Object.fromEntries(VS.map(v => [v, FN[f]!(v, text)!.includes(mid)])) as Record<V, boolean>, d = Object.fromEntries(VS.map(v => [v, docs(FN[f]!(v, text)!)])) as Record<V, number>
  if (!m.NEW || d.NEW < Math.max(d.RC9, d.V040)) { const k = `text between kept NEW ${m.NEW} RC9 ${m.RC9} RC8 ${m.RC8} V040 ${m.V040} docs ${d.NEW} ${d.RC9} ${d.RC8} ${d.V040} | ${vn} | ${cn} | ${wn} | ${f}`; seen.set(k, (seen.get(k) ?? 0) + 1) }
}
console.log('runs', runs); for (const [k, c] of [...seen].sort()) console.log(k, 'x' + c)
const t = `{"id":"${vals.time}"}\n${mid}\nsshpass -p DB_${PW}="${E}[0m${vals.time}"`
console.log([...mask(t, [])].join(' ')); for (const v of VS) console.log(v, [...mask(FN.redact!(v, t)!, [])].join(' '))
