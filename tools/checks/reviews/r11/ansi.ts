import { S, FN, A, VS, pick, rnd, setSeed, shrink, show, strip, judge, type V } from '../r10/lib.ts'
setSeed(Number(process.argv[2]) * 7577); const until = Date.now() + Number(process.argv[3]) * 1000
const E = '\x1b', NUM = ['91736482', '-7301956', '5548.2093', '28460715938264', '1690377452', '38194025']
const seen = new Map<string, number>(); let n = 0, unl: Record<string, number> = { V040: 0, RC8: 0, BEFORE: 0, NEW: 0 }
const M = '[JANITOR-REDACTED:' + 'assignment]'
const gen = () => {
  const ns = [...NUM], num = () => ns.splice(rnd(ns.length), 1)[0] ?? '12', o: string[] = [], c = () => pick(['', '', '', E + '[31m', E + '[0m', E + '[K', E + '(B'])
  for (let l = 1 + rnd(3); l > 0; l--) {
    const box = rnd(3) === 0; if (box) o.push(pick(['│ ', '║', E + '(0x' + E + '(B ', '┃']))
    switch (rnd(7)) {
      case 0: case 1: case 2: { o.push('["', pick(['password=', 'token=', 'password: ', 'curl --password=', 'API_KEY=']), '"', ',', c(), num(), c()); if (rnd(2)) o.push(',', pick([num(), 'true', 'null', '[1,2]'])); o.push(',"', pick(['y', 'token=', '日本', '🔑']), '"'); if (rnd(2)) o.push(',', num(), ',"z"'); o.push(']'); break }
      case 3: o.push('"', pick(['password', 'token']), '": "', c(), S[pick(['MIX', 'HEX', 'PUN'])]!, c(), '"'); break
      case 4: o.push(pick(['日本語 ', '한 ', '🔑 ', '']), 'password=', S.WEAK!, c(), pick([' 日本', '', '🔑'])); break
      case 5: o.push('"', M, '"', pick([',', ' ', ''])); break
      default: o.push('{"password=":', num(), ',"', pick(['id', 'x']), '":', num(), '}', c())
    }
    if (box) o.push(pick([' │', '║', E + '(0x' + E + '(B'])); o.push('\n')
  }
  return o.filter(x => x)
}
for (const [i, k] of NUM.entries()) S['N' + i] = k.replace('-', '')
const bare = (t: string) => t.replace(/\x1b(?:\[[0-9;]*[mK]|\([0B])/g, '')
while (Date.now() < until) {
  const p = gen(), t = p.join(''); n++
  for (const v of VS) if (A[v].redactAnsi(t).hits['ansi-unlocated']) unl[v]!++
  const test = (x: string): string[] => {
    const r = judge(x, ['redactAnsi'])
    const a = A.NEW.redactAnsi(x), un = (v: V) => !!A[v].redactAnsi(x).hits['ansi-unlocated']
    if (un('NEW') && !un('RC8')) r.push('x:new-unlocated:RC8'); if (un('NEW') && !un('V040')) r.push('x:new-unlocated:V040')
    const w = (s: string) => [...bare(s).normalize()].reduce((q, ch) => q + (/[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uff00-\uff60]|\p{Emoji_Presentation}/u.test(ch) ? 2 : 1), 0)
    if (w(a.text) !== w(x)) r.push('x:width:')
    if ((x.match(/\x1b/g) ?? []).length !== (a.text.match(/\x1b/g) ?? []).length) r.push('x:codes:')
    if (a.text !== x && Object.values(a.hits as Record<string, number>).every(z => !z)) r.push('x:hits-zero:')
    return r }
  const r = test(t); if (!r.length) continue
  const key = r.map(x => x.replace(/leak:\w+/, 'leak')).join(' '), q = (seen.get(key) ?? 0) + 1; seen.set(key, q)
  if (q <= 2) { console.log('\n#', key); const k = r[0]!.split(':')[1]; show('redactAnsi', shrink(p, x => test(x).some(z => z.split(':')[1] === k && z.split(':').at(-1) === r[0]!.split(':').at(-1))).join('')) }
}
console.log(n, 'texts; unlocated', JSON.stringify(unl), JSON.stringify([...seen]))
