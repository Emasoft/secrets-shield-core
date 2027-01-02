// random texts around the changed lines. argv: seconds, seed, mode (plain|json|nums|codes), against BASE too with 5th arg
import { appendFileSync } from 'node:fs'
import { S, judge, show, pick, rnd, setSeed, shrink, type V } from './lib.ts'
const [, , secs, seedArg, mode] = process.argv as string[]
setSeed(Number(seedArg) * 7919 + mode!.length)
const N = ['DB_' + ['PASS', 'WORD'].join(''), ['pass', 'word'].join(''), 'API_KEY', 'token', 'TOKEN', '--' + ['pass', 'word'].join(''), '--token', 'x.secret', 'user', 'SESSION']
const E = '\x1b', CODES = [E + '[31m', E + '[0m', E + '(B', '\\u001b[31m', '\\e[m', '\\x1b[0m', E + '[K', E + '[2J', '^[[0m', E + ']8;;http://h/a' + E + '\\']
const STR = ['MIX', 'HEX', 'WEAK', 'PLUS', 'SLUG', 'LET', 'PUN', 'IDN', 'GH', 'DASH'], NUM = ['DIG', 'FLO', 'EXP', 'LST', 'DOTD', 'NSP']
const secret = () => mode === 'nums' ? (rnd(4) ? pick(NUM) : pick(STR)) : rnd(8) ? pick(STR) : pick(NUM)
const TOOLS = ['sshpass -p', 'sshpass -p ', 'docker login -p ', 'docker login --password=', 'docker login -u me -p', 'curl -u me:', 'curl -sSu me:', 'curl --user me:', 'curl --proxy-user=me:', 'mysql -p', 'mysqldump --password=', 'mariadb -p', 'openssl enc -k ', 'openssl rsa -passin pass:', 'machine h login u password ', 'config set password ', 'https://h/?token=', 'npm config set //r/:_authToken ']
const gen = (): string[] => {
  const pool = [S[secret()]!, S[secret()]!, S[secret()]!], v = () => pick(pool), q = () => pick(['', '', '', '"', "'", '`', '\\"', "\\'"])
  const val = () => { const x = v(), y = rnd(5) === 0 ? pick(['', '-', '$', ':', ',', '&', '+', '=', '\\']) + v() : ''; return x + y }
  const code = () => (mode === 'codes' && rnd(3) === 0) || rnd(25) === 0 ? pick(CODES) : ''
  const asg = () => { const k = q(); return pick(N) + pick(['=', '=', ': ', ':', ' ']) + code() + k + code() + val() + code() + k }
  const cmd = () => { const o = q(); return pick(TOOLS) + o + code() + (rnd(4) ? asg() : val()) + pick(['', '', ',', ':x', ';', '@h', ' ' + asg(), '&' + asg(), ';' + asg()]) + o + pick([' h', ' ssh h', '', ' -v', ' \\\n h', ' && ']) }
  const copy = () => pick(['use ', '', 'x', 'a/', '"', "'", '\\n', '[', ':']) + val() + pick(['', '', ' end', '"', "'", ']', ',', '\\'])
  const part = () => pick([cmd, cmd, copy, copy, asg, () => pick(['ok', 'see: ', '#', 'log line'])])()
  const n = 2 + rnd(3), p: string[] = []
  for (let i = 0; i < n; i++) p.push(part(), pick([' ', '\n', '; ', '', '\t']))
  return p
}
const jnum = () => { const x = S[pick(NUM)]!; return rnd(3) ? x : S.DIG! }
const jdoc = (d = 0): string => {
  const str = () => { const s = gen().slice(0, 1 + rnd(4)).join(''); return JSON.stringify(d < 2 && rnd(6) === 0 ? jdoc(d + 1) : s) }
  const num = () => { const x = jnum(); try { JSON.parse('[' + x + ']'); return x } catch { return '0' + x } }
  // a list value brings its brackets, so that it is never two members
  const val = () => pick([str, str, () => '[' + num() + ']', () => { const n = num(); return n.includes(',') ? '[' + n + ']' : n }, () => '[' + str() + ',' + num() + ',' + str() + ']', () => '{"n":[' + num() + '],"q":' + str() + '}', () => '""'])()
  const key = () => pick(['command', 'output', 'cwd', 'password', 'DB_' + 'PASSWORD', 'x', 'token', 'lat', 'password=', 'sshpass -p '])
  const n = 1 + rnd(4)
  return rnd(3) ? '{' + Array.from({ length: n }, () => JSON.stringify(key()) + pick([':', ': ']) + val()).join(pick([',', ', '])) + '}' : '[' + Array.from({ length: n }, val).join(',') + ']'
}
const text = (): string[] => mode === 'plain' || mode === 'codes' && rnd(2) ? gen() : rnd(4) ? [jdoc()] : [...gen(), '\n', jdoc(), pick(['', '\n', ' tail']), ...(rnd(2) ? ['\n', jdoc()] : [])]
const until = Date.now() + Number(secs) * 1000, seen = new Map<string, number>(); let n = 0, chars = 0
const [part, of, max] = (process.argv[5] ?? '0/1/100000').split('/').map(Number) as [number, number, number]; let total = 0
// the same texts as fuzz3.ts with the same seed, each part judges its share of the first `max`
while (Date.now() < until && total < max) {
  const p = text(), t = p.join(''); if (total++ % of !== part) continue; n++; chars += t.length
  const F = ["redact", "redactText", "redactJsonLine", "redactDeep"], r = judge(t, F); if (!r.length) continue
  if (!r.some(x => /leak:(?!DIG|FLO|EXP|LST|DOTD|NSP).*V040|json:V040|^redact(Text|Deep):leak:LST:V040/.test(x))) continue
  const kinds = [...new Set(r.map(x => x.replace(/^[^:]*:/, '')))].sort(), k = kinds.join(' '), c = (seen.get(k) ?? 0) + 1
  seen.set(k, c)
  if (c > 2) continue
  const worst = r.find(x => /leak:(?!DIG|FLO|EXP|LST|DOTD|NSP).*V040|json:V040|^redact(Text|Deep):leak:LST:V040/.test(x))!, [f, ...rest] = worst.split(':'), tag = rest.join(':'), v = rest.at(-1) as V
  const bad = (x: string) => judge(x, [f!], [v]).some(y => y.endsWith(tag))
  let small = p.length > 1 ? shrink(p, bad) : p
  if (Date.now() < until + 5000) { const chunk = small.join("").split(/(?<=[^A-Za-z0-9])|(?=[^A-Za-z0-9])/); if (chunk.length < 260) small = shrink(chunk, bad) }
  console.log('\n#', worst); show(f!, small.join('')); appendFileSync(process.env.RAW ?? 'raw-finds.jsonl', JSON.stringify({ worst, small: small.join('') }) + '\n')
}
console.log('first', total, 'texts, part', part, '/', of); console.log('TALLY', mode, 'seed', seedArg, 'texts', n, 'chars', chars); for (const [k, c] of [...seen].sort((a, b) => b[1] - a[1])) console.log(c, k)
