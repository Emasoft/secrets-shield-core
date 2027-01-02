// the shapes with the largest factor, alone, versions in turn, median of 7
import { P, j, PW, cpu } from './lib.ts'
const v = (i: number) => j('7m4Xv9', '!Tz2') + i.toString(36).padStart(6, 'q'), E = '\x1b', c = `sshpass -p DB_${PW}=`
const S: Record<string, (n: number) => string> = { oneLine: n => Array.from({ length: n }, (_, i) => `${c}'${v(i)}${E}[0m' h`).join('; '), escBytes: n => `${c}'${v(1)}` + E.repeat(n * 20) + `' h`, openLinks: n => `${c}'${v(1)}` + (E + ']8;;').repeat(n * 5) + `' h` }
const med = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1]!
for (const [k, g] of Object.entries(S)) for (const n of [500, 1000, 2000]) { const t = g(n), a: number[] = [], b: number[] = []; for (let i = 0; i < 7; i++) { a.push(cpu(() => P.NEW.redact(t))); b.push(cpu(() => P.RC9.redact(t))) } const [x, y] = [med(a), med(b)]; console.log(k, t.length, 'NEW', x.toFixed(1), 'RC9', y.toFixed(1), 'factor', (x / y).toFixed(2)) }
