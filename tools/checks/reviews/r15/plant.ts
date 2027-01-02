// proves that judge() compares with every reference: a planted fault in one version at a time must be reported
import { P, judge, j, PW, VS } from './lib.ts'
const v = j('7m4Xv9Tz2L', 'p7Rc8Wd3'), t = `sshpass -p DB_${PW}=${v} h\n{"id":"${v}"}`, F = ['redact']
const real = Object.fromEntries(VS.map(x => [x, P[x]])) as any
const M: string = real.NEW.redact(t).text.match(/"(\[[A-Z-]+:[a-z]+\])"/)[1]
const set = (x: string, f: (o: string) => string) => { P[x as 'NEW'] = { ...real[x], redact: (q: string) => ({ text: f(real[x].redact(q).text) }) } }, reset = () => VS.forEach(x => { P[x] = real[x] })
const say = (k: string) => { console.log(k.padEnd(30), judge(t, [v], F).join() || '-'); reset() }
const showIt = (o: string) => o.replace(`"${M}"`, `"${v}"`)
say('clean')
set('NEW', showIt); say('all refs hide')
for (const x of ['RC9', 'V040']) { set('NEW', showIt); set(x === 'RC9' ? 'V040' : 'RC9', showIt); say(x === 'RC9' ? 'V040 shows too' : 'RC9 shows too (reported if NEW!=RC9)') }
set('NEW', showIt); set('RC9', o => showIt(o) + ' '); say('only V040 hides, NEW!=RC9')
set('NEW', o => o.replace(`"${M}"`, M)); say('NEW breaks the document')
set('NEW', o => o.replace('"id"', M)); set('RC9', o => o.replace(`"${M}"`, M)); say('RC9 breaks too')
set('NEW', () => { throw 1 }); say('NEW throws')
console.log('distinct modules', new Set(VS.map(x => P[x].redact)).size)
