// the two patterns of D alone, then redactJsonLine at small sizes; and equality of the two patterns on every short key
import { NEW, OLD, cpu } from './lib.ts'
const oldRe = /(?<![A-Za-z0-9_.-])([A-Za-z0-9_.-]+)\s*[=:]\s*(?:[\x22\x27][^\x22\x27=:]*|[\s\x5c[{]*)$/
const newRe = /(?<![A-Za-z0-9_.-])([A-Za-z0-9_.-]+)\s*[=:](?:\s*[\x22\x27][^\x22\x27=:]*|[\s\x5c[{]*)$/
const A = ['a', ' ', '=', ':', '"', "'", '\\', '[', '{', '\n', 'x.', ',']
let n = 0, differ = 0
const walk = (s: string, d: number): void => { n++; if (oldRe.exec(s)?.[1] !== newRe.exec(s)?.[1]) differ++; if (d > 0) for (const c of A) walk(s + c, d - 1) }
walk('', 5)
console.log(`patterns compared on ${n} keys, differ ${differ}`)
const shapes: Record<string, (n: number) => string> = {
  'blanks x': n => 'a=' + ' '.repeat(n) + 'x', signs: n => 'a= \\[{ '.repeat(n / 7) + 'x', quotes: n => `a='b`.repeat(n / 4) + '"', 'name blanks': n => 'a' + ' '.repeat(n), 'quote blanks': n => 'a= "' + ' '.repeat(n) + '=', 'many names blanks': n => 'a '.repeat(n / 2) + '=', 'name': n => 'a'.repeat(n) + '!', 'dots': n => 'a.'.repeat(n / 2) + ' !',
}
const t0 = cpu()
for (const [k, f] of Object.entries(shapes)) {
  const row = (g: (s: string) => unknown, sizes: number[]) => sizes.map(z => { const s = f(z); const a = cpu(); g(s); const ms = ((cpu() - a) * 1000).toFixed(0); return ms }).join('/')
  console.log(k, 'pattern ms at 5K/10K/20K: old', row(s => oldRe.exec(s), [5000, 10000, 20000]), 'new', row(s => newRe.exec(s), [5000, 10000, 20000]))
  if (cpu() - t0 < 40) console.log(k, 'redactJsonLine ms at 1K/2K/4K: old', row(s => OLD.redactJsonLine!(JSON.stringify({ [s]: 'v' })), [1000, 2000, 4000]), 'new', row(s => NEW.redactJsonLine!(JSON.stringify({ [s]: 'v' })), [1000, 2000, 4000]))
}
