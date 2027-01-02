import { P, VS, j, tk, ak, cpu } from './lib.ts'
const v = j('7m4Xv9!Tz2', 'Lp7Rc8Wd3'), B = '\\', N = 49152, until = Date.now() + 55000
const units: Record<string, string> = { bs: B + B, q: B + '"', n: B + 'n', mix: 'a' + B + B + 'b' + B + '"' }
for (const name of process.argv[2] ? ['note'] : [ak, 'note']) for (const [u, x] of Object.entries(units)) for (const d of [-1, 0, 1, 9]) for (const end of ['"}', '', B, B + '\n{"' + tk + '":"' + v + '"}', '\u2028', B + '\u2028' + v, B + B + B + '\n']) {
  if (Date.now() > until) { console.log('cut at', name, u, d); process.exit() }
  const t = `{"${name}":"${v}` + x.repeat(N + d) + end
  if (name === 'note' && u !== 'q' && u !== 'n' && d > 0 && end !== '"}') { const o = P.NEW.redact(t).text; const w = P.V040; console.log('NEW only (RC9 is slow)', name, u, d, JSON.stringify(end).slice(0, 8), 'unchanged', o === t, 'second hidden', !o.slice(v.length + 20).includes(v)); continue }
  if (process.argv[2] && u === 'bs') continue
  const [a, b] = [P.NEW.redact(t), P.RC9.redact(t)]
  if (a.text !== b.text || JSON.stringify(a.hits) !== JSON.stringify(b.hits)) console.log('DIFF', name, u, d, JSON.stringify(end).slice(0, 8), a.text.length, b.text.length, a.text.includes(v), b.text.includes(v))
  else console.log('same', name, u, d)
}
