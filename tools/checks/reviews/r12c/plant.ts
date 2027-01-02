// Does judge() of fuzz2.ts and codes.ts see a difference to each reference? One version after the other gets a function that shows nothing.
import { judge, P, S } from './lib.ts'
const t = 'x ' + ['pass', 'word'].join('') + '=' + S.MIX + ' y ' + S.LET, real = { ...P } as any
for (const v of ['V040', 'RC8', 'BASE'] as const) { P[v] = { ...real[v], redact: () => ({ text: 'x', hits: {} }) }; console.log(v, judge(t, ['redact'])); P[v] = real[v] }
console.log('none', judge(t, ['redact']))
