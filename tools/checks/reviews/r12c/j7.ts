// smallest forms of J7: a tool password in written single quotes, and its copy in a document carried by a string
import { S, VS, FN, L, deepDocs } from './lib.ts'
FN.redactAll = (v, t) => { try { return { s: L[v].redactAll(t, []).text as string, err: false } } catch { return { s: '', err: true } } }
const J = JSON.stringify, N = 'DB_' + ['PASS', 'WORD'].join('')
let n = 0; const bad = new Map<string, number>()
for (const k of ['HEX', 'MIX', 'PUN', 'DASH', 'LET', 'GH']) for (const t of ['sshpass -p ', 'docker login -p ', 'curl -u me:', 'mysql -p']) for (const o of ['', '"', '`', "'"]) for (const nm of [N + '=', 'token=', 'token: ']) for (const q of ["\\'", '\\"', '\\`']) for (const [bn, b] of [['document', J({ q: `say "${S[k]}"` })], ['list', J([`"${S[k]}" `, 1])]] as const) {
  if (o === q.slice(1)) continue
  const x = J({ a: `${t}${o}${nm}${q}${S[k]}${q}${o} h`, b }), want = deepDocs(x); n++
  for (const f of ['redact', 'redactText', 'redactJsonLine', 'redactDeep', 'redactAll']) {
    const r = VS.map(v => { const y = FN[f]!(v, x); return y.err ? 'THROWS' : deepDocs(y.s) >= want ? 'whole' : 'BROKEN' })
    if (r[3] === 'BROKEN' && (r[0] === 'whole' || r[1] === 'whole')) { const g = `${f} tool[${t.trim().split(' ')[0]}] outer[${o}] name[${nm.replace(N, 'NAME')}] quote[${q}] ${VS.map((v, i) => `${v}=${r[i]}`).join(' ')}`; bad.set(g, (bad.get(g) ?? 0) + 1) }
  }
}
console.log('texts', n); for (const [g, c] of bad) console.log(c, g)
