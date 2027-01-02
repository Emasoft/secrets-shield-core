// bun fuzz2.ts <mode> <seed> <seconds>
import { S, judge, show, FN, P, A, VS, pick, rnd, setSeed, shrink, isDoc, mask, strip, type V } from '../r10/lib.ts'
const mode = process.argv[2]!, secs = Number(process.argv[4] ?? 60)
setSeed(Number(process.argv[3]) * 104729 + mode.length)
const j = (...p: string[]) => p.join('')
delete S.WEAKB
Object.assign(S, { GH2: j('gh', 's_', 'Zk8Yv2Xu', '6Wt4Vs1Ur', '9Tq3Sp7R', 'o5QnMmLb0'), AK2: j('AK', 'IA', 'W2NC8RHT', 'J5FYB3GD'), NPM2: j('np', 'm_', 'Hq2Js4Kt', '6Lu8Mv0Nw', '1Px3Qy5R', 'z7Sa9TbUd'), SK: j('sk', '_live_', 'Fd3Ge5Hr', '7Jt9Ky1L', 'u2Mi4No6P'),
  JWT: j('ey', 'JhbGciOiJIUzI1', 'NiJ9', '.', 'eyJzdWIiOiIxMjM0', 'NTY3ODkwIn0', '.', 'dozjgNryP4J3jVmN', 'HL0w5N_XgL0n3I9P'), GLP: j('gl', 'pat-', 'Bx7Cy9Dz1', 'Ea3Fb5Gc7H', 'Kd8'), GEN: j('Wp5', 'Vn8Ul', '1Tk4', 'Sj7Rh'), GEN2: j('eXc3', 'Ov6Bn', '9Zm2', 'Al5Kq') })
