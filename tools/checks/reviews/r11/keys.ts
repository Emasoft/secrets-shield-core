import { S, P, VS, pick, rnd, setSeed, leak, mask, cpu, type V } from '../r10/lib.ts'
setSeed(4242); const until = Date.now() + 50000, seen = new Map<string, number>(); let n = 0
const out = (v: V, x: unknown) => { try { return JSON.stringify(P[v].redactDeep(x).value) } catch { return 'THROW' } }
const line = (v: V, t: string) => { try { return P[v].redactJsonLine(t).text as string } catch { return 'THROW' } }
while (Date.now() < until) {
  n++
  let k = ''; for (let i = 1 + rnd(6); i > 0; i--) k += pick(['password', 'TOKEN', 'export ', '=', ':', ' ', '"', "'", '\\', '[', '{', 'Jwt', 'Secret', 'a', '\n', '\t', '--', '\\"', '= "', ': [{', 'curl -u me:', '\x1b[m', '\\u001b[0m', '日'])
  const v = S[pick(['MIX', 'WEAK', 'DIG', 'PUN', 'GH', 'LET', 'SLUG', 'HEX'])]!, val = pick<unknown>([v, v, 'use ' + v, Number('8261937'), [v], v + '\x1b[m', JSON.stringify({ q: v })]), x = { [k]: val, id: 7 }, t = JSON.stringify(x)
  const nd = out('NEW', x), nl = line('NEW', t)
  for (const o of ['V040', 'RC8', 'BEFORE'] as const) for (const [f, a, b] of [['deep', out(o, x), nd], ['line', line(o, t), nl]] as const) {
    if (a === 'THROW') continue
    const w = b === 'THROW' ? 'throws' : leak(a, b) ? 'leak' : ''
    if (!w) continue
    const q = `${f} ${w} ${o}`, c = (seen.get(q) ?? 0) + 1; seen.set(q, c)
    if (c <= 5) console.log(q, '\n  in  ', mask(t), '\n  old ', mask(a), '\n  new ', mask(b))
  }
}
console.log(n, 'keys', JSON.stringify([...seen]))
for (const [nm, g] of Object.entries({ spaces: (z: number) => 'a=' + ' '.repeat(z) + 'x', eq: (z: number) => 'a= "'.repeat(z / 4), names: (z: number) => 'a'.repeat(z), br: (z: number) => 'a=' + '[{ '.repeat(z / 3) + 'x', aeq: (z: number) => 'a ='.repeat(z / 3), sp2: (z: number) => 'a ' + ' '.repeat(z) + 'x' }))
  for (const v of ['RC8', 'NEW'] as const) { const r: number[] = []; for (const z of [32768, 65536, 131072, 262144]) { const x = { [g(z)]: S.MIX }, c = cpu(); out(v, x); const d = cpu() - c; r.push(Math.round(d)); if (d > 4000) break } console.log(nm, v, r.join(' ')) }
