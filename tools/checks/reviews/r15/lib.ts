export const ROOTS = { NEW: process.env.NEWROOT ?? process.env.VERSIONS + '/vb', RC9: process.env.VERSIONS + '/rc9', RC8: process.env.VERSIONS + '/rc8', V040: process.env.VERSIONS + '/rel040b' } as const
export type V = keyof typeof ROOTS
export const VS = Object.keys(ROOTS) as V[]
export const REFS: V[] = ['RC9', 'RC8', 'V040']
export const P = {} as Record<V, any>, L = {} as Record<V, any>
for (const v of VS) { P[v] = await import(ROOTS[v] + '/core/patterns.ts'); L[v] = await import(ROOTS[v] + '/core/pipeline.ts') }
export const j = (...p: string[]) => p.join('')
let s = 1
export const seed = (n: number) => { s = (n * 2654435761) >>> 0 || 1 }
export const rnd = (n: number) => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s % n }
export const pick = <T>(a: readonly T[]): T => a[rnd(a.length)]!
export const chance = (p: number) => rnd(1000) < p * 1000
export const PW = j('P\x41SS', 'WORD'), pw = j('p\x61ss', 'word'), TK = j('TOK', 'EN'), tk = j('tok', 'en'), AK = j('API', '_KEY'), ak = j('api', '_key')
const jsonOf = (f: () => any) => { try { const r = f(); return typeof r === 'string' ? r : JSON.stringify(r) } catch { return null } }
export const FN: Record<string, (v: V, t: string) => string | null> = {
  redact: (v, t) => jsonOf(() => P[v].redact(t).text),
  redactText: (v, t) => jsonOf(() => P[v].redactText(t).text),
  redactJsonLine: (v, t) => jsonOf(() => P[v].redactJsonLine(t).text),
  redactDeep: (v, t) => { let x: any = { a: t }; try { const q = JSON.parse(t); if (q && typeof q === 'object') x = q } catch {} return jsonOf(() => P[v].redactDeep(x).value) },
  redactBlocks: (v, t) => jsonOf(() => P[v].redactBlocks([{ type: 'text', text: t }, { type: 'tool_result', content: t.split('\n').at(-1)! }]).content),
  redactAll: (v, t) => jsonOf(() => { const r = L[v].redactAll(t, []); return typeof r === 'string' ? r : r.text }),
}
const codes = /(?:\x1b|\\+(?:u001b|u001B|e|x1b|033))(?:\[[0-9;]*[mKJ]|\(B|\][^\x1b\\"\n]*(?:\x07|(?:\x1b|\\+(?:u001b|u001B|e|x1b|033))\\{0,8}))/g
export const strip = (t: string) => t.replace(codes, '')
const cnt = (t: string, w: string) => t.split(w).length
/** windows of a secret that `b` shows more often than `a` */
export function shows(a: string, b: string, secrets: string[], W = 6): number {
  let worst = 0; const x = strip(a), y = strip(b)
  for (const z of secrets) for (let i = 0; i + W <= z.length; i++) { const w = z.slice(i, i + W); const d = cnt(y, w) - cnt(x, w); if (d > worst) worst = d }
  return worst
}
export const obj = (t: string) => { try { const v = JSON.parse(t); return typeof v === 'object' && v !== null } catch { return false } }
/** number of whole documents: the text, its lines, and documents in strings */
export function docs(t: string, d = 0): number {
  let n = 0
  const walk = (x: any): void => { if (typeof x === 'string') { if (d < 4 && /[[{]/.test(x)) n += docs(x, d + 1) } else if (x && typeof x === 'object') Object.values(x).forEach(walk) }
  if (obj(t)) { n++; walk(JSON.parse(t)) } else if (t.includes('\n')) for (const l of t.split('\n')) if (obj(l)) { n++; walk(JSON.parse(l)) }
  return n
}
export const marks = (t: string) => cnt(t, 'JANITOR-REDACTED:') - 1
export function mask(t: string, secrets: string[]) {
  let r = t
  secrets.forEach((z, i) => { r = r.split(z).join(`<v${i}>`) })
  secrets.forEach((z, i) => { for (let n = z.length - 1; n >= 4; n--) for (let k = 0; k + n <= z.length; k++) r = r.split(z.slice(k, k + n)).join(`<v${i}:${k}+${n}>`) })
  return r.replaceAll('\x1b', '^E').replaceAll('\n', '⏎').replace(/\[JANITOR-REDACTED:([a-z-]+)\]/g, '«$1»').replace(/assword/gi, m => 'a_' + m.slice(1)).replace(/oken/gi, m => 'o_' + m.slice(1)).replace(/API_KEY/gi, 'AP_I_KE_Y').replace(/sshpass/g, 'ssh_pass')
}
export function show(f: string, t: string, secrets: string[]) {
  const out = ['  ' + f + ' in: ' + mask(t, secrets)]
  for (const v of VS) { const o = FN[f]!(v, t); out.push('   ' + v.padEnd(5) + (o === null ? 'THROWS' : ` docs ${docs(o)}/${docs(t)} ` + mask(o, secrets))) }
  return out.join('\n')
}
export const last = { changed: false }
/** classes: LEAK (all of RC9, V040 hide), REG9 (RC9 hides only), REG4 (V040 hides, RC9 shows as NEW), JSON9, JSON4, OVER */
export function judge(t: string, secrets: string[], fns: string[], plainWords: string[] = []): string[] {
  const out: string[] = []
  const nd = docs(t); last.changed = false
  for (const f of fns) {
    const n0 = FN[f]!('NEW', t), r9 = FN[f]!('RC9', t)
    if (n0 === r9) continue // only what the change does; the refs are read lazily
    last.changed = true
    const o = { NEW: n0, RC9: r9, RC8: FN[f]!('RC8', t), V040: FN[f]!('V040', t) } as Record<V, string | null>
    if (o.NEW === null) { for (const v of REFS) if (o[v] !== null) out.push(`${f}:THROWS:${v}`); continue }
    if (o.NEW === o.RC9 && o.NEW === o.V040) continue
    const s9 = o.RC9 !== null && o.NEW !== o.RC9 ? shows(o.RC9, o.NEW, secrets) : 0, s4 = o.V040 !== null ? shows(o.V040, o.NEW, secrets) : 0
    if (s9 && s4) out.push(`${f}:LEAK`)
    else if (s9) out.push(`${f}:REG9`)
    else if (s4) out.push(o.NEW === o.RC9 ? `${f}:reg4same` : `${f}:REG4`)
    if (nd > 0) { const n = docs(o.NEW); if (n < nd) for (const v of ['RC9', 'V040'] as V[]) if (o[v] !== null && docs(o[v]!) > n) out.push(o.NEW === o.RC9 ? `${f}:json4same` : `${f}:JSON:${v}`) }
    if (o.NEW !== o.RC9) for (const w of plainWords) if (cnt(o.NEW, w) < cnt(t, w) && o.RC9 !== null && o.V040 !== null && cnt(o.RC9, w) === cnt(t, w) && cnt(o.V040, w) === cnt(t, w)) out.push(`${f}:OVER`)
  }
  return [...new Set(out)]
}
export function shrink(parts: string[], bad: (t: string) => boolean, until = Infinity): string[] {
  let p = parts
  for (let ok = true; ok && Date.now() < until; ) { ok = false; for (let i = 0; i < p.length; i++) { const q = [...p.slice(0, i), ...p.slice(i + 1)]; if (bad(q.join(''))) { p = q; ok = true; break } } }
  return p
}
export const cpu = (f: () => unknown) => { const a = process.cpuUsage(); f(); const b = process.cpuUsage(a); return (b.user + b.system) / 1000 }
