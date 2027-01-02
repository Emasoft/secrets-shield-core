const N = await import(process.env.VERSIONS + '/r09new/core/patterns.ts')
const O = await import(process.env.VERSIONS + '/r09old/core/patterns.ts')
const { redactAnsi: NA } = await import(process.env.VERSIONS + '/r09new/core/ansi.ts')
const { redactAnsi: OA } = await import(process.env.VERSIONS + '/r09old/core/ansi.ts')
export { N, O }
let seed = 1
export const setSeed = (n: number) => { seed = n }
export const rnd = (n: number) => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return Math.floor((seed / 4294967296) * n) }
export const pick = <T>(a: readonly T[]): T => a[rnd(a.length)]!
const j = (...p: string[]) => p.join('')
// name -> secret, built from pieces
export const S: Record<string, string> = {
  MIX: j('Qm4Xv9', 'Tz2Lp7', 'Rc8Wd3'), HEX: j('7c1e9a4f2b8d6035', 'ae17c94b2f60d8a3'), NINE: j('k7w', '2q9', 'z4b'),
  SLUG: j('marble', '-otter-', 'canyon'), LET: j('GhTrWq', 'PlMzNb', 'VkXsJd'), DIG: j('8261', '9374', '052'), DOT: j('kestrel', '.', 'lantern', '.', 'quartz'),
  B64: j('Zq8Yt5Rw2E', 'u7Io9Pa4Sd', '6Fg1Hj3Kl0', 'Xc5Vb8Nm2Q', 'a7=='), TOK: j('gh', 'p_', 'aB3dE5fG7h', 'J9kL1mN3pQ', '5rS7tU9vW1', 'xY3zA5'), PUN: j('uV4&nB', '7,kP2', '#mD9'),
}
export type Out = { s: string; err: boolean }
const run = (f: () => unknown): Out => { try { const r = f(); return { s: typeof r === 'string' ? r : JSON.stringify(r), err: false } } catch (e) { return { s: '', err: true } } }
type P = typeof N
const via = (p: P, a: typeof NA): Record<string, (t: string) => Out> => ({
  redact: t => run(() => p.redact(t).text), redactText: t => run(() => p.redactText(t).text), redactJsonLine: t => run(() => p.redactJsonLine(t).text),
  redactDeep: t => { let v: unknown = { a: t, b: ['x', t] }; try { v = JSON.parse(t) } catch {} return run(() => p.redactDeep(v).value) },
  redactBlocks: t => run(() => p.redactBlocks([{ type: 'text', text: t }, { type: 'tool_result', content: t.split('\n')[0]! }]).content),
  redactAnsi: t => run(() => a(t).text),
})
export const NEW = via(N, NA), OLD = via(O as unknown as P, OA)
const num = (hay: string, n: string) => hay.split(n).length - 1
/** windows of 7 of a secret that show more often in b (new) than in a (old) */
export function leaks(a: string, b: string): string | undefined {
  for (const [k, s] of Object.entries(S)) for (let i = 0; i + 7 <= s.length; i++) { const w = s.slice(i, i + 7); if (num(b, w) > num(a, w)) return k }
  return undefined
}
export const isDoc = (t: string) => { try { return typeof JSON.parse(t) === 'object' } catch { return false } }
const allJson = (t: string) => t.split('\n').map(isDoc)
export function judge(t: string): string[] {
  const out: string[] = []
  const base = isDoc(t), lines = allJson(t)
  for (const k of Object.keys(NEW)) {
    const n = NEW[k]!(t), o = OLD[k]!(t)
    if (n.err && !o.err) out.push(k + ':throws')
    if (n.err || o.err || n.s === o.s) continue
    const l = leaks(o.s, n.s)
    if (l !== undefined) out.push(`${k}:leak:${l}`)
    if (k !== 'redactDeep' && k !== 'redactBlocks') {
      if (base && isDoc(o.s) && !isDoc(n.s)) out.push(k + ':json')
      const ol = allJson(o.s), nl = allJson(n.s)
      if (ol.length === lines.length && nl.length === lines.length && lines.some((x, i) => x && ol[i] && !nl[i])) out.push(k + ':jsonline')
    }
  }
  return out
}
export const maskAll = (t: string) => { let r = t; for (const [k, s] of Object.entries(S)) { r = r.split(s).join(`<${k}>`); for (let i = 0; i + 5 <= s.length; i++) r = r.split(s.slice(i, i + 5)).join(`<part ${k}>`) } return r }
export function shrink(parts: string[], bad: (t: string) => boolean): string[] {
  let p = parts
  for (let ok = true; ok; ) { ok = false; for (let i = 0; i < p.length; i++) { const q = [...p.slice(0, i), ...p.slice(i + 1)]; if (bad(q.join(''))) { p = q; ok = true; break } } }
  return p
}
export const cpu = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1e6 }
