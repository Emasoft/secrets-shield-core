// The value of a tool password behind a name, with signs at its ends and lengths around the limit for copies: what rc10 (NEW) shows that rc9 (BASE) hides, and the other way round.
import { FN, type V } from './lib.ts'
const J = JSON.stringify, N = ['DB', 'PASSWORD'].join('_'), an = 'k7W2q9Z4bX8m3Vd5Rt6Yh', until = Date.now() + 100000
const tools = ['sshpass -p ', 'docker login -p '], wraps: Array<[string, string]> = [["'", "\"'"], ["'\"", "'"], ["\\'", "\\'"], ['\\"', '\\"'], ["'", "\"}'"], ['"', '"'], ['', ''], ["'", ",'"], ["'", ";'"], ['"', '\x1b[0m"'], ["'", "\\'"], ["'(", ")'"], ['`', '`']]
let n = 0; const seen = new Map<string, { c: number; ex: string }>()
const add = (k: string, ex: string) => { const s = seen.get(k); if (s) s.c++; else seen.set(k, { c: 1, ex }) }
outer: for (const len of process.argv[2]!.split(',').map(Number)) for (const kind of ['mix', 'letters', 'digits']) { const v = kind === 'mix' ? an.slice(0, len) : kind === 'letters' ? 'GhTrWqPlMzNbVkXsJd'.slice(0, len) : '826193740526418372'.slice(0, len)
  for (const t of tools) for (const [a, b] of wraps) for (const tail of ['', '"', '\\', "'", '"}', ',', ';', ')', '\\"']) for (const js of [0, 1, 2]) { if (Date.now() > until) break outer
    const cmd = `${t}${N}=${a}${v}${b} h`, copy = `see ${v}${tail} end`, x = js === 0 ? `${cmd}\n${copy}` : js === 1 ? J({ a: cmd, b: copy }) : J({ a: cmd, b: J({ q: copy }) }); n++
    for (const f of ['redact', 'redactText', 'redactJsonLine', 'redactDeep']) { const c = (w: V) => FN[f]!(w, x).s.split(v).length - 1, [nw, bs, old] = [c('NEW'), n === 5 && process.argv[3] === 'BASE' ? -1 : c('BASE'), n === 5 && process.argv[3] === 'V040' ? -1 : c('V040')]; if (nw > bs) add(`MORE than rc9: ${kind} ${len} wrap ${a}..${b} tail ${tail || '-'} js${js}`, `${f} rc10 ${nw} rc9 ${bs} v0.4.0 ${old}`); else if (nw < bs) add('fewer than rc9', f); if (nw > old) add(`MORE than v0.4.0: ${kind} ${len} wrap ${a}..${b} tail ${tail || '-'} js${js}`, `${f} new ${nw} rc9 ${bs} v0.4.0 ${old}`) } } }
console.log('texts', n, 'lengths', process.argv[2], Date.now() > until ? 'STOPPED EARLY' : 'complete'); for (const [k, s] of seen) console.log(s.c, JSON.stringify(k), s.ex)
