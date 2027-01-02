// a tool password NAME=<v> with a code or a sign beside <v>, and copies of <v>; enumerated. argv: seconds, part of 3
import { S, judge, show } from './lib.ts'
const J = JSON.stringify, PW = ['pass', 'word'].join(''), E = '\x1b'
const beside: Record<string, string> = { none: '', esc31: E + '[31m', esc0: E + '[0m', escB: E + '(B', escK: E + '[K', clear: E + '[2J', mode: E + '[?25h', u31: '\\u001b[31m', e0: '\\e[0m', x0: '\\x1b[0m', o0: '\\033[0m', uB: '\\u001b(B', link: E + ']8;;http://h/a' + E + '\\', cat: '^[[0m',
  semi: ';', amp: '&', comma: ',', at: '@h', colon: ':x', eq: '=', dollar: '$', bs: '\\', bsn: '\\n', pct: '%0A', hash: '#c', paren: ')', brace: '}', bracket: ']', nul: '\u200b', quote: "'", dq: '"', tick: '`', dot: '.', plus: '+', excl: '!' }
const tools = ['sshpass -p ', 'docker login -p ', 'curl -u me:', 'mysql -p', 'openssl enc -k ']
const names = ['DB_' + PW.toUpperCase() + '=', PW + ': ', 'token:', '--' + PW + '=']
const outer = ['', "'", '"']
const T: Array<[string, string]> = []
for (const k of ['HEX', 'PUN', 'GH', 'LET', 'PLUS']) for (const [b, c] of Object.entries(beside)) for (const where of ['after', 'before', 'both']) for (const t of tools) for (const n of names) for (const o of outer) for (const q of ['', '"', "'"]) {
  if (q !== '' && q === o) continue
  const v = S[k]!, a = `${t}${o}${n}${q}${where !== 'after' ? c : ''}${v}${where !== 'before' ? c : ''}${q}${o} h`
  const tag = `${b}/${where}/${k}`
  T.push([tag + '/text', `${a}\nuse ${v} end`], [tag + '/first', `use ${v} end; ${a}`], [tag + '/json', J({ c: a, o: `use ${v} end` })], [tag + '/lines', `${a}\n${J([`x\n${v}`])}`])
}
const until = Date.now() + Number(process.argv[2]) * 1000, part = Number(process.argv[3]), step = 211 * 3
let done = 0; const seen = new Map<string, number>(), len = T.length
// a stride through the list, so that a run cut by its deadline still meets every form
outer2: for (let o = part * 211; o < step; o += 1) { if (Math.floor(o / 211) !== part) break
  for (let i = o; i < len; i += step) { if (Date.now() > until) break outer2
    const [g, t] = T[i]!; done++
    const r = judge(t, ['redact', 'redactText', 'redactJsonLine', 'redactDeep']); if (!r.length) continue
    const [b, w, , form] = g.split('/'), k = [b, w, ...new Set(r.map(x => x.replace(/^[^:]*:/, '').replace(/:(?:HEX|PUN|GH|LET|PLUS):/, ':v:')))].join(' '), c = (seen.get(k) ?? 0) + 1; seen.set(k, c)
    if (c === 1) { console.log('\n#', g, form, r.join(' ')); show(r[0]!.split(':')[0]!, t) }
  } }
console.log('TALLY', done, 'of', len); for (const [k, c] of [...seen].sort((a, b) => b[1] - a[1])) console.log(c, k)
