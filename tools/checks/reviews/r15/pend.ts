import { FN, VS, j, tk, ak, rnd, pick, seed, cpu, show, chance } from './lib.ts'
seed(77); const v = j('7m4Xv9!Tz2', 'Lp7Rc8Wd3'), B = '\\', until = Date.now() + 35000, LE = ['', '\n', '\r', '\r\n', '\u2028', '\u2029', '\u2028x', '\n"b":"c"', '\u2029"' + tk + '":"' + v + '"']
let n = 0, diff = 0
while (Date.now() < until) {
  let t = pick(['', '{', B, 'x ', '{"a":1,'])
  for (let m = 1 + rnd(3); m > 0; m--) { const e = pick(['', '', '', B, B + B + B]); t += `${e}"${pick([tk, ak, 'note', 'x', 'STORAGE_KEY'])}${e}"${pick([':', ': ', ' :\n'])}${e}"`; for (let k = rnd(7); k > 0; k--) t += pick([v, v.slice(0, 7), 'ab', B, B + B, B.repeat(3), B + '"', B + 'n', '"', ' ', B + 'u2028', '\u2028', B + '\u2028', E(), ',']); t += B.repeat(rnd(6)) + pick([...LE, e + '"', e + '"}', e + '",']) }
  for (const f of ['redact', 'redactText']) { n++; if (FN[f]!('NEW', t) !== FN[f]!('RC9', t)) { diff++; if (diff < 6) console.log(show(f, t, [v])) } }
}
function E() { return pick(['\x1b[0m', B + 'e[m', '']) }
console.log('random texts', n, 'differences NEW/RC9', diff)
// the two regular expressions alone, with a small bound, where every number of pairs around it is reached
const RE = (tail: string, bound: number) => new RegExp(String.raw`()"([A-Za-z0-9_.-]+)\1"(\s*:\s*)\1"([^"\\\r\n]*(?:\\.[^"\\\r\n]*){0,${bound}})(\1"|${tail}$)`, 'gm')
let rn = 0, over = 0, under = 0; const A = [B, B, B, 'a', '"', '\n', '\u2028', '\r']
for (let len = 0; len <= 7; len++) for (let c = 0; c < A.length ** len; c++) { let q = c, s = ''; for (let i = 0; i < len; i++) { s += A[q % A.length]; q = Math.floor(q / A.length) } const t = '"k":"' + s; for (const b of [2, 9]) { rn++; const x = [...t.matchAll(RE(String.raw`\\?`, b))].map(m => m[4] + '|' + m[5]).join(), y = [...t.matchAll(RE(String.raw`\\*`, b))].map(m => m[4] + '|' + m[5]).join(); if (x !== y) b === 2 ? over++ : under++ } if (Date.now() > until + 12000) { len = 99; break } }
console.log('regex pairs', rn, 'different with bound 2 (value over it)', over, 'with bound 9 (value under it)', under)
