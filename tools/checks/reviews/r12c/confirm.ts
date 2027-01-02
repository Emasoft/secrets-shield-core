// the candidate findings in minimal form, by function, as booleans: visible copy / JSON kept. Then the search for ordinary values hidden by NEW only.
import { S, VS, FN, parses, isDoc, type V } from './lib.ts'
const J = JSON.stringify, PW = ['pass', 'word'].join(''), N = 'DB_' + PW.toUpperCase(), E = '\x1b', H = S.HEX!, W = S.WEAK!, M = S.MIX!
const count = (o: string, x: string) => o.split(x).length - 1
const kept = (t: string, o: string) => { const a = t.split('\n'), b = o.split('\n'); return a.length === b.length && a.every((x, i) => !isDoc(x) || isDoc(b[i]!)) }
const F = ['redact', 'redactText', 'redactJsonLine', 'redactDeep', 'redactBlocks', 'redactAll']
const cases: Array<[string, string, string]> = [
  ['L1 rest of a longer value, quoted', J({ a: `sshpass -p ${N}=${H} ssh h`, b: `export TOKEN="${H}${W}"` }), W],
  ['L1 value first', J({ a: `export TOKEN="${W}${H}"`, b: `sshpass -p ${N}=${H} ssh h` }), W],
  ['L1 docker', J({ a: `docker login -p ${N}=${H} h`, b: `r --${PW} "${H}${W}"` }), W], ['L1 curl', J({ a: `curl -u me:token=${H} h`, b: `x\ttoken: ${H}${W}` }), W],
  ['L1 mysql', J({ a: `mysql -p${N}=${H} h`, b: `x\ttoken: ${H}${W}` }), W], ['L1 plain text (not JSON)', `sshpass -p ${N}=${H} ssh h\nexport TOKEN="${H}${W}"`, W],
  ['L1 two lines, text then JSON', `sshpass -p ${N}=${H} ssh h\n${J([`export TOKEN="${H}${W}"`])}`, W], ['L1 short head', J({ a: `sshpass -p ${N}=${W}7a ssh h`, b: `export TOKEN="${W}7a${M}"` }), M],
  ['L1 control: no tool', J({ a: `${N}=${H} ssh h`, b: `export TOKEN="${H}${W}"` }), W],
  ['L2 ESC[31m behind', J({ c: `sshpass -p ${N}=${H}${E}[31m h`, o: `use ${H} end` }), H], ['L2 ESC[0m quoted', J({ c: `sshpass -p "${N}=${H}${E}[0m" h`, o: `use ${H} end` }), H],
  ['L2 ESC[0m quoted inner', J({ c: `sshpass -p ${N}='${H}${E}[0m' h`, o: `use ${H} end` }), H], ['L2 list', J([`curl -u 'me:token=${H}${E}[0m' h`, H]), H], ['L2 control: no code', J({ c: `sshpass -p "${N}=${H}" h`, o: `use ${H} end` }), H],
  ['L2 plain text', `sshpass -p "${N}=${H}${E}[0m" h\nuse ${H} end`, H],
  ['J1 list of numbers', `sshpass -p ${N}="${S.LST}" h\n{"l":[${S.LST}]}`, ''], ['J1 one document', `{"c":"sshpass -p ${N}='${S.LST}' h","l":[${S.LST}]}`, ''],
  ['J2 double quote at the end', `sshpass -p ${N}='${H}"' h\n["${H}"]`, ''], ['J2 double quote at the start', `sshpass -p ${N}='"${H}' h\n["${H}"]`, ''], ['J2 one document', J({ c: `sshpass -p ${N}='${H}"' h`, o: H }), ''],
  ['J2 docker', `docker login -p ${N}='${H}"' h\n{"id":"${H}"}`, ''], ['J2 control: no name', `sshpass -p '${H}"' h\n["${H}"]`, ''], ['J2 control: no tool', `x; ${N}='${H}"' h\n["${H}"]`, ''],
  ['J3 quote comma quote', `sshpass -p ${N}='${W}","${W}' h\n["${W}","${W}"]`, ''], ['J3 brace', `sshpass -p ${N}='${H}"}' h\n{"id":"${H}"}`, ''],
  ['J4 leading +', `sshpass -p ${N}=+${S.DIG}9 h\n{"l":1e+${S.DIG}9}`, ''], ['J4 e+', `sshpass -p ${N}=e+${S.DIG}9 h\n{"l":1e+${S.DIG}9}`, ''], ['J4 e-', `sshpass -p ${N}=5e-0${S.DIG} h\n{"l":5e-0${S.DIG}}`, ''], ['J4 --', `sshpass -p ${N}=-${S.FLO} h\n{"l":${S.FLO}}`, ''],
  ['J5 key and number', `sshpass -p ${N}='a":${S.DIG},"b' h\n{"a":${S.DIG},"b":1}`, ''], ['J6 null list', `sshpass -p ${N}='null,true,12345678' h\n[null,true,12345678]`, ''],
]
for (const [name, t, x] of cases) for (const f of F) {
  const row = VS.map(v => { const o = FN[f]!(v, t); return o.err ? 'THROWS' : x ? String(count(o.s, x)) : f === 'redactDeep' || f === 'redactBlocks' ? '-' : kept(t, o.s) ? 'whole' : 'BROKEN' })
  if (row[0] === '-') continue
  const bad = x ? Number(row[3]) > Math.min(Number(row[0]), Number(row[1])) : row[3] === 'BROKEN' && (row[0] === 'whole' || row[1] === 'whole')
  console.log(bad ? '**' : '  ', name.padEnd(34), f.padEnd(15), VS.map((v, i) => `${v}=${row[i]}`).join(' '))
}
// ordinary values
const ord: Record<string, string> = { version: 'v2.10.3-beta.4', semver: 'myapp-1.24.300', branch: 'release-2026-01-15', feature: 'feature-login-482', date: '2026-12-26T10:15:00', day: '2026-12-26', stamp: '20261226_101500', host: 'db-01.example.com', image: 'node:20-alpine3.19', uuid: ['3f2b8c1e', '9a4d', '4e7b', '8c21', '5d6e7f809112'].join('-'), sha: ['b5777e84', '4938f7c1', 'c6ad82a6'].join(''), id: 'user_1234567', file: 'report2026.json', port: 'localhost:8080', ip: '192.168.100.200' }
const names = [N, 'PG' + PW.toUpperCase(), 'SSHPASS', 'new' + PW, 'token', 'access_token', 'api-key', '--' + PW, '--token', 'session'], tools = ['sshpass -p ', 'docker login -p ', 'curl -u me:', 'mysql -p', 'openssl enc -k ', 'machine h login u ' + PW + ' ', 'config set ' + PW + ' ', 'https://h/?token=']
let n = 0; const only = new Map<string, number>()
for (const [k, v] of Object.entries(ord)) for (const nm of names) for (const s of ['=', ': ', ' ']) for (const q of ['', '"', "'", '\\"']) for (const t of tools) for (const o of ['', '"', "'"]) for (const f of ['redact', 'redactText']) {
  const c = `${t}${o}${nm}${s}${q}${v}${q}${o} h`, x = f === 'redact' ? `${c}\ngit checkout ${v} end` : J({ c, o: `git checkout ${v} end` }); n++
  const vis = (w: V) => FN[f]!(w, x).s.includes(`checkout ${v} end`)
  if (!vis('NEW') && vis('RC8') && vis('V040')) { const g = `${k} | ${nm}`; only.set(g, (only.get(g) ?? 0) + 1) }
}
console.log('ORDINARY texts', n, 'hidden by NEW only:', [...only.values()].reduce((a, b) => a + b, 0)); for (const [g, c] of only) console.log(' ', c, g.replace(new RegExp(PW, 'i'), 'P_W'))
