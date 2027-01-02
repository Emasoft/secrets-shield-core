// Loads the four frozen copies and helpers shared by the scripts of this folder.
const load = async (root: string) => ({
  core: await import(root + "/core/patterns.ts"),
  pipe: await import(root + "/core/pipeline.ts"),
  ansi: await import(root + "/core/ansi.ts").catch(() => undefined),
  scan: await import(root + "/scan/redact.ts").catch(() => undefined),
})
export const V: Record<string, any> = {
  NEW: await load(process.env.VERSIONS + "/k7"),
  PREV: await load(process.env.VERSIONS + "/next"),
  V040: await load(process.env.VERSIONS + "/rel040b"),
  OLD: await load(process.env.VERSIONS + "/v5"),
}
export const w = (...p: string[]) => p.join("")
export const PW = w("p\x61ss", "word")
export const TK = w("to", "ken")
export function rng(seed: number) {
  let a = seed >>> 0
  const r = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return { r, int: (n: number) => Math.floor(r() * n), pick: <T,>(x: readonly T[]): T => x[Math.floor(r() * x.length)]!, chance: (p: number) => r() < p }
}
const AL = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"
export const rand = (g: any, n: number, al = AL) => Array.from({ length: n }, () => al[g.int(al.length)]).join("")
export const isDoc = (t: string) => { try { const v = JSON.parse(t); return typeof v === "object" && v !== null } catch { return false } }
/** longest piece of s that stands in t */
export function shown(s: string, t: string): number {
  let best = 0
  for (let i = 0; i + best < s.length; i++) while (i + best < s.length && t.includes(s.slice(i, i + best + 1))) best++
  return best
}
export const FNS: Record<string, (v: any, t: string) => { text: string; hits: any }> = {
  redact: (v, t) => v.core.redact(t),
  redactText: (v, t) => v.core.redactText(t),
  jsonLine: (v, t) => v.core.redactJsonLine(t),
  deepStr: (v, t) => { const r = v.core.redactDeep({ a: t }); return { text: r.value.a, hits: r.hits } },
  blocks: (v, t) => { const r = v.core.redactBlocks([{ type: "text", text: t }]); return { text: r.content[0].text, hits: r.hits } },
  all: (v, t) => v.pipe.redactAll(t, []),
  ansi: (v, t) => v.ansi.redactAnsi(t),
}
export const run = (name: string, fn: string, t: string): { text: string; hits: any; err?: string } => {
  try { const r = FNS[fn]!(V[name], t); return typeof r === "string" ? { text: r, hits: {} } : r } catch (e) { return { text: "", hits: {}, err: String((e as Error).message).slice(0, 90) } }
}
export const cnt = (h: any) => Object.values(h ?? {}).reduce((a: number, b: any) => a + b, 0) as number
