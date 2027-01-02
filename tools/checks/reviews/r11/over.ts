import { S, FN, VS, show, isDoc, mask, judge } from './lib2.ts'
const j = (...p: string[]) => p.join(''); S.FLO = j('-0.77152', '03012345', '678'); S.INT = j('917', '36482')
const st = (f: string, t: string) => VS.map(v => { const o = FN[f]!(v, t); return o.err ? 'THROW' : isDoc(o.s) ? 'json' : 'BROKEN' }).join(' ')
console.log('order', VS.join(' '), '(BEFORE = c96a36d0)')
for (const t of [`["sshpass -p DB_PASSWORD=",${S.INT},"y"]`, `["mysql -pDB_PASSWORD=",${S.INT},"y"]`, `["curl -u me:TOKEN=",${S.INT},"y"]`, `["docker login -p password=",${S.INT},"y"]`, `{"sshpass -p DB_PASSWORD=":${S.INT},"y":1}`, `{"command":"sshpass -p DB_PASSWORD=","n":1,"pid":${S.INT},"cwd":"y"}`, `{"command":"echo DB_PASSWORD=${S.FLO}","lat":${S.FLO}}`, `{"command":"sshpass -p DB_PASSWORD=${S.FLO}","lat":${S.FLO}}`, `{"command":"sshpass -p ${S.FLO}","lat":${S.FLO}}`]) { console.log('\n' + mask(t)); for (const f of ['redact', 'redactText', 'redactJsonLine']) console.log('  ', f, st(f, t)) }
show('redactText', `["sshpass -p DB_PASSWORD=",${S.INT},"y"]`)
console.log('\nordinary words as values: is the copy hidden?')
for (const v of ['release-2026.12.26', '2026-12-26T06:58', 'node-v22.4.1-linux', 'main-branch-2', 'eu-west-1.prod', 'us-east-1a-prod', 'user@host-12', 'v1.2.3-beta.10', 'feature/ABC-123x', 'sha256:abc123def', 'my-image:2.10.3-alpine', 'deadbeef42', 'Content-Type:text/x2', 'a1,b2,c3,d4', '1234567890123456.5', 'key1&user=bob7'])
  console.log(v.padEnd(24), 'copy left:', ['sshpass -p DB_PASSWORD=V h', 'echo DB_PASSWORD=V h', 'curl "https://h/?token=V" h', 'mysql -pTOKEN=V h'].map(c => VS.map(x => (FN.redactText!(x, c.replace('V', v) + `\nabout ${v} here`).s.includes(`about ${v} here`) ? 'y' : 'HID')).join('/')).join('   '))
