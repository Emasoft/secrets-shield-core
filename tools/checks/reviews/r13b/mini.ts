import { NEW, OLD, V040, NOB } from './lib'
const p = (a: string, b: string, c: string) => a + b + c
const [a, b, c, d, e] = [p('Qab', 'cd7efG', 'hijkz3'), p('Kd8s', 'R3nY6', 'bHj5'), p('Wm4t', 'G8pL2', 'xQ9e'), p('Zq7k', 'P2mX9', 'vLt4'), p('Hc5v', 'B7rJ3', 'nUf6')]
const vs = [['NEW', NEW], ['noB', NOB], ['OLD', OLD], ['V040', V040]] as const
// 1.5: does the shown secret depend on each piece?
for (const [name, t] of Object.entries({
  full: `Bearer "${a}"<password>${b}</password><b>token:\n{"m":"<!--<<<password=${b}curl -u me:${a}--token=\\"${c}\\"-e DB_PASSWORD=${d}--token=\\"${e}\\""}`,
  noTail: `Bearer "${a}"\n{"m":"<password=${b}curl -u me:${a}--token=\\"${c}\\""}`,
  alone: `{"m":"<password=${b}curl -u me:${a}--token=\\"${c}\\""}`,
  oneSecret: `{"m":"<password=${b}curl -u me:${c}"}`,
  blankFirst: `{"m":"x <password=${b}curl -u me:${a} -H \\"token: ${c}\\""}`,
  htmlB: `<b>password=${b}</b>\n{"m":"<password=${b}curl -u me:${a}--token=\\"${c}\\""}`,
  xmlKnown: `<password>${b}</password>\n{"m":"<password=${b}curl -u me:${c}"}`,
  xmlKnownRedact: `<password>${b}</password> <password=${b}curl -u me:${c}`,
})) for (const fn of ['redact', 'redactText']) console.log('1.5', name, fn, vs.map(([n, L]) => `${n}:${(L as any)[fn](t).text.includes(c) ? 'SHOWS' : 'hides'}`).join(' '))
const esc = '\\u001b[0m'
for (const [name, t] of Object.entries({
  full: `["f(\\"password\\", \\"${a}\\")>=xs.token=\\\\\\"${b}\\\\\\"\\"token\\": \\"${a}\\"<< \\\\\\"-e DB_PASSWORD=${c}","=>password=${d}${esc}https://u:${e}@h.example/p"]`,
  two: `[">=xs.token=\\\\\\"${b}\\\\\\"","=>password=${d}${esc}https://u:${e}@h.example/p"]`,
  one: `["=>password=${d}${esc}https://u:${e}@h.example/p"]`,
  short: `>password=${d}${esc}https://u:${e}@h/p`,
})) console.log('6.1', name, vs.map(([n, L]) => { const g = (x: string) => { const y = (L as any).redactAnsi(x); return typeof y === 'string' ? y : y.text }; const o = g(t), w = g(o); return `${n}: stars ${o.split('*').length - 1}/${t.length} then ${w.split('*').length - 1} stable=${o === w}` }).join(' | '))
