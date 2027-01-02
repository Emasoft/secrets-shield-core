const ROOTS = { V040: process.env.VERSIONS + '/rel040b', RC8: process.env.VERSIONS + '/final44', BEFORE: process.env.VERSIONS + '/c96a36d0', NEW: process.env.VERSIONS + '/524215f1' } as const
export type V = keyof typeof ROOTS
export const VS = Object.keys(ROOTS) as V[]
let seed = 1
export const setSeed = (n: number) => { seed = n }
export const rnd = (n: number) => { seed = (seed + 0x6d2b79f5) | 0; let q = Math.imul(seed ^ (seed >>> 15), 1 | seed); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return Math.floor((((q ^ (q >>> 14)) >>> 0) / 4294967296) * n) }
export const pick = <T>(a: readonly T[]): T => a[rnd(a.length)]!
const j = (...p: string[]) => p.join('')
export const S: Record<string, string> = {
  MIX: j('Qm4Xv9', 'Tz2Lp7', 'Rc8Wd3'), HEX: j('7c1e9a4f2b8d6035', 'ae17c94b2f60d8a3'), WEAK: j('k7w', '2q9', 'z4b'), WEAKB: j('zq8k', 'w41', 'xy'),
  SLUG: j('marble', '-otter-', 'canyon'), LET: j('GhTrWq', 'PlMzNb', 'VkXsJd'), DIG: j('8261', '9374', '052'), DOT: j('kestrel', '.', 'lantern', '.', 'quartz'),
  PUN: j('uV4&nB', '7,kP2', '#mD9'), GH: j('gh', 'p_', 'aB3dE5fG7h', 'J9kL1mN3pQ', '5rS7tU9vW1', 'xY3zA5'), NPM: j('np', 'm_', 'cD4eF6gH8j', 'K1lM3nP5qR', '7sT9uV2wX4', 'yZ6bC8'),
  HF: j('h', 'f_', 'QwErTyUiOp', 'AsDfGhJkLz', 'XcVbNmQaWs', 'EdRf'), DOP: j('dop', '_v1_', 'b4f1c8e2a7d39605', '1e8d4c7b2a9f6053', 'c3a5e7f1b9d20864', '5b8e1f4a7c0d3962'),
  AK: j('AK', 'IA', 'QZ7M4TXW', 'P3LRV6KN'),
}
export type Out = { s: string; err: boolean; v?: unknown }
const run = (f: () => unknown): Out => { try { const r = f(); return { s: typeof r === 'string' ? r : JSON.stringify(r), err: false } } catch { return { s: '', err: true } } }
export const P: Record<V, any> = {} as any, A: Record<V, any> = {} as any
for (const v of VS) { P[v] = await import(ROOTS[v] + '/core/patterns.ts'); A[v] = await import(ROOTS[v] + '/core/ansi.ts') }
export const FN: Record<string, (v: V, t: string) => Out> = {
  redact: (v, t) => run(() => P[v].redact(t).text), redactText: (v, t) => run(() => P[v].redactText(t).text), redactJsonLine: (v, t) => run(() => P[v].redactJsonLine(t).text),
  redactDeep: (v, t) => { let x: unknown = { a: t, b: ['x', t.split('\n').at(-1)] }; try { const q = JSON.parse(t); if (q && typeof q === 'object') x = q } catch {} return run(() => P[v].redactDeep(x).value) },
  redactBlocks: (v, t) => run(() => P[v].redactBlocks([{ type: 'text', text: t }, { type: 'tool_result', content: t.split('\n').at(-1)! }]).content),
  redactAnsi: (v, t) => run(() => A[v].redactAnsi(t).text),
}
const codes = /(?:\x1b|\\+(?:u001b|u001B|e|x1b|033))(?:\[[0-9;]*[mK]|\(B|\][^\x1b\\"\n]*(?:\\+u0007|\x07|(?:\x1b|\\+(?:u001b|u001B|e|x1b|033))\\{0,8}))/g
export const strip = (t: string) => t.replace(codes, '')
const W = 6
/** for every secret: windows of W shown more often in b than in a, in the text without codes */
export function leak(a: string, b: string, used = S): string | undefined {
  const [x, y] = [strip(a), strip(b)]
  for (const [k, s] of Object.entries(used)) for (let i = 0; i + W <= s.length; i++) { const w = s.slice(i, i + W); if (y.includes(w) && y.split(w).length > x.split(w).length) return k }
  return undefined
}
export const isDoc = (t: string) => { try { const v = JSON.parse(t); return typeof v === 'object' && v !== null } catch { return false } }
export const deepDocs = (t: string, d = 0): number => { try { const v = JSON.parse(t); if (typeof v !== 'object' || v === null) return 0; let n = 1; const w = (x: unknown): void => { if (typeof x === 'string') { if (d < 4 && /^\s*[[{]/.test(x)) n += deepDocs(x, d + 1) } else if (x && typeof x === 'object') Object.values(x).forEach(w) }; w(v); return n } catch { return 0 } }
/** problems of NEW against each older version */
export function judge(t: string, fns = Object.keys(FN), against: V[] = ['V040', 'RC8']): string[] {
  const out: string[] = []
  const lines = t.split('\n'), doc = isDoc(t), deep = deepDocs(t)
  for (const f of fns) {
    const n = FN[f]!('NEW', t)
    for (const v of against) {
      const o = FN[f]!(v, t)
      if (n.err && !o.err) { out.push(`${f}:throws:${v}`); continue }
      if (n.err || o.err || n.s === o.s) continue
      const l = leak(o.s, n.s)
      if (l) out.push(`${f}:leak:${l}:${v}`)
      if (f === 'redactDeep' || f === 'redactBlocks' || f === 'redactAnsi') continue
      if (doc && isDoc(o.s) && !isDoc(n.s)) out.push(`${f}:json:${v}`)
      else if (doc && deep > 1 && deepDocs(o.s) === deep && deepDocs(n.s) < deep) out.push(`${f}:innerjson:${v}`)
      const ol = o.s.split('\n'), nl = n.s.split('\n')
      if (lines.length > 1 && ol.length === lines.length && nl.length === lines.length && lines.some((x, i) => isDoc(x) && isDoc(ol[i]!) && !isDoc(nl[i]!))) out.push(`${f}:jsonline:${v}`)
    }
  }
  return out
}
export const mask = (t: string) => { let r = t; for (const [k, s] of Object.entries(S)) r = r.split(s).join(`<${k}>`); for (const [k, s] of Object.entries(S)) for (let n = s.length - 1; n >= 4; n--) for (let i = 0; i + n <= s.length; i++) r = r.split(s.slice(i, i + n)).join(`<${k}:${i}+${n}>`); return JSON.stringify(r).replaceAll("\\u001b", "^ESC").replaceAll("JANITOR-REDACTED:", "M:").replace(/ookie/g, "oo_kie").replace(/ession/g, "ess_ion").replace(/assword/gi, "ass_word").replace(/oken/gi, "ok_en").replace(/API_KEY/g, "API_K_EY").replace(/secret:/g, "sec_ret:") }
export const show = (f: string, t: string) => { console.log('  in     ' + mask(t)); for (const v of VS) { const o = FN[f]!(v, t); console.log(`  ${v.padEnd(6)} ${o.err ? 'THROWS' : mask(o.s)}`) } }
export function shrink(parts: string[], bad: (t: string) => boolean): string[] {
  let p = parts
  for (let ok = true; ok; ) { ok = false; for (let i = 0; i < p.length; i++) { const q = [...p.slice(0, i), ...p.slice(i + 1)]; if (bad(q.join(''))) { p = q; ok = true; break } } }
  return p
}
export const cpu = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1e3 }
