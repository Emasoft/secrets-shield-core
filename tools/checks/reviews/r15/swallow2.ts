// which tools and forms lose the text between a copy and the command; which text is lost
import { FN, VS, j, PW, TK, docs, mask, type V } from './lib.ts'
const E = '\x1b', z = j('7m4Xv9!Tz2', 'Lp7Rc8Wd3'), y = j('Qz7:Lm2', 'KdXc9'), F = 'redact'
const tools = ['curl -u ', 'curl -u me:', 'curl --user ', 'curl --user me:', 'sshpass -p ', 'mysql -p', 'docker login -p ', 'openssl enc -k ', 'docker login --' + PW.toLowerCase() + '=']
const forms: Record<string, (v: string) => string> = { 'N="V" h C': v => `N="${v}" h${E}[0m`, 'N=V h C': v => `N=${v} h${E}[0m`, '"N=V" h C': v => `"N=${v}" h${E}[0m`, "'N=\"V\"' h C": v => `'N="${v}"' h${E}[0m`, 'N="C V" h': v => `N="${E}[0m${v}" h`, "N=\"V'\" h C": v => `N="${v}'" h${E}[0m`, 'N="V" h (no code)': v => `N="${v}" h` }
const row = (n: string, t: string, fm: string, v: string, wrap: (c: string) => string) => { const text = wrap(t + forms[fm]!(v).replace('N', () => n)); return VS.map(x => { const o = FN[F]!(x, text)!; return `${x} ${o.includes('MIDDLE') ? 'kept' : 'LOST'}` }).join(' ') + ` | ${n.replace(/.$/, '_')} ${t.replace('sshpass', 'ssh_pass')} ${fm}` }
const res = new Map<string, number>()
for (const [vn, v] of [['strong', z], ['with colon', y]] as const) for (const t of tools) for (const fm of Object.keys(forms)) for (const n of ['API_KEY', 'DB_' + PW, 'token']) for (const [wn, w] of [['copy first', (c: string) => `use ${v} MIDDLE\n${c}\nlast line`], ['copy behind', (c: string) => `${c} MIDDLE\nuse ${v}\nlast line`]] as const) { const r = row(n, t, fm, v, w); if (r.includes('LOST')) console.log(vn, '|', wn, '|', r) }
const dump = (t: string) => { console.log('\nin   ' + [...mask(t, [z, y])].join(' ')); for (const x of VS) console.log(x.padEnd(5) + [...mask(FN[F]!(x, t)!, [z, y])].join(' ')) }
dump(`use ${z} MIDDLE\ncurl -u API_KEY="${z}" h${E}[0m\nlast line`)
dump(`use ${y} MIDDLE\ncurl -u API_KEY="${E}[0m${y}" h\nlast line`)
dump(`use ${y} MIDDLE\ncurl -u API_KEY="${y}'" h${E}[0m\nlast line`)
