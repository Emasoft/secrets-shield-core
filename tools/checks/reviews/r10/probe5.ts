import { S, judge, show, FN, leak } from './lib.ts'
const { MIX, HEX, PUN, WEAK, SLUG, DIG, NPM, GH } = S as Record<string, string>
const E = '\x1b', m = E + '[m', D = ['8261', '9374', '0529', '61738'].join('')
const seen = new Map<string, number>()
let n = 0
const go = (tag: string, f: string, t: string) => { n++; const r = judge(t, [f]); if (!r.length) return; const b = judge(t, [f], ['BEFORE']).length ? 'not in BEFORE' : 'BEFORE too'; const k = `${tag} ${f} ${r.map(x => x.replace(/^[^:]*:/, '')).join(' ')} ${b}`; const c = (seen.get(k) ?? 0) + 1; seen.set(k, c); if (c === 1) { console.log(`\n# ${k}`); show(f, t) } }
for (const f of ['redactJsonLine', 'redactText', 'redactDeep']) for (const [cmd, fl] of [['curl', ' -b session='], ['mysql', ' -p'], ['curl', ' -u me:'], ['openssl enc', ' -k '], ['sshpass', ' -p ']]) for (const mid of ['\n', ' x\n', ' -v\n']) for (const q of ["'", '"']) for (const a of [MIX, DIG]) for (const end of [q, '']) {
  const t = `${cmd}${mid}${q}API_KEY=${a}${q}\n${q}${fl}${HEX}${end}`
  go(`C ${cmd}${fl} ${q}`, f, JSON.stringify({ a: t })); go(`C[] ${cmd}${fl} ${q}`, f, JSON.stringify([t])); go(`C2 ${cmd}${fl} ${q}`, f, JSON.stringify([JSON.stringify({ a: t })]))
}
// F3 small forms, F2 with a link the older version closed, minimal
for (const f of Object.keys(FN)) { go('F3', f, `["Cookie: session=",${D},${D},1]`); go('F3b', f, `{"Cookie: session=":${D},"a":${D},"b":1}`); go('F3c', f, `{"Cookie: session=":${D}}\nid:${D}}`); go('F3d', f, `{"Cookie: session=":${D},"b":1}\n{"a":${D},"b":1}`)
  go('N1', f, `[["Cookie: session=",${DIG},1],["password=",${DIG},"y"]]`)
  go('F1', f, `x${m}${GH!.slice(0, 5)}${m}${GH!.slice(5)}://`); go('F1b', f, `${NPM!.slice(0, 7)}${m}${NPM!.slice(7)}${m}https://`); go('F1j', f, JSON.stringify({ a: `${NPM!.slice(0, 7)}${m}${NPM!.slice(7)}${m}https://h` }))
  go('F2', f, `${GH!.slice(0, 12)}\\u001b]\\u001b\\u001b${GH!.slice(12)}`); go('F2j', f, JSON.stringify([`${GH!.slice(0, 12)}${E}]${E}${E}${GH!.slice(12)}`])) }
// a text that holds the private-use area, unchanged and with a list item
let area = ''; for (let c = 0xe000; c < 0x10000; c++) area += String.fromCharCode(c)
let low = ''; for (let c = 0; c < 0x40; c++) low += String.fromCharCode(c)
for (const p of [area, area + low.replaceAll('"', '').replaceAll("'", ''), area + low]) for (const x of [`"API_KEY=${MIX}",\n"x ${MIX}"`, `\\n${GH}`, `${GH!.slice(0, 9)}${m}${GH!.slice(9)}`, `xxxxxxxx${GH} [JANITOR-REDACTED:` + 'assignment]']) for (const f of ['redact', 'redactText']) {
  n++
  const t = p + '\n' + x, a = FN[f]!('RC8', x + '\n').s, o = FN[f]!('NEW', t)
  if (o.err || leak(a, o.s.slice(o.s.length - 200)) || !o.s.startsWith(p)) console.log('PUA differs', f, p.length, x.length, o.err, leak(a, o.s.slice(-200)), o.s.startsWith(p))
  if (!FN[f]!('NEW', p).s.startsWith(p)) console.log('PUA text changed')
}
console.log(n, JSON.stringify([...seen], null, 1))
