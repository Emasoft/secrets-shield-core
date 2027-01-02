// second round of confirmations. Numbers: copies visible, or JSON (outer and inner) kept.
import { S, VS, FN, L, P, isDoc, deepDocs, type V } from './lib.ts'
FN.redactAll = (v, t) => { try { return { s: L[v].redactAll(t, []).text as string, err: false } } catch { return { s: '', err: true } } }
const J = JSON.stringify, PW = ['pass', 'word'].join(''), N = 'DB_' + PW.toUpperCase(), E = '\x1b', H = S.HEX!, D = S.DASH!, PU = S.PUN!, W = S.WEAK!, LS = S.LST!
const F = ['redact', 'redactText', 'redactJsonLine', 'redactAll']
const row = (name: string, f: string, r: string[]) => console.log(r[3] !== r[1] || r[3] !== r[0] ? '~' : ' ', name.padEnd(40), f.padEnd(15), VS.map((v, i) => `${v}=${r[i]}`).join(' '))
console.log('--- redactAll on L1, L2, J1, J2')
for (const [n, t, x] of [['L1', J({ a: `sshpass -p ${N}=${H} ssh h`, b: `run; TOKEN="${H}${W}"` }), W], ['L2', J({ c: `sshpass -p "${N}=${H}${E}[0m" h`, o: `use ${H} end` }), H]] as const) row(n, 'redactAll', VS.map(v => String(FN.redactAll!(v, t).s.split(x).length - 1)))
for (const [n, t] of [['J1', `sshpass -p ${N}="${LS}" h\n{"l":[${LS}]}`], ['J2', `sshpass -p ${N}='${H}"' h\n["${H}"]`]] as const) row(n, 'redactAll', VS.map(v => isDoc(FN.redactAll!(v, t).s.split('\n')[1]!) ? 'whole' : 'BROKEN'))
console.log('--- J7: value in written quotes, copy in a document inside a string')
for (const q of ["\\'", '\\"', "'", '\\\\\'']) for (const b of [`--token "${PU}"`, `say "${PU}"`, `{"id":"${PU}"}`]) for (const [w, t] of [['one line', J({ a: `sshpass -p \`x.secret=${q}${PU}${q}\` h`, b: J({ q: b }) })], ['two lines', `sshpass -p x.secret=${q}${PU}${q} h\n${J({ q: b })}`]] as const) for (const f of F) {
  const last = (s: string) => s.split('\n').at(-1)!, want = deepDocs(last(t))
  const r = VS.map(v => { const o = FN[f]!(v, t); return o.err ? 'THROWS' : deepDocs(last(o.s)) >= want ? 'whole' : 'BROKEN' }); if (r[3] === 'BROKEN' && (r[0] === 'whole' || r[1] === 'whole')) row(`J7 ${w} ${q} ${b.slice(0, 6)}`, f, r)
}
console.log('--- S1: second run (hidden more on the second run = CHANGES)')
for (const t of [`docker login -p token=${D} h\n${D}mysql -p0mvq7`, `sshpass -p ${N}=${H} h\n${H}mysql -p0mvq7 x`, `sshpass -p ${N}=${H} h\nx${H}curl -u a:zq9xw7`]) for (const f of F) row('S1', f, VS.map(v => { const o = FN[f]!(v, t).s; return FN[f]!(v, o).s === o ? 'stable' : 'CHANGES' }))
console.log('--- L3: the argument recorded with its name')
for (const t of [J({ a: `mysql -p${N}=${H} h`, b: `a\t${N}=${H}${W}` }), J({ a: `mysql -p${N}=${H} h`, b: `x\n${N}="${H}${W}" y` }), `mysql -p${N}=${H} h\n${J([`a\t${N}=${H}${W}`])}`]) for (const f of F) row('L3', f, VS.map(v => String(FN[f]!(v, t).s.split(W).length - 1)))
console.log('--- ordinary value: forms hidden by NEW only')
const v0 = 'release-2026-01-15', forms = new Map<string, number>()
for (const t of ['sshpass -p ', 'docker login -p ', 'curl -u me:', 'mysql -p', 'openssl enc -k ', 'config set ' + PW + ' ']) for (const nm of [N, 'token', '--' + PW]) for (const s of ['=', ': ', ' ']) for (const q of ['', '"', "'", '\\"']) for (const o of ['', '"', "'"]) for (const js of [false, true]) {
  const c = `${o}${nm}${s}${q}${v0}${q}${o} h`, mk = (h: string) => js ? J({ c: h + c, o: `git checkout ${v0} end` }) : `${h}${c}\ngit checkout ${v0} end`, vis = (w: V, x: string) => P[w].redactText(x).text.includes(`checkout ${v0} end`)
  const x = mk(t); if (!vis('NEW', x) && vis('RC8', x) && vis('V040', x)) { const k = `sep[${s}] inner[${q}] outer[${o}] json=${js} | same without the tool: RC8 ${vis('RC8', mk('x; ')) ? 'shows' : 'hides'} the copy, V040 ${vis('V040', mk('x; ')) ? 'shows' : 'hides'}`; forms.set(k, (forms.get(k) ?? 0) + 1) }
}
for (const [k, c] of forms) console.log(c, k)
