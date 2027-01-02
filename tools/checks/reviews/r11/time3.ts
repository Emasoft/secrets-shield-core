import { P, A, cpu, S } from '../r10/lib.ts'
const E = '\x1b', b = '\\', g = S.GH!, rep = (s: string, n: number) => s.repeat(Math.ceil(n / s.length)).slice(0, n)
const K: Record<string, (n: number) => string> = {
  marks: n => rep(`${g}${E}(B${g.slice(0, 9)}${E}(B${g.slice(9)} [JANITOR-REDACTED:` + `github]${E}[m`, n),
  parts: n => rep(`a${E}[mdb_${E}[mpassw\x6frd=x1y2z3w4${E}[mhttps:\/\/u:q9w8e7r6@h`, n),
  dense: n => rep(`a${E}[m`, n), schemes: n => rep(`${E}[m${'a'.repeat(90)}`, n),
  bs: n => '\\e]8;;h' + b.repeat(n), escs: n => '\\e]8;;h' + rep('\\e', n), escs16: n => rep(b.repeat(16) + 'u001b', n), links: n => rep('\\e]8;;h\\e\\e', n), linkesc: n => rep('\\e]8;;h\\e\\e[0m\\e]', n), linkbs: n => rep(`\\e]8;;h\\e${b.repeat(33)}`, n),
  nums: n => `["password=",${rep('12345678,', n)}1,"y"]`, digits: n => `["password=",${rep('1', n)},"y"]`, digitsbad: n => `["password=",${rep('1', n)}x,"y"]`, numnames: n => `[${rep('"password=",12345678,', n)}1,"y"]`.replace(/"[^"]*,1,"y"\]$/, '"z",1,"y"]'), spaces: n => `["password=",${rep(' ', n)}1234,"y"]`, eee: n => `["password=",${rep('1e+-.', n)},"y"]`,
}
const only = process.argv[2]!.split(',')
for (const k of only) for (const f of (process.argv[3] ?? 'redact,redactText,redactAnsi').split(',')) {
  const row: Record<string, number[]> = { RC8: [], NEW: [] }
  for (const v of ['RC8', 'NEW'] as const) for (const n of [8192, 16384, 32768, 65536, 131072, 262144, 524288]) { const t = K[k]!(n), c = cpu(); try { (f === 'redactAnsi' ? A[v] : P[v])[f](t) } catch { } const d = cpu() - c; row[v]!.push(Math.round(d)); if (d > 2500) break }
  console.log(k.padEnd(10), f.padEnd(11), 'RC8', row.RC8!.join(' '), '| NEW', row.NEW!.join(' '))
}
