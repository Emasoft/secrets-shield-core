import { S, NEW, OLD, maskAll, judge, cpu } from './lib.ts'
const { MIX, NINE, SLUG, LET, DIG, DOT, PUN } = S as Record<string, string>
const all = Array.from({ length: 0x2000 }, (_, i) => String.fromCharCode(0xe000 + i)).join('')
const cases: Record<string, string> = {}
for (const [k, v] of Object.entries({ MIX, NINE, SLUG, LET, DIG, DOT, PUN })) {
  cases[`A pretty list + copy item ${k}`] = `[\n  "DB_PASSWORD=${v}",\n  "${v}"\n]`
  cases[`A pretty list + copy at end of longer string ${k}`] = `[\n  "DB_PASSWORD=${v}",\n  "run --db ${v}"\n]`
  cases[`A list single quotes + copy ${k}`] = `  - 'DB_PASSWORD=${v}'\n  - 'use ${v}'`
  cases[`A unquoted control + copy ${k}`] = `DB_PASSWORD=${v}\nuse "${v}"`
}
cases['B number member after key'] = `{"Cookie: session=":${DIG},"x":1}`
cases['B number array'] = `["Cookie: password=",${DIG},"x"]`
cases['B number nested'] = `{"cmd":"curl -b token=","pin":${DIG},"x":"y"}`
cases['B number directly behind curl'] = `["curl -b token=",${DIG},"x"]`
cases['C all chars + escape + token'] = all + ` \\n${S.TOK} x`
cases['C all chars + FFFF inside token'] = all + ` \\n ${S.TOK!.slice(0, 6)}\uffff${S.TOK!.slice(6)} x`
cases['C all chars + mask run'] = all + ` xxxxxxxx${S.TOK} x`
cases['C all chars + ansi'] = all + ` password=\x1b[31m${MIX}\x1b[0m [JANITOR-REDACTED:assignment] \x1b[1m${S.TOK}\x1b[0m`
for (const [n, t] of Object.entries(cases)) {
  console.log(`${n}: ${judge(t).join(' ') || '-'}`)
  if (!n.startsWith('C')) for (const api of ['redact', 'redactJsonLine']) if (judge(t).some(x => x.startsWith(api + ':'))) console.log(`   ${api}\n   in  ${JSON.stringify(maskAll(t))}\n   old ${OLD[api]!(t).err ? 'THROWS' : JSON.stringify(maskAll(OLD[api]!(t).s))}\n   new ${NEW[api]!(t).err ? 'THROWS' : JSON.stringify(maskAll(NEW[api]!(t).s))}`)
}
for (const api of ['redactJsonLine']) for (const n of Object.keys(cases).filter(x => x.startsWith('B'))) console.log(n, api, 'old', OLD[api]!(cases[n]!).err ? 'THROWS' : maskAll(OLD[api]!(cases[n]!).s), 'new', NEW[api]!(cases[n]!).err ? 'THROWS' : maskAll(NEW[api]!(cases[n]!).s))
const cf = cases['C all chars + FFFF inside token']!
for (const [n, p] of [['old', OLD], ['new', NEW]] as const) { const s = p.redact!(cf).s; console.log(`C FFFF ${n}: whole token contiguous ${s.includes(S.TOK!)}; output keeps U+FFFF ${s.includes('\uffff')}; length ${cf.length} -> ${s.length}; second pass equal ${p.redact!(s).s === s}`) }
// API.md sentence on redactDeep
const pw = MIX
const show = (x: unknown) => maskAll(JSON.stringify(x))
import { N } from './lib.ts'
console.log('doc: deep password', show(N.redactDeep({ password: pw }).value), '| slug', show(N.redactDeep({ password: SLUG }).value), '| line', maskAll(N.redactJsonLine(JSON.stringify({ password: pw })).text), '| deep Cookie', show(N.redactDeep({ Cookie: `session=${pw}` }).value), '| deep array under key', show(N.redactDeep({ 'set-cookie': [`session=${pw}`] }).value))
console.log('doc: alternation 400/401', (['x'].length, [400, 401].map(n => { const a = 'gldt-|'.repeat(80); const inner = (a + 'gldt-|'.repeat(20)).slice(0, 0); void inner; const reps = 'AKIA|'.repeat(79) + 'AKIA'; const v = n === 400 ? '|' === '|' ? reps + '' : '' : reps + '|AKIA'; return `${v.length}:${N.redact(`f("token", "${v}")`).text.includes('REDACTED')}` })).join(' '))
// B comment: JSON line with trailing CR, comma, blanks
for (const tail of ['', '\r', ',', '  ', ' x']) { const t = `{"a":"Cookie: password=","b":[{"c":"d"}]}${tail}\nq`; const o = OLD.redact!(t).s, n = NEW.redact!(t).s; console.log('B tail', JSON.stringify(tail), 'old kept', o === t, 'new kept', n === t) }
// Linear time
const time = (f: () => void) => { let best = 1e9; for (let i = 0; i < 3; i++) { const a = cpu(); f(); best = Math.min(best, cpu() - a) } return best * 1000 }
const K = 1000
const shapes: Record<string, (n: number) => string> = {
  'A backslashes before quote': n => `"API_KEY=a1b2c3${'\\'.repeat(n)}"`,
  'A many items': n => `"API_KEY=a1b2c3d4e",\n`.repeat(n / 20),
  'A many items one line U+2028': n => `"API_KEY=a1b2c3d4e",\u2028`.repeat(n / 20),
  'A quotes run': n => `"API_KEY=a1${'"'.repeat(n)}`,
  'B cookies in one JSON line': n => JSON.stringify(Array.from({ length: n / 30 }, () => 'Cookie: session=')),
  'B cookies in many JSON lines': n => `{"a":"Cookie: session=","b":[{"c":1}]}\n`.repeat(n / 40),
  'B curl in one string': n => JSON.stringify(['curl -b session=k7w2\x719z4b; '.repeat(n / 28)]),
  'B nested doc': n => JSON.stringify({ a: JSON.stringify(Array.from({ length: n / 34 }, () => 'Cookie: session=')) }),
  'B brackets non JSON': n => 'Cookie: session=k7w2\x719z4b ' + '['.repeat(n),
  'B header per newline-free piece': n => '[ Cookie: session=k7w2\x719z4b '.repeat(n / 28),
  'C one long text': n => all + '\\n'.repeat(n / 2),
  'C many mask runs with E000': n => `\ue000 xxxxxxxxabcdefghijkl0123 `.repeat(n / 27),
  'C many lines codes with E000': n => `\ue000 \x1b[31mabc\x1b[0m\n`.repeat(n / 15),
  'D key blanks': n => JSON.stringify({ ['a=' + ' '.repeat(n)]: 'v' }),
  'D key blanks x': n => JSON.stringify({ ['a=' + ' '.repeat(n) + 'x']: 'v' }),
  'D key signs': n => JSON.stringify({ ['a= \\[{ '.repeat(n / 7) + 'x']: 'v' }),
  'D key quotes': n => JSON.stringify({ [`a='b`.repeat(n / 4) + '"']: 'v' }),
  'D name blanks': n => JSON.stringify({ ['a' + ' '.repeat(n)]: 'v' }),
}
for (const [n, f] of Object.entries(shapes)) for (const api of n.startsWith('C') || n.startsWith('A') ? ['redact'] : ['redact', 'redactJsonLine']) {
  const row: string[] = []
  for (const [w, p] of [['old', OLD], ['new', NEW]] as const) row.push(w + ' ' + [50 * K, 100 * K, 200 * K].map(k => { const t = f(k); return time(() => p[api]!(t)).toFixed(0) }).join('/'))
  console.log(`T ${n} [${api}] ms at 50K/100K/200K: ${row.join('  ')}`)
}
