// CPU time NEW against RC8 on long inputs that reach the changed lines. Each version in turn, best of 3, two sizes.
import { S, P, cpu } from './lib.ts'
const N = 'DB_' + ['PASS', 'WORD'].join(''), an = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
let s = 5; const r = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s >> 8 }
const tok = (n = 16) => Array.from({ length: n }, () => an[r() % an.length]).join('') + '7a'
const rep = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join('')
const shapes: Record<string, (n: number) => string> = {
  distinctLines: n => rep(n, () => `sshpass -p ${N}=${tok()} ssh h\n`),
  distinctOneLine: n => rep(n, () => `sshpass -p ${N}=${tok()} ssh h; `),
  sameValue: n => rep(n, () => `sshpass -p ${N}=${S.HEX} ssh h; use ${S.HEX}\n`),
  jsonLines: n => rep(n, () => { const t = tok(); return JSON.stringify({ c: `sshpass -p ${N}=${t} ssh h`, o: `x\n${t} "y"` }) + '\n' }),
  numbers: n => `sshpass -p ${N}=["password=",` + rep(n * 3, i => `${10000 + i},`) + '"x"]',
  numberString: n => `sshpass -p ${N}="` + '9'.repeat(n * 40) + 'e"',
  longValue: n => `sshpass -p ${N}=` + 'a1'.repeat(n * 20) + ' h',
  wordChars: n => `sshpass -p ${N}="` + 'a1_'.repeat(n * 13) + '-" h',
  manyInOne: n => `sshpass -p "` + rep(n, () => `${N}=${tok()};`) + '" h',
  mysqlFlags: n => 'mysql ' + rep(n, () => `--password=${N}=${tok()} `),
  prefix: n => rep(n, i => `sshpass -p ${N}=SameHeadOfAll12${i}x h\n`) + rep(n, i => `SameHeadOfAll12${i}y `),
}
const names = process.argv[3] ? process.argv[3].split(',') : Object.keys(shapes), until = Date.now() + Number(process.argv[2]) * 1000
for (const n of names) for (const size of [5000, 20000]) {
  const t = shapes[n]!(size), best: Record<string, number> = {}
  for (const f of ['redact', 'redactText']) { for (let k = 0; k < 3; k++) for (const v of ['RC8', 'NEW'] as const) { if (Date.now() > until) break; const a = cpu(); P[v][f](t); const d = cpu() - a; best[f + v] = Math.min(best[f + v] ?? 1e9, d) } }
  console.log(n, size, t.length, Object.entries(best).map(([k, d]) => `${k}=${d.toFixed(0)}ms`).join(' '))
}
if (Date.now() > until) console.log('TIME UP')
