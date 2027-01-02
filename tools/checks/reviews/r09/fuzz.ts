// usage: bun fuzz.ts <seed> <count> <mode>
import { S, setSeed, rnd, pick, judge, maskAll, shrink, cpu, NEW, OLD } from './lib.ts'
const [seed, count, mode] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4]!]
setSeed(seed)
const sec = () => pick(Object.values(S))
const NAMES = ['API_KEY', 'password', 'DB_PASSWORD', 'token', 'session', 'STORAGE_KEY', 'user', 'secret']
const glue = ['"', "'", '\\"', "\\'", '\\\\"', '`', ' ', ',', ';', ':', '=', '\n', '\r\n', '{', '}', '[', ']', '},{', '":"', '","', '\\n', '#', ' # ', ' // ', '&', '\t', '-', 'x', '$', '\\', '\x1b[31m', '\x1b[0m', '\\u001b[m', '12345678', 'null']
const cmds = ['Cookie: ', 'Set-Cookie: ', '"Cookie":"', '"Cookie": "', 'cookie: session=', 'curl -b ', 'curl --cookie=', 'curl -b session=', 'curl -b "password=', 'curl ', '-H ', 'curl -u me:', 'mysql -u root -p', 'sshpass -p ', 'docker login -p ', 'openssl enc -k ', 'export ', 'xxxx', ' - ', 'machine h login u password ']
const soup = (): string[] => { const p: string[] = []; const n = 3 + rnd(12); for (let i = 0; i < n; i++) { const r = rnd(10); p.push(r < 3 ? sec() : r < 5 ? pick(NAMES) + pick(['=', ':', ': ', '="', "='", '=\\"', '= ']) : r < 6 ? pick(cmds) : pick(glue)) } return p }
// list items on lines of their own, with copies elsewhere
const item = (): string[] => { const q = pick(['"', '"', "'"]); const v = sec(); return [pick(['', '  ', '\t', 'export ', '[', '- ']), q, pick(NAMES), pick(['=', ': ', ' = ', '==', q + ': ']), pick(['', '', '', "'", '"', '\\"', '`']), v, pick(['', '', '', "'", '"', '\\"', '`', ' ', '\\', sec()]), pick([q, q, q, q, '', '\\' + q, '\\\\' + q, q + q]), pick([',', ',', '', ';', ' # ' + v, ', // ' + sec(), ',' + q + 'token=' + sec() + q + ',', ' ' + sec()]), '\n'] }
const loose = (): string[] => { const v = sec(); return [pick(['see "', "'", 'x ', '  "', 'curl -b session=', 'mysql -p', '"token": "', 'use:']), v, pick(['"', "'", '",', ' ', '', '" # ', '\\"']), '\n'] }
const list = (): string[] => { const p: string[] = []; if (rnd(3) === 0) p.push(pick(['[\n', 'curl \\\n', 'curl -H "\n', 'args: "\n', "sh -c '\n"])); for (let i = 1 + rnd(4); i > 0; i--) p.push(...(rnd(3) ? item() : loose())); if (rnd(3) === 0) p.push(']'); return p }
// json lines whose strings hold cookies
const str = (): string => { let s = ''; for (let i = 1 + rnd(4); i > 0; i--) s += pick([() => pick(cmds), () => pick(NAMES) + '=', () => pick(NAMES) + '="', () => pick(NAMES) + '=' + sec(), () => pick(NAMES) + "='" + sec() + "'", () => pick(NAMES) + '="' + sec() + '"', sec, () => '; ', () => pick(glue), () => 'Cookie: a=1; ' + pick(NAMES) + '=' + (rnd(2) ? sec() : '')])(); return s }
const val = (d: number): unknown => { const r = rnd(12); return r < 6 ? str() : r < 7 ? Number(pick(['12345678901', '8261' + '9374052', '-1.5', '3'])) : r < 8 ? sec() : r < 9 ? null : d > 2 ? 'z' : r < 10 ? [val(d + 1), val(d + 1), val(d + 1)] : r < 11 ? { [pick(['a', 'Cookie', 'password', 'cmd', 'b', str()])]: val(d + 1), [pick(['t', 'token', str()])]: val(d + 1) } : JSON.stringify({ i: val(d + 1), k: val(d + 1) }) }
const json = (): string[] => { const doc = JSON.stringify(rnd(2) ? [val(0), val(0)] : { [pick(['a', 'cookie', str()])]: val(0), [pick(['b', 'password', str()])]: val(0) }, null, pick([0, 0, 0, 2]) as number); return [pick(['', '', '', '[INFO] ', 'password=', 'Cookie: session=', sec() + ' ']), doc, pick(['', '', ',', ' [200]', ' ' + sec(), '"' + sec() + '"', '\n' + loose().join('')])] }
const gen = { soup, list, json }[mode]!
const seen = new Map<string, { n: number; masked: string; o: string; nw: string }>()
let bad = 0, broken = 0, diff = 0, done = 0
const t0 = cpu()
for (; done < count && cpu() - t0 < 50; done++) {
  const p = gen(); const t = p.join('')
  const r = judge(t)
  if (NEW.redact!(t).s !== OLD.redact!(t).s) diff++
  if (r.length === 0) continue
  bad++
  for (const one of r) {
    const key0 = one.split(':').slice(0, 3).join(':'); if ((seen.get(key0)?.n ?? 0) >= 6) { seen.get(key0)!.n++; continue }
    const api = one.split(':')[0]!
    const chars = mode === 'json' ? p.flatMap(x => x.match(/[A-Za-z0-9_]+|[^A-Za-z0-9_]/g) ?? []) : p
    const m = shrink(chars, x => judge(x).includes(one)).join('')
    const key = key0
    const e = seen.get(key); const line = JSON.stringify(maskAll(m)) + '\n      old ' + JSON.stringify(maskAll(OLD[api]!(m).s)) + '\n      new ' + JSON.stringify(maskAll(NEW[api]!(m).s))
    if (e === undefined) seen.set(key, { n: 1, masked: line, o: '', nw: '' }); else { e.n++; if (!e.masked.includes(line)) e.masked += '\n    ' + line }
  }
}
console.log(`mode ${mode} seed ${seed} texts ${done} cpu ${(cpu() - t0).toFixed(1)}s; redact differs ${diff}; texts with a finding ${bad}`)
for (const [k, v] of [...seen].sort()) console.log(`${k} (${v.n})\n    ${v.masked}`)
