// the minimal inputs of the report on NEW (env NEWROOT) and the references. Each cell: copies visible / whole documents / text between kept
import { FN, VS, j, PW, TK, docs } from './lib.ts'
const v = j('7m4Xv9!Tz2', 'Lp7Rc8Wd3'), r = j('Hn5bV3', 'kT8yF6'), w = j('7k2w9', 'Qz4b'), c = j('Qz7:Lm2', 'KdXc9'), N = `DB_${PW}`, E = '\x1b', J = JSON.stringify
const T: Array<[string, string, string, string]> = [
  ['F1 colon+code', 'redact', `use ${c} MIDDLE\ncurl -u ${N}="${E}[0m${c}" h\nlast`, c], ['F1 plain, code elsewhere', 'redact', `use ${v} MIDDLE\ncurl -u ${N}=${v} h${E}[0m\nlast`, v],
  ['F2 json value', 'redactText', J({ a: `sshpass -p ${N}='${J({ id: v })}' h`, b: J({ id: v, n: 1 }) }), v], ['F2 json value lines', 'redact', `sshpass -p ${N}='${J({ id: v })}' h\n${J({ id: v, x: 1 })}`, v],
  ['F3 weak, inner doc', 'redact', J({ a: `sshpass -p ${N}='${w}"' h`, b: J({ id: w, n: 1 }) }), w], ['F3 weak, inner in inner', 'redactText', J({ a: `sshpass -p ${N}='"${w}"' h`, b: J({ q: J({ id: w, n: 1 }) }) }), w], ['F3 weak, written quote', 'redact', `sshpass -p ${N}='${w}\\"' h\n${J([J({ id: w, n: 1 })])}`, w],
  ['F4 longer secret', 'redactText', J({ a: `sshpass -p ${N}=\\'${v}\\' h`, b: `x; ${TK}="${v}${r}"` }), r], ['F5 quote and code', 'redact', `use ${v} end\n${J({ id: v })}\nsshpass -p ${N}: '"${v}${E}[31m"' h`, v],
  ['R1 repaired weak', 'redactText', J({ a: `sshpass -p ${N}='${w}"' h`, b: `see ${w}" end` }), w],
]
for (const [k, f, t, z] of T) console.log(k.padEnd(26), f.padEnd(11), VS.map(x => { const o = FN[f]!(x, t)!; return `${x} vis ${o.split(z).length - 1} docs ${docs(o)}/${docs(t)}${t.includes('MIDDLE') ? (o.includes('MIDDLE') ? ' kept' : ' LOST') : ''}` }).join(' | '))
