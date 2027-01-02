const S = process.argv[2]!, j = (...a: string[]) => a.join(''); let s = 777; const r = (n: number) => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s % n }
const A = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789', sec = (n: number) => { let o = ''; for (let i = 0; i < n; i++) o += A[r(A.length)]; return o + '7Q' }
const card = j('4111', '1111', '1111', '1111'), mail = j('joe.doe', '@', 'acmewidgets.com'), home = '/Users/bobby', M = '[REDACTED CARD]'
const P = [() => 'password=' + sec(12), () => `token="${sec(10)}"`, () => j('gh', 'p_') + sec(34), () => card, () => mail, () => home + '/x', () => '\n', () => '\t', () => ' ', () => '"', () => 'Cookie: a=' + sec(8) + '; ', () => 'https://u:' + sec(9) + '@h/p', () => 'word', () => M, () => '\\n', () => "curl -b 's=" + sec(9) + "'", () => 'password=', () => '\x1b[0m']
const make = () => { const v = () => { let t = ''; for (let i = 1 + r(6); i; i--) t += P[r(P.length)]!(); return t }; return { msg: v(), password: v(), n: { token: v(), list: [v(), 7, null] } } }
const PM = await import(S + '/core/patterns.ts'), PL = await import(S + '/core/pipeline.ts')
const throws: Record<string, number> = {}; const bad: string[] = []
const isJ = (t: string) => { try { JSON.parse(t); return true } catch { return false } }
// the same steps as the bridge operation jsonl with passes
const one1 = (t: string, passes: string[]) => { try { const line = PM.redactJsonLine(t).text, rest = (v: string) => PL.redactAll(v, [home], new Set(passes)).text; return isJ(t) ? PM.mapJsonLineStrings(line, rest) : rest(line) } catch (e) { const k = String((e as Error).message); throws[k] = (throws[k] ?? 0) + 1; bad.push(t); return '' } }
const docs = Array.from({ length: 1500 }, make), q = (ts: string[], passes: string[]) => ts.map(t => one1(t, passes))
for (const pretty of [false, true]) {
  const src = docs.map(d => JSON.stringify(d, null, pretty ? 2 : 0)), one = q(src, ['cards', 'email', 'home'])
  let x = q(src, ['cards']); const first = x; x = q(x, ['email']); x = q(x, ['home']); const again = q(q(first, ['cards']), ['cards'])
  const parse = (t: string) => { try { JSON.parse(t); return true } catch { return false } }
  console.log(pretty ? 'pretty' : 'line', { docs: src.length, brokenJson: x.filter(t => !parse(t)).length, threeCallsDifferFromOne: x.filter((t, i) => t !== one[i]).length, secretsPassSecondRunDiffers: again.filter((t, i) => t !== first[i]).length, cardLeft: x.filter(t => t.includes(card)).length, mailLeft: x.filter(t => t.includes(mail)).length, homeLeft: x.filter(t => t.includes(home)).length, layoutLost: x.filter((t, i) => t.split('\n').length !== src[i]!.split('\n').length).length })
}

console.log('threw', throws); const b = [...new Set(bad)].filter(Boolean).sort((a, c) => a.length - c.length)[0]
if (b) console.log([...b.replace(/[A-Za-z0-9]{9,}7Q/g, '<S>')].join('\u200b'))
