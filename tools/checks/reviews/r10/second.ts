// usage: bun fuzz.ts <mode> <seed> [seconds]   modes: cover, cookie, codes, pua, curl
import { S, judge, show, FN, pick, rnd, setSeed, shrink, isDoc, mask } from './lib.ts'
const mode = process.argv[2]!, secs = Number(process.argv[4] ?? 50)
setSeed(Number(process.argv[3]) * 7919 + mode.length)
const D = ['8261', '9374', '0529', '61738'].join(''); S.LONGDIG = D
const light = process.argv[5] === 'light'
if (light) delete S.LONGDIG
const E = '\x1b', real = [E + '[m', E + '[01;31m' + E + '[K', E + '(B', E + ']8;;h' + E + '\\', E + ']0;t\x07'], written = ['\\u001b[31m', '\\u001b(B', '\\e[m', '\\x1b[0m', '\\033[1;31m', '\\u001b]8;;h\\u001b\\\\', '\\\\u001b[0m']
const generic = ['MIX', 'HEX', 'WEAK', 'WEAKB', 'SLUG', 'LET', 'DIG', 'DOT', 'PUN'], tokens = ['GH', 'NPM', 'HF', 'DOP', 'AK']
const val = () => S[rnd(4) ? pick(generic) : pick(tokens)]!
const pua = ['\ue000', '\ue001', '\ue002', '\uf8ff', '\uffff']
const MARK = '[JANITOR-REDACTED:' + 'assignment]'
const nl = () => (rnd(6) ? '\n' : '\r\n')
const name = () => pick(['DB_PASSWORD=', 'API_KEY=', 'secret: ', 'token=', 'password=', 'export TOKEN=', 'password: ', 'STORAGE_KEY='])
const cut = (z: string, n: number, pool: string[]) => { const at = [...new Set(Array.from({ length: n }, () => 1 + rnd(z.length - 1)))].sort((a, b) => a - b); const o: string[] = []; let l = 0; for (const a of at) { o.push(z.slice(l, a), pick(pool)); l = a } o.push(z.slice(l)); return o }
const wrap = (p: string[], n: number): string[] => [ ...p ] // the nesting is made in text()
let level = 0
const text = (p: string[]) => { let t = p.join(''); for (let i = 0; i < level; i++) t = i % 2 ? JSON.stringify([t, 'x']) : JSON.stringify({ a: t, n: 1 }); return t }
function gen(): string[] {
  const o: string[] = [], vs = [val(), val(), val()], v = () => (rnd(5) ? pick(vs) : val())
  const isPua = mode === 'pua', q = () => pick(['"', "'", '"', '\\"', "\\'"])
  if (mode === 'cover' || isPua) {
    level = pick([0, 0, 0, 1, 1, 2])
    const Q = pick(['"', '"', "'"]), json = rnd(3) === 0
    if (json) o.push('[', nl())
    for (let n = 2 + rnd(4); n > 0; n--) {
      const Z = rnd(6) ? Q : q()
      o.push(pick(['', '  ', '  ', '- ']))
      switch (rnd(6)) {
        case 0: case 1: o.push(Z, name(), v(), pick(['', '', '', '\\\\', ' x', MARK]), Z); break
        case 2: o.push(Z, pick(['', 'run --db ', 'x ', '-p', '-u me:', ' -b session=']), v(), Z); break
        case 3: o.push(pick(['curl ', 'mysql -p', 'sshpass -p ', 'openssl enc -k ', 'Cookie: session=', 'f("token", ', '//h?token=']), Z, v(), Z); break
        case 4: o.push(Z, v(), Z, pick([':', ': ', ' = ']), Z, v(), Z); break
        default: o.push(v(), pick([' ', '%22', Q, '\\' + Q]), v())
      }
      if (isPua) o.splice(rnd(o.length + 1), 0, pick(pua), rnd(2) ? pick(pua) : MARK)
      o.push(n > 1 || !json ? pick([',', ',', '', ';', ' \\', ' # c']) : '', nl())
    }
    if (json) o.push(']')
    if (rnd(4) === 0) o.push('\n', JSON.stringify({ a: v(), b: `x "${v()}"`, c: `'${v()}'` }))
    if (rnd(6) === 0) o.splice(rnd(o.length), 0, pick(real))
  } else if (mode === 'curl') {
    level = pick([0, 0, 1])
    const Q = pick(['"', "'"])
    const cmd = pick(['curl', 'mysql', 'docker login', 'openssl enc', 'sshpass', 'mysqldump']), fl = pick([' -b session=', ' -u me:', ' -p', ' -k ', ' -p ', ' --cookie session=', ' --password ', 'password='])
    if (rnd(4) === 0) o.push(pick(real))
    o.push(cmd, pick([' ', '']), pick(['\\\n', '\n', ' -p\\\n', ' -p ', ' \\\r\n']))
    for (let n = 1 + rnd(3); n > 0; n--) o.push(Q, name(), v(), Q, pick(['', ',', ' \\', ';']), nl())
    o.push(rnd(4) ? Q : '', fl, ...cut(v(), rnd(3) === 0 ? 1 : 0, real), rnd(4) ? Q : '')
    if (rnd(3) === 0) o.push(nl(), Q, 'use ', v(), Q)
  } else if (mode === 'cookie') {
    level = pick([0, 0, 0, 0, 1, 2])
    const num = () => pick([light ? S.DIG! : D, S.DIG!, '-12.5e3', '1', '404', '1' + 'e5', '12345678'])
    const key = () => pick(['Cookie: ', 'set-cookie: ', 'curl -b ', 'curl --cookie ', 'x Cookie: a=b; ', '']) + pick(['session=', 'password=', 'token=', 'theme=', 'sessionid="', 'session=\''])
    const item = (d: number): string => { switch (rnd(9)) { case 0: return `"${key()}"`; case 1: return num(); case 2: return `"${v()}"`; case 3: return pick(['true', 'null']); case 4: return `"${key()}${v()}"`; case 5: return d ? `[${item(d - 1)},${item(d - 1)}]` : '[]'; case 6: return d ? `{"${key()}":${item(d - 1)},"x":${item(d - 1)}}` : '{}'; case 7: return `{"${key()}":${num()},"id":${num()}}`; default: return JSON.stringify(d ? `["${key()}",${num()},"y"]` : key()) } }
    const arr = rnd(2) === 0
    o.push(arr ? '[' : '{')
    for (let n = 1 + rnd(4); n > 0; n--) { if (!arr) o.push(`"${rnd(2) ? key() : pick(['a', 'id', 'password', 'Cookie'])}"`, pick([':', ':', ': '])); o.push(item(2)); if (n > 1) o.push(pick([',', ',', ', '])) }
    o.push(arr ? ']' : '}')
    if (rnd(3) === 0) o.push('\n', pick(['use ', '{"q":']), pick([S.DIG!, v()]), pick(['}', '', ',"z":1}']))
  } else {
    level = pick([0, 0, 0, 1, 1, 2])
    const pool = rnd(2) ? real : [...real, ...written]
    o.push(pick(['see ', 'a', '', 'word']))
    for (let n = 1 + rnd(3); n > 0; n--) {
      const t = rnd(3) ? S[pick(tokens)]! : v()
      if (rnd(3) === 0) o.push(pick(['password=', 'Bearer ', 'Cookie: session=', '"API_KEY=', '"password":"', 'https://u:', 'curl -u me:']))
      o.push(...cut(t, rnd(3), pool), pick(['', '', ' ', '"', '://u:', '://', '@h/', '\n', '=', ';']), rnd(2) ? pick(pool) : '')
    }
    o.push(pick([' end', '', '"']))
  }
  return wrap(o.filter(x => x !== ''), 0)
}
// known findings: F1 a scheme behind a cut token, F3 the copies of a hidden number
import { VS, leak } from './lib.ts'
let n = 0, changed = 0; const c: Record<string, number> = {}
const until = Date.now() + secs * 1000
while (Date.now() < until) {
  const t = text(gen()); n++
  const a = FN.redactText!('NEW', t); if (a.err) continue
  const b = FN.redactText!('NEW', a.s); if (b.s === a.s) continue
  changed++
  const more = leak(a.s, b.s) ? 'SHOWS MORE' : 'shows no more'
  const less = leak(b.s, a.s) ? 'hides more' : 'same secrets'
  const old = VS.filter(v => { const x = FN.redactText!(v, t); return v !== 'NEW' && !x.err && FN.redactText!(v, x.s).s !== x.s })
  const k = more + ', ' + less + ', also changed in: ' + (old.join('+') || 'none'); c[k] = (c[k] ?? 0) + 1
}
console.log(mode, process.argv[3], n, 'texts', changed, 'changed', JSON.stringify(c, null, 1))
