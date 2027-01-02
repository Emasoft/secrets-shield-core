// values that propagates() refuses alone and takes with a quote beside them; copies with the same quote. Cells: copies of the value still visible (first one / copy)
import { FN, VS, j, PW, TK, mask, type V } from './lib.ts'
const S: Record<string, string> = {
  digitsLetters9: j('7k2w9', 'Qz4b'), identifier: j('Qm4Xv9Tz2L', 'p7Rc8Wd3'), letters16: j('GhTrWqPl', 'MzNbVkXs'), slashB64: j('/Qm4Xv9Tz2', 'Lp7Rc8Wd3=='), slashPlain: j('ab3/Qm', 'nmlk2jhg'), slashNoDigit: j('Abcd/Efgh', 'IjklMnop+'),
  slug: j('marble-otter', '-canyon-hut'), email: j('jo3hn.Xk29', '@exam.com'), hostPort: j('Kx7wq2-m9', '.r4:5432'), dotted: j('qm4xv9.tz2l', '.p7rcwd'), dottedIds: j('Qm4xv9.Tz2l', '.P7rcwd'), url: j('ht', 'tps://a.io/Qm4Xv9'), digits16: j('47182093', '60528841'), list: j('47182093', ',60528841'), listColon: j('47182093', ':60528841'), float: j('-0.77152', '03012345'), strong: j('7m4Xv9!Tz2', 'Lp7Rc8Wd3'),
}
const tools = [`sshpass -p DB_${PW}=`, `curl -u me:DB_${PW}=`, `docker login -p ${TK}=`, `mysql -pDB_${PW}=`]
const forms: Record<string, [(v: string) => string, (v: string) => string]> = {
  'behind "': [v => `'${v}"'`, v => `${v}"`], 'front "': [v => `'"${v}'`, v => `"${v}`], "behind '": [v => `"${v}'"`, v => `${v}'`], "front '": [v => `"'${v}"`, v => `'${v}`],
  'written "': [v => `'${v}\\"'`, v => `${v}\\"`], 'backslash': [v => `"${v}\\"`, v => `${v}\\`], 'both "': [v => `'"${v}"'`, v => `"${v}"`],
}
const wraps: Record<string, [string, (c: string, d: string) => string]> = {
  'redact plain': ['redact', (c, d) => c + '\nsee ' + d + ' end'], 'redactText line': ['redactText', (c, d) => JSON.stringify({ a: c, b: 'see ' + d + ' end' })], 'redactText line, copy first': ['redactText', (c, d) => JSON.stringify({ b: 'see ' + d + ' end', a: c })],
  'redactJsonLine': ['redactJsonLine', (c, d) => JSON.stringify({ a: c, b: 'see ' + d + ' end' })], 'redactDeep': ['redactDeep', (c, d) => JSON.stringify({ a: c, b: 'see ' + d + ' end' })], 'redactText inner doc': ['redactText', (c, d) => JSON.stringify({ a: c, b: JSON.stringify({ q: 'see ' + d }) })],
}
let runs = 0; const out = new Map<string, Set<string>>()
for (const [sn, v] of Object.entries(S)) for (const t of tools) for (const [fn, [a, b]] of Object.entries(forms)) for (const [wn, [f, w]] of Object.entries(wraps)) for (const tail of [' h', '']) {
  const text = w(t + a(v) + tail, b(v)), n = Object.fromEntries(VS.map(x => { const o = FN[f]!(x, text)!; return [x, o === null ? 'X' : o.split(v).length - 1] })) as Record<V, any>; runs++
  if (n.NEW > n.RC9 || n.NEW > n.V040) { const k = `${n.NEW > n.V040 && n.NEW > n.RC9 ? 'LEAK   ' : n.NEW > n.V040 ? 'as-RC9 ' : 'RC9only'} NEW ${n.NEW} RC9 ${n.RC9} RC8 ${n.RC8} V040 ${n.V040} | ${sn} | ${fn} | ${wn}`; if (!out.has(k)) out.set(k, new Set()); out.get(k)!.add(t.split(' ')[0]! + (tail ? '' : '$')) }
}
console.log('runs', runs); for (const [k, s] of [...out].sort()) console.log(k, '|', [...s].join(' ').replaceAll('sshpass', 'ssh_pass'))
