import { S, FN, P, cpu, V } from './lib.ts'
const part = Number(process.argv[2] ?? 0), of = 3
const { MIX, WEAK, GH, NPM } = S as Record<string, string>, D = ['8261', '9374', '0529', '61738'].join(''), E = '\x1b', m = E + '[m'
const seq = (n: number, f: (i: number) => string) => { let o = ''; for (let i = 0; o.length < n; i++) o += f(i); return o }
const shapes: Record<string, (n: number) => string> = {
  'items one value': n => '[\n' + seq(n, () => `"DB_PASSWORD=${WEAK}",\n`),
  'items weak values all different + copies': n => '[\n' + seq(n, i => `"DB_PASSWORD=k${i}w",\n"use k${i}w"\n`),
  'items 9 long weak': n => '[\n' + seq(n, i => `"DB_PASSWORD=k7w${100000 + i}",\n"k7w${100000 + i}"\n`),
  'item with many quotes': n => `"API_KEY=a1${'"'.repeat(n)}`,
  'many quotes behind item': n => `"API_KEY=${MIX}",\n${'"'.repeat(n)}`,
  'cookie openers with numbers array': n => '[' + seq(n, () => `"Cookie: session=",${D},`) + '1]',
  'cookie openers with numbers objects': n => '[' + seq(n, i => `{"Cookie: session=":${D}${i}},`) + '1]',
  'cookie opener long number': n => `{"Cookie: session=":${'8'.repeat(n)}}`,
  'cookie opener many numbers': n => `["Cookie: session="${',12'.repeat(n / 3)}]`,
  'cookie opener brackets': n => `["Cookie: session=",${'['.repeat(n / 2)}${']'.repeat(n / 2)}]`,
  'cookie numbers nested': n => JSON.stringify({ a: '[' + seq(n, () => `"Cookie: session=",${D},`) + '1]' }),
  'cookie signs': n => `["Cookie: session=",1${'e-'.repeat(n / 2)}]`,
  'codes in words': n => seq(n, () => `ab${m}`),
  'codes in scheme letters': n => seq(n, () => `abcdefghi${m}`) + '://',
  'long scheme behind a code': n => `x${m}${'a'.repeat(n)}://u:p@h`,
  'many schemes 80': n => seq(n, () => `x${m}${'a'.repeat(80)}://`),
  'v040 mixed codes + tokens': n => seq(n, () => `${GH}${E}(B${NPM!.slice(0, 9)}${E}(B${NPM!.slice(9)} `),
  'broken links': n => seq(n, () => 'a\\u001b]8;;h\\u001b\\u001b'),
  'backslash runs': n => '\\u001b]' + seq(n, () => '\\\\\\u001b'),
  'strings with E000 E001': n => JSON.stringify(Array.from({ length: n / 12 }, () => '\ue000\ue001 a=b')),
  'pua lines codes': n => seq(n, () => `\ue000\ue001 ${m}abc\\n\n`),
}
const names = Object.keys(shapes).filter((_, i) => i % of === part), t0 = cpu()
for (const n of names) for (const f of ['redact', 'redactText']) {
  const row: string[] = []
  for (const v of ['BEFORE', 'NEW'] as V[]) row.push(v + ' ' + [16000, 32000, 64000, 128000].map(k => { if (cpu() - t0 > 110000) return '-'; const t = shapes[n]!(k); FN[f]!(v, t.slice(0, 2000)); const a = cpu(); FN[f]!(v, t); return (cpu() - a).toFixed(0) }).join('/'))
  console.log(`${n} [${f}] ms 16/32/64/128K: ${row.join('  ')}`)
}
