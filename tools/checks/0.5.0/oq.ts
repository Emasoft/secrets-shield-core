// against the frozen copy without the change: nothing newly visible; which documents break
const O = await import('/tmp/ssc-final46/core/patterns.ts'), N = await import('/REPO/.claude/worktrees/v050/core/patterns.ts')
let s = Number(process.argv[2]); const r = (n: number) => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s % n }
const A = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789', sec = (n: number) => { let o = ''; for (let i = 0; i < n; i++) o += A[r(A.length)]; return o }
const X = ['"', "'", '\\', '\n', '\t', ' ', ',', ';', '=', ': ', '# x', 'a b', '\x1b[0m', 'https://u:']
let n = 0, d = 0, shows = 0, bo = 0, bn = 0, ro = 0, rn = 0, worse = 0; const end = process.cpuUsage().user + 20e6
while (process.cpuUsage().user < end) { const S: string[] = []; const item = () => { const v = sec(4 + r(14)) + (r(4) ? '7' : ''); S.push(v); return (r(3) ? '' : X[r(X.length)]!) + ['password=', 'API_KEY=', 'token: ', 'STORAGE_KEY=', 'x=', '--password='][r(6)]! + (r(3) ? '' : X[r(X.length)]!) + v + (r(2) ? '' : X[r(X.length)]!) + (r(4) ? '' : sec(3)) }
  const doc = r(2) ? [item(), item(), 7] : { Env: [item(), item()], a: item() }; const plain = r(5) === 0, t = plain ? `  "${item()}",\n'${item()}'\n` : JSON.stringify(doc, null, 2); n++
  const ok = (z: string) => { try { JSON.parse(z); return true } catch { return false } }
  for (const f of ['redact', 'redactText', 'redactJsonLine'] as const) { let a: string | undefined, b: string | undefined; try { a = O[f](t).text } catch { ro++ } try { b = N[f](t).text } catch { rn++ } if (a !== b) d++; if (a !== undefined && b !== undefined) { if (S.some(v => !a!.includes(v) && b!.includes(v))) shows++; if (!plain) { if (!ok(a)) bo++; if (!ok(b)) bn++; if (ok(a) && !ok(b)) worse++ } } } }
console.log({ n, differ: d, shows, brokenBefore: bo, brokenNow: bn, newlyBroken: worse, refusedBefore: ro, refusedNow: rn })
