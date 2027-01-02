// usage: bun time.ts : the shapes targeted.ts did not reach, smaller sizes, one run each
import { NEW, OLD, cpu } from './lib.ts'
const all = Array.from({ length: 0x2000 }, (_, i) => String.fromCharCode(0xe000 + i)).join('')
const shapes: Record<string, (n: number) => string> = {
  'B curl in one string': n => JSON.stringify(['curl -b session=k7w2\x719z4b; '.repeat(n / 28)]),
  'B nested doc': n => JSON.stringify({ a: JSON.stringify(Array.from({ length: n / 34 }, () => 'Cookie: session=')) }),
  'B brackets non JSON': n => 'Cookie: session=k7w2\x719z4b ' + '['.repeat(n),
  'B header per bracket': n => '[ Cookie: session=k7w2\x719z4b '.repeat(n / 28),
  'B many lines, spans of curl over lines': n => 'curl -b "session=k7w2\x719z4b" \\\n'.repeat(n / 30),
  'C one long text': n => all + '\\n'.repeat(n / 2),
  'C many mask runs with E000': n => '\ue000 xxxxxxxxabcdefghijkl0123 '.repeat(n / 27),
  'C many codes with E000': n => '\ue000 \x1b[31mabc\x1b[0m\n'.repeat(n / 15),
  'D key blanks': n => JSON.stringify({ ['a=' + ' '.repeat(n)]: 'v' }),
  'D key blanks x': n => JSON.stringify({ ['a=' + ' '.repeat(n) + 'x']: 'v' }),
  'D key signs': n => JSON.stringify({ ['a= \\[{ '.repeat(n / 7) + 'x']: 'v' }),
  'D key quotes': n => JSON.stringify({ [`a='b`.repeat(n / 4) + '"']: 'v' }),
  'D name blanks': n => JSON.stringify({ ['a' + ' '.repeat(n)]: 'v' }),
  'D sign quote blanks': n => JSON.stringify({ ['a= "' + ' '.repeat(n) + '=']: 'v' }),
}
const only = process.argv[2] ?? ''
const start = cpu()
for (const [n, f] of Object.entries(shapes)) for (const api of n.startsWith('C') ? ['redact'] : n.startsWith('D') ? ['redactJsonLine'] : ['redact', 'redactJsonLine']) {
  if (!n.startsWith(only) || cpu() - start > 50) continue
  const row: string[] = []
  for (const [w, p] of [['old', OLD], ['new', NEW]] as const) row.push(w + ' ' + [10000, 20000, 40000].map(k => { const t = f(k); let b = 1e9; for (let i = 0; i < 2; i++) { const a = cpu(); p[api]!(t); b = Math.min(b, cpu() - a); if (b > 2) break } return (b * 1000).toFixed(0) }).join('/'))
  console.log(`${n} [${api}] ms at 10K/20K/40K: ${row.join('  ')}`)
}
