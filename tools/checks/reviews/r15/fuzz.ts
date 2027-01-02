// argv: seconds seed mode(plain|codes|json|short|nums|glue)
import { j, rnd, pick, chance, seed, PW, pw, TK, tk, AK, ak, FN, judge, last, show, shrink, docs, VS, obj } from './lib.ts'
const [, , secs, sd, mode] = process.argv as string[]
seed([...mode!].reduce((a, c) => a * 33 + c.charCodeAt(0), Number(sd) * 7919) % 1e9)
const U = 'ABCDEFGHJKLMNPQRSTUVWXYZ', D = '23456789', lo = U.toLowerCase(), ch = (a: string, n: number) => Array.from({ length: n }, () => a[rnd(a.length)]).join('')
const num = () => ch('123456789', 1) + ch('0123456789', 5 + rnd(12))
const kinds: Record<string, () => string> = {
  an: () => ch(U + lo, 1) + ch(U + lo + D, 7 + rnd(16)), an0: () => ch(D, 1) + ch(U + lo + D, 7 + rnd(20)), let: () => ch(U + lo, 6 + rnd(13)), hex: () => ch('0123456789abcdef', 10 + rnd(24)),
  punct: () => ch(U + lo + D, 4 + rnd(6)) + ch('!#%&*+.:/@-_=~^$', 1) + ch(U + lo + D, 4 + rnd(8)),
  mid: () => ch(U + lo + D, 4 + rnd(6)) + pick(['"', "'", ',', ' ', '\\', '\\"', '`', ', ', '","', "\\'"]) + ch(U + lo + D, 4 + rnd(8)),
  slug: () => ch(lo, 5) + '-' + ch(lo, 5) + '-' + ch(lo, 4), dig: num, flo: () => ch('12345', 2) + '.' + num(), list: () => num() + pick([',', ', ', ' ', ':']) + num(), neg: () => '-0.' + num(), exp: () => '1.' + num() + 'e10',
  short: () => ch(U + lo + D, 6 + rnd(4)), b64: () => '/' + ch(U + lo + D, 14) + '==', json: () => pick(['{"id":"V"}', '["V"]', '{"a":1,"k":"V"}', '["a","V"]', '"a":"V"', '{"V":1}', '{"k":{"id":"V"}}']).replace('V', ch(U + lo + D, 12)), url: () => 'https://' + ch(lo, 5) + '.io/' + ch(U + lo + D, 12), date: () => '2026-12-2' + ch(D, 1) + 'T10:0' + ch(D, 1) + ':00Z', host: () => ch(lo, 5) + '-' + ch(D, 1) + '.example.com:5432',
}
const KS = mode === 'aimnn' ? ['dig', 'flo', 'list', 'neg', 'exp', 'short', 'let', 'slug'] : mode === 'nums' ? ['dig', 'flo', 'list', 'neg', 'exp', 'an'] : mode === 'short' ? ['short', 'short', 'let', 'an', 'punct', 'slug', 'mid'] : Object.keys(kinds).filter(k => k !== 'json' || process.argv[5] === 'withjson')
const E = '\x1b', CODES = [E + '[31m', E + '[0m', E + '[K', E + '(B', E + '[m', E + '[?25h', E + '[2J', '\\u001b[31m', '\\u001b[0m', '\\x1b[0m', '\\e[m', '\\033[1;31m', '\\\\u001b[0m', '^[[0m', E + ']8;;http://h/a' + E + '\\', E + ']8;;' + '\x07', E, '\\u001b(B']
const NAMES = ['DB_' + PW, pw, TK, tk, AK, ak, '--' + pw, '--' + tk, 'x.' + tk, 'NAME', 'id', 'DB_' + PW + '_FILE', 'SESSION']
const TOOLS = ['sshpass -p ', 'sshpass -p', 'docker login -p ', 'docker login -u me -p', 'docker login --' + pw + '=', 'curl -u me:', 'curl -u ', 'curl -sSu me:', 'curl --user me:', 'mysql -p', 'mysql -u root -p', 'mysqldump --' + pw + '=', 'openssl enc -k ', 'openssl enc -aes-256-cbc -k ', 'openssl rsa -passin pass:', 'npm config set ', 'aws configure set aws_secret_access_key ', 'machine h login u ' + pw + ' ', 'https://h.io/?' + tk + '=']
const QS = ['"', "'", '`', '\\"', "\\'", '\\\\"', '\\`', "$'"]
const SIGN = ['', '', '', '"', "'", '\\', '\\"', '`', ',', ':', ';', '"}', '"]', "',", '"},', '(', ')', ']', '{', '\\\\', '\\n', '\\t', '&', '=', '\\"}', '"\\', ':"', "'\"", ' ']
const gen = () => {
  const pool = Array.from({ length: chance(0.55) ? 1 : 2 + rnd(2) }, () => kinds[pick(KS)]!()), v = () => pick(pool)
  const code = (p: number) => chance(mode === 'codes' ? p : p / 25) ? pick(CODES) : ''
  const cutv = (p: number) => { const x = v(); if (!chance(mode === 'codes' ? p : p / 30)) return [x]; const c = 1 + rnd(Math.max(1, x.length - 2)); return [x.slice(0, c), pick(CODES), x.slice(c)] }
  const asg = (): string[] => { const q = chance(0.55) ? pick(QS) : '', cl = q === "$'" ? "'" : q; return [pick(NAMES), pick(['=', '=', '=', ':', ': ', ' ']), code(0.2), q, pick(SIGN), code(0.15), ...cutv(0.25), code(0.3), pick(SIGN), chance(0.85) ? cl : '', code(0.15)] }
  const cmd = (): string[] => { const q = chance(0.55) ? pick(QS.slice(0, 6)) : ''; const p = [pick(TOOLS), code(0.1), q]; const n = 1 + (chance(0.25) ? 1 + rnd(2) : 0); for (let i = 0; i < n; i++) p.push(...(i ? [pick([' ', ';', '&', ',', ':', ''])] : []), ...(chance(0.85) ? asg() : [v()])); p.push(chance(0.88) ? q : '', pick([' h', ' ssh h', '', ' \\\n h', ' && ls', '; '])); return p }
  const copy = (): string[] => { const g = mode === 'glue' || chance(0.25); return [pick(['use ', 'x ', '', '["', '"', "'", '\\"', '\\n', 'a/', '{"id":"', '{"q":["', '[', '\\\\', ch(lo, 3)]), pick(SIGN), ...cutv(0.12), pick(SIGN), g ? pick([ch(U + D, 4), v(), ch(lo, 2) + ch(D, 5)]) : '', pick([' end', '', '"]', '"', "'", '\\"', '"}', '"]}', ']'])] }
  const rowv = (): string[] => { const x = v(), w = JSON.stringify(x); return [pick([`{"id":${w},"n":1}`, `[${w}]`, `["a",${w},1]`, `{"q":{"id":${w}}}`, `{"a":1,"k":${w},"z":[1]}`, `{"n":[${/^-?\d+(\.\d+)?(e\d+)?((, ?)-?\d+)*$/.test(x) ? x : '1,2'}]}`, JSON.stringify({ s: JSON.stringify({ id: x, m: `say "${x}"` }) }), JSON.stringify({ s: `it's '${x}'\\` })])] }
  const text = (): string[] => { const ps: string[] = []; const parts = [cmd, chance(0.5) ? copy : asg]; if (chance(0.5)) parts.push(pick([copy, cmd, asg])); if (chance(0.5)) parts.reverse(); for (const f of parts) ps.push(...f(), pick([' ', '\n', '; ', '\t'])); return ps }
  if (mode!.startsWith('aim')) {
    // one command whose value has signs and codes beside it, then the copies in many surroundings
    const c = mode === 'aimc' ? 0.5 : 0.06, cc = () => chance(c) ? pick(CODES) : ''
    const x = pick(pool), one = () => { const o = pick(['', '', '"', "'", '\\"', "\\'"]), q = pick(['', '', ...QS]); return [pick(TOOLS.slice(0, 16)), o, cc(), pick(NAMES.slice(0, 9)), pick(['=', '=', ':', ': ']), cc(), q, pick(SIGN), cc(), ...(chance(c / 3) ? [x.slice(0, 5), pick(CODES), x.slice(5)] : [x]), pick(SIGN), cc(), pick(SIGN), chance(0.85) ? (q === "$'" ? "'" : q) : '', cc(), chance(0.9) ? o : '', pick([' h', '', ' -v', ' && ls'])] }
    const ctx = (): string => { const y = chance(0.75) ? x : v(), l = ch(U + lo + D, 6); return pick([() => y, () => 'use ' + y + ' end', () => pick(SIGN) + y + pick(SIGN), () => y + l, () => l + y, () => pick(QS) + y + pick(QS), () => pick(NAMES) + '=' + y + l, () => pick(NAMES) + '="' + y + l + '"', () => TK + "='" + l + y + "'", () => pick(NAMES) + ': ' + y, () => 'a/' + y, () => 'https://u:' + y + l + '@h.io/', () => y.slice(0, 6) + cc() + y.slice(6), () => pick(TOOLS.slice(0, 16)) + y, () => y + ' ' + y, () => '\\t' + y + '\\n', () => '{"id":' + JSON.stringify(y) + '}', () => "it's '" + y + "'\\"])() }
    const dc = (d: number): string => { const w = (): any => (d < 2 && chance(0.3) ? dc(d + 1) : ctx()); return JSON.stringify(pick<() => any>([() => ({ id: w(), n: 1 }), () => [w(), 1, w()], () => ({ q: { [tk]: w() }, m: w() }), () => ({ k: w() })])()) }
    const lines = Array.from({ length: 1 + rnd(4) }, () => pick([ctx, () => dc(0)])()), at = rnd(lines.length + 1)
    if (chance(0.5)) return { pool, parts: [...lines.slice(0, at).flatMap(z => [z, '\n']), ...one(), '\n', ...lines.slice(at).flatMap(z => [z, '\n'])], o: null }
    const o: any = {}; lines.splice(at, 0, one().join('')); lines.forEach((z, i) => { o['abcdefg'[i]!] = z })
    return { pool, parts: [JSON.stringify(o)], o }
  }
  if (mode === 'json') {
    const leaf = (d: number): any => pick([() => text().join(''), () => cmd().join(''), () => copy().join(''), () => v(), () => 'say "' + v() + '"', () => (d < 3 ? JSON.stringify(mk(d + 1)) : v()), () => 12345678, () => [v(), 1], () => ({ id: v(), n: 2 }), () => pick(['ok', 'src/a.ts'])])()
    const mk = (d: number): any => { if (chance(0.25)) return Array.from({ length: 1 + rnd(3) }, () => leaf(d)); const o: any = {}; for (let i = 1 + rnd(3); i > 0; i--) o[pick(['command', 'output', 'a', 'b', 'q', 'cwd', tk, pw + '='])] = leaf(d); return o }
    const o: any = { a: cmd().join(''), ...(chance(0.7) ? mk(0) : {}), z: chance(0.7) ? leaf(0) : copy().join('') }
    return { pool, parts: [...(chance(0.15) ? [...copy(), '\n'] : []), JSON.stringify(o), ...(chance(0.15) ? ['\n', ...rowv()] : [])], o }
  }
  const p = text(); if (chance(0.75)) p.push('\n', ...rowv())
  return { pool, parts: p, o: null }
}
// secrets: the pieces of a value of 6 signs or more without quotes and backslashes; numbers are apart (known gaps)
const pieces = (pool: string[]) => [...new Set(pool.flatMap(x => x.split(/[^A-Za-z0-9!#%&*+./@_=~^$-]+/)).filter(x => x.length >= 6))]
const WORDS = ['12345678', 'src/a.ts', '"id"', '"n":1', 'say ', 'use ', ' end']
const until = Date.now() + Number(secs) * 1000, seen = new Map<string, number>(); let n = 0, chars = 0, changed = 0
const OUT: string[] = []
while (Date.now() < until) {
  const { pool, parts } = gen(), t = parts.join(''), sec = pieces(pool), str = sec.filter(x => !/^[-\d.eE+]+$/.test(x)); n++; chars += t.length
  const dump = process.env.DUMP === String(n)
  const F = mode !== 'plain' && obj(t) ? ['redact', 'redactText', 'redactJsonLine', ...(chance(0.25) ? ['redactDeep', 'redactAll'] : [])] : ['redact', 'redactText', ...(chance(0.15) ? ['redactBlocks', 'redactAll'] : [])]
  if (process.env.DUMP) { if (!dump) continue; await Bun.write(import.meta.dir + `/dump-${mode}-${sd}-${n}.json`, JSON.stringify({ t, sec, pool })); process.exit() }
  const r = judge(t, sec, F, WORDS).filter(x => !/same$/.test(x)); if (last.changed) changed++; if (!r.length) continue
  for (const cls of new Set(r.map(x => x.replace(/^[^:]*:/, '').replace(/:(RC9|V040)$/, '')))) {
    const onlyNum = /LEAK|REG/.test(cls) && !judge(t, str, F).some(x => x.includes(cls)), key = cls + (onlyNum ? '-num' : ''), c = (seen.get(key) ?? 0) + 1
    seen.set(key, c); const max = cls === 'LEAK' || cls === 'JSON' || cls === 'THROWS' ? 9 : 4; if (c > max) continue
    const hit = r.find(x => x.includes(':' + cls))!, f = hit.split(':')[0]!, S2 = onlyNum ? sec : str.length && /LEAK|REG/.test(cls) ? str : sec
    const bad = (x: string) => judge(x, S2, [f]).some(y => y.includes(':' + cls))
    const lim = Date.now() + 4000; let small = shrink(parts, bad, lim)
    const chunk = small.join('').split(/(?<=[^A-Za-z0-9])|(?=[^A-Za-z0-9])/); if (chunk.length < 200) small = shrink(chunk, bad, lim)
    OUT.push(`\n# ${key} ${hit} sd ${sd} n ${n}\n` + show(f, small.join(''), sec))
  }
}
OUT.push(`\nTALLY ${mode} seed ${sd} texts ${n} chars ${chars} NEW!=RC9 ${changed} :: ` + [...seen].map(([k, c]) => k + '=' + c).join(' '))
console.log(OUT.join('\n'))
