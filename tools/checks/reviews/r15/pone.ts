// one text over the real bound, redact of NEW against RC9 to its end. argv: unit(bs|mix|n) name(note|key) end-number
import { P, j, tk, ak, cpu } from './lib.ts'
const v = j('7m4Xv9!Tz2', 'Lp7Rc8Wd3'), B = '\\', [, , u, nm, e] = process.argv as string[]
const x = { bs: B + B, mix: 'a' + B + B + 'b' + B + '"', n: B + 'n' }[u!]!, end = ['"}', '', B, B + '\n{"' + tk + '":"' + v + '"}', '\u2028', B + '\u2028' + v, B + B + B + '\n'][Number(e)]!
const t = `{"${nm === 'key' ? ak : 'note'}":"${v}` + x.repeat(49153) + end
let a: any, b: any; const ca = cpu(() => { a = P.NEW.redact(t) }), cb = cpu(() => { b = P.RC9.redact(t) })
console.log(u, nm, 'end', e, a.text === b.text && JSON.stringify(a.hits) === JSON.stringify(b.hits) ? 'same' : 'DIFF', 'cpu ms NEW', ca.toFixed(0), 'RC9', cb.toFixed(0))