const NUMS = ['91736482', '-7301956', '5548.2093', '640917e2', '3819', '28460715938264', '-0.7715203', '1690377452']
const TOK = ['GH', 'GH2', 'NPM', 'NPM2', 'HF', 'DOP', 'AK', 'AK2', 'SK', 'GLP', 'JWT'], VAL = ['MIX', 'HEX', 'WEAK', 'SLUG', 'LET', 'DIG', 'PUN', 'GEN', 'GEN2', 'DOT']
let left: string[] = []
const take = (from: string[]) => { const f = from.filter(k => !left.includes(k)); const k = pick(f.length ? f : from); left.push(k); return S[k]! }
const E = '\x1b', real = [E + '[m', E + '[01;31m', E + '[K', E + '(B', E + '(B' + E + '[m', E + ']8;;h' + E + '\\', E + ']0;t\x07']
const esc = () => pick(['u001b', 'u001B', 'x1b', '033', 'e'])
const wcode = (n = pick([1, 1, 1, 2, 2, 3, 4, 8, 16])) => { const b = '\\'.repeat(n), e = b + (rnd(3) ? 'u001b' : esc()); return pick([e + '[31m', e + '[m', e + '(B', e + '(B', `${e}]8;;h${e}${b}${b}`, `${e}]8;;h${b}u0007`, `${e}]8;;h${e}`, `${e}]8;;h${e}${e}${b}${b}`]) }
const code = () => (rnd(2) ? pick(real) : wcode())
const cut = (z: string, n: number, c: () => string) => { const at = [...new Set(Array.from({ length: n }, () => 1 + rnd(z.length - 1)))].sort((a, b) => a - b); const o: string[] = []; let l = 0; for (const a of at) { o.push(z.slice(l, a), c()); l = a } o.push(z.slice(l)); return o }
const MK = (k = pick(['assignment', 'github', 'jwt', 'url'])) => '[JANITOR-REDACTED:' + k + ']'
let level = 0
const text = (p: string[]) => { let t = p.join(''); for (let i = 0; i < level; i++) t = i % 2 ? JSON.stringify([t, 'x']) : JSON.stringify({ a: t, n: 1 }); return t }
const benign = mode === 'clean'
function gen(): string[] {
  left = []; const o: string[] = []
  const m = benign ? pick(['marks', 'parts', 'links', 'nums']) : mode
  const tk = () => benign ? pick(['config', 'item', 'hello world', 'README.md', 'src/index.ts', '42', 'npm run', 'https://example.com/a']) : take(TOK), vl = () => benign ? pick(['true', 'null', '${X}', 'word', '80', 'none']) : take(VAL)
  const any = () => (rnd(2) ? tk() : vl())
  if (m === 'marks') {
    level = pick([0, 0, 0, 1, 1, 2])
    for (let n = 2 + rnd(3); n > 0; n--) {
      if (rnd(4) === 0) o.push(benign ? '' : MK())
      if (rnd(3) === 0) o.push(pick(['password=', 'token: ', 'Bearer ', 'x ', '"', 'k=']))
      o.push(...cut(any(), rnd(3), code), rnd(3) ? code() : pick(['', ' ', ';', '"', ',']))
      if (rnd(5) === 0) o.push(benign ? '' : MK(), code())
    }
  } else if (m === 'parts') {
    level = pick([0, 0, 0, 1])
    const c = rnd(3) ? () => pick(real) : code
    const N = () => cut(pick(['password', 'db_password', 'API_KEY', '--token', 'my-secret', 'Cookie']), rnd(2), c)
    o.push(pick(['', 'word', 'a ', 'x-']))
    for (let n = 2 + rnd(3); n > 0; n--) {
      if (rnd(5)) o.push(c())
      switch (rnd(6)) {
        case 0: o.push(...cut(tk(), 1 + rnd(2), c)); break
        case 1: o.push(...cut('Cookie: session=', rnd(2), c), ...cut(vl(), rnd(3), c), pick(['', '; '])); break
        case 2: o.push(...cut(pick(['https', 'postgres', 'a'.repeat(40), 'git+ssh']), rnd(2), c), '://user:', ...cut(vl(), rnd(3), c), '@host/', pick(['', 'p'])); break
        case 3: o.push(...N(), pick(['=', ': ', '=']), ...cut(vl(), rnd(3), c)); break
        case 4: o.push(...cut(tk(), 1, c), '://user:', vl(), '@host'); break
        default: o.push(pick(['curl -u me:', 'mysql -p', 'Bearer ', 'sshpass -p ']), ...cut(any(), rnd(2), c))
      }
      o.push(pick(['', '', '', ' ', '\n', '"']))
    }
  } else if (m === 'links') {
    level = pick([0, 0, 0, 1, 1, 2])
    const n0 = pick([1, 2, 3, 4, 8, 16])
    const lk = () => { const n = rnd(4) ? n0 : pick([1, 2, 4]), b = '\\'.repeat(n), e = () => b + esc(); const st = e() + ']8;;' + pick(['h', '', 'http://h/a?b=c']); return st + pick([e() + b + b, e() + b, e(), e() + e() + b + b, e() + e() + '[m', e() + e() + ']8;;' + e() + b + b, b + 'u0007', b + 'a', e() + b + b + e() + '[0m', e() + b + b + e() + '(B', e() + b + b + b + 'n']) }
    const q = level === 0 && rnd(3) === 0
    if (q) o.push('{"a":"')
    for (let n = 1 + rnd(3); n > 0; n--) { o.push(pick(['', 'password=', 'token: ', 'see ', 'Cookie: session=', 'https://u:', '\\"password\\":\\"']), rnd(2) ? lk() : '', ...cut(any(), rnd(3), () => (rnd(3) ? lk() : wcode(n0))), rnd(2) ? lk() : '', pick([' ', '', '@h/', '\\"', '\\n', ','])) }
    if (q) o.push('"}')
  } else {
    level = pick([0, 0, 1, 2, 3])
    const ns = [...(benign ? ['1', '80', '404', '-5', '0.5', '12'] : NUMS)], num = () => ns.splice(rnd(ns.length), 1)[0] ?? '7'
    const key = () => benign ? pick(['a', 'width:', 'b=']) : pick(['password=', 'password:', 'password: ', '--password=', '--password ', 'token=', 'API_KEY=', 'a b password=', 'curl --password=', 'password=x token=', 'curl -u me:', 'mysql -p', 'Cookie: session=', 'secret=' + vl() + ' token=', "password='", 'password=\\"', 'export TOKEN=\\"', 'sshpass -p x password='])
    const ws = () => pick(['', '', '', ' ', '\n', '\t'])
    const it = (d: number): string => ws() + (() => { switch (rnd(8)) { case 0: case 1: return `"${key()}"`; case 2: case 3: return num(); case 4: return pick(['true', 'null', 'false', '[]', '{}', '""']); case 5: return d ? `[${it(d - 1)},${it(d - 1)}${rnd(2) ? ',' + it(d - 1) : ''}]` : num(); case 6: return d ? `{"${key()}":${it(d - 1)},"${pick(['x', 'id', key()])}":${it(d - 1)}}` : num(); default: return JSON.stringify(rnd(2) ? `["${key().replace('\\', '')}",${num()},"y"]` : vl()) } })() + ws()
    o.push('[', `"${key()}"`, ',', it(1)); for (let n = rnd(4); n > 0; n--) o.push(',', it(2)); o.push(rnd(2) ? ',"y"' : '', ']')
    if (rnd(4) === 0) o.push('\n', `mysql -p${benign ? '' : vl()} -e "x"`)
    if (rnd(5) === 0) o.splice(0, 0, 'log: ')
  }
  return o.filter(x => x !== '')
}
const sum = (h: Record<string, number>) => Object.values(h).reduce((a, b) => a + b, 0)
const marksIn = (t: string) => t.split('[JANITOR-REDACTED:').length - 1
function hitsBad(t: string, v: V): string | undefined {
  for (const f of ['redact', 'redactText']) { let r; try { r = P[v][f](t) } catch { continue }
    if (r.text !== t && sum(r.hits) === 0) return f + ':hits-zero'
    if (r.text === t && sum(r.hits) > 0) return f + ':hits-unchanged'
    if (sum(r.hits) > Math.max(1, marksIn(r.text) - marksIn(t)) + 1) return undefined }
  try { const a = A[v].redactAnsi(t); if (a.hits['ansi-unlocated']) return 'redactAnsi:unlocated' } catch {}
  return undefined
}
const seen = new Map<string, number>(), until = Date.now() + secs * 1000
let n = 0, skipped = 0
const WE = '\\\\{1,64}(?:[uU]001[bB]|x1b|033|e)'
const KNOWN = [new RegExp('\\][^\\\\]*' + WE + WE + '(?:\\]|\\[|\\(B)'), new RegExp('\\][^\\\\]*' + WE + WE + '\\\\'), new RegExp(WE + '\\\\{1,64}e[yX]')]
const known = (x: string) => KNOWN.some(k => k.test(x))
const BENIGN = /pass|token|secret|ookie|session|api_key|bearer|curl|mysql|sshpass|-p |:\/\/user:|:\/\/u:|k=|"/i
const more = (x: string) => ['redact', 'redactText'].find(f => { try { const a = P.NEW[f](x), b = P.RC8[f](x), c = P.V040[f](x); return sum(a.hits) > Math.max(sum(b.hits), sum(c.hits)) && marksIn(a.text) <= Math.max(marksIn(b.text), marksIn(c.text)) && marksIn(a.text) < sum(a.hits) } catch { return false } })
while (Date.now() < until) {
  const p = gen(), t = text(p); if (known(p.join('')) || (benign && BENIGN.test(strip(p.join(''))))) { skipped++; continue } n++
  const fns = n % 5 === 0 ? Object.keys(FN) : isDoc(t) ? ['redactText', 'redact', 'redactJsonLine'] : ['redactText', 'redact']
  const report = (key: string, f: string, bad: (t: string) => boolean) => { const c = (seen.get(key) ?? 0) + 1; seen.set(key, c); if (c > (key.startsWith('NEW') ? 3 : 1)) return; const s = shrink(p, x => bad(text([x]))); console.log(`\n# ${key} ${f} level ${level}`); show(f, text(s)); return s }
  if (benign) {
    for (const f of ['redact', 'redactText', 'redactAnsi']) { const bad = (x: string) => FN[f]!('NEW', x).s !== x && !FN[f]!('NEW', x).err && (FN[f]!('RC8', x).s === x || FN[f]!('V040', x).s === x); if (bad(t)) { report('NEW clean changed ' + f + (FN[f]!('BEFORE', t).s === t ? '' : ' base-too'), f, bad); break } }
    continue
  }
  const r = judge(t, fns)
  if (r.length) {
    const same = judge(t, fns, ['BEFORE']).length === 0
    const kinds = [...new Set(r.map(x => x.replace(/^[^:]*:/, '').replace(/leak:[A-Z0-9]+/, 'leak')))].sort().join(' ')
    const [f, what, a, b] = r[0]!.split(':'), vv = (what === 'leak' ? b : a) as V
    report((same ? 'BASE-TOO ' : 'NEW-ONLY ') + kinds, f!, x => judge(x, [f!], [vv]).some(z => z.split(':')[1] === what) && (judge(x, [f!], ['BEFORE']).length === 0) === (judge(t, [f!], ['BEFORE']).length === 0))
  }
  const mo = more(t); if (mo) { const s = report('hits-more ' + mo, mo, x => more(x) === mo); if (s) for (const v of VS) console.log('  hits', v, JSON.stringify(P[v][mo](text(s)).hits)) }
  const h = hitsBad(t, 'NEW')
  if (h) { const o = hitsBad(t, 'RC8') === h, b = hitsBad(t, 'BEFORE') === h; const s = report(`${o ? 'rc8-too' : b ? 'base-too' : 'NEW'} ${h}`, h.split(':')[0]!, x => hitsBad(x, 'NEW') === h && (hitsBad(x, 'RC8') === h) === o && (hitsBad(x, 'BEFORE') === h) === b)
    if (s && h.includes('hits')) for (const v of VS) console.log('  hits', v, JSON.stringify(P[v][h.split(':')[0]!](text(s)).hits)) }
}
console.log(`\nmode ${mode} seed ${process.argv[3]}: ${n} texts, ${skipped} skipped; ${JSON.stringify([...seen])}`)
