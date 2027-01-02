// call forms with a bare beginning, a longer value, a code or a copy: what the new code shows and rc8 hides must be a bare beginning
const O = await import('/tmp/ssc-final44/core/patterns.ts'), N = await import('/tmp/ssc-final45/core/patterns.ts')
let s = 90210; const r = (n: number) => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s % n }, p = <T,>(a: T[]) => a[r(a.length)]!
const A = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789', sec = (n: number) => { let o = ''; for (let i = 0; i < n; i++) o += A[r(A.length)]; return o + '7Q' }
const B = ['sk-', 'gldt-', 'AKIA', 'ASIA', 'ghp_', 'hf_', 'GR1348941', 'glpat-', 'SG.', 'eyJ', 'xoxb-', '(?:glrtr-|glrt-)', 'AKIA|ASIA'], E = ['\x1b[0m', '\\u001b[1m', '\x1b[K', '']
let n = 0, differ = 0, shows = 0, broken = 0; const end = process.cpuUsage().user + 45e6
while (process.cpuUsage().user < end) {
  const S: string[] = []; let t = ''
  for (let k = 1 + r(3); k > 0; k--) {
    const x = sec(4 + r(12)); S.push(x); const q = p(["'", '"', '`'])
    const v = p([() => p(B), () => p(B) + x, () => x, () => p(B) + '|' + x, () => p(B) + p(E) + x, () => p(B) + ' ' + x, () => p(B) + q + '+' + q + x])()
    t += p(['setenv', 'f', 'rule', 'a.b', 'j']) + '(' + q + p(['deploy-token', 'API_KEY', 'password', 'secret', 'github_token']) + q + ', ' + q + v + p([q + ')', q + ')', '', q + ', password=' + x + ')', q + `, token="${x}")`]) + p([' ', '\n', '; ', ', '])
  }
  n++
  const j = JSON.stringify({ a: t, b: 1 })
  for (const [f, u] of [['redact', t], ['redactText', t], ['redactText', j], ['redactJsonLine', j]] as const) {
    const a = O[f](u).text as string, b = N[f](u).text as string
    if (a !== b) differ++
    if (S.some(x => !a.includes(x.slice(0, 5)) && b.includes(x.slice(0, 5)))) shows++
    if (u === j) try { JSON.parse(b) } catch { try { JSON.parse(a); broken++ } catch {} }
  }
}
console.log({ n, differ, shows, broken })
