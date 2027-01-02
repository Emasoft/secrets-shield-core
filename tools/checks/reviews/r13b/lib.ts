export const load = async (d: string) => ({ ...(await import(d + '/core/patterns.ts')), ...(await import(d + '/core/pipeline.ts')), ...(await import(d + '/core/ansi.ts')) }) as any
export const HERE = import.meta.dir
export const NEW = await load(process.env.VERSIONS + '/k3'), OLD = await load(process.env.VERSIONS + '/b36'), V040 = await load(process.env.VERSIONS + '/rel040b')
export const NOA = await load(HERE + '/noA'), NOB = await load(HERE + '/noB')
export function rng(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
export const tools = (r: () => number) => {
  const int = (n: number) => Math.floor(r() * n)
  const pick = <T,>(a: readonly T[]): T => a[int(a.length)]!
  const chars = (set: string, n: number) => Array.from({ length: n }, () => set[int(set.length)]).join('')
  const AL = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789', HX = '0123456789abcdef'
  const secret = () => pick([() => 'Q' + chars(AL, 4) + '7' + chars(AL, 8) + 'z3', () => 'W8' + chars(AL, 38) + 'k', () => 'f3' + chars(HX, 30), () => 'P9' + chars(AL, 8) + '!' + chars(AL, 5), () => ['gh', 'p_'].join('') + chars(AL, 36), () => 'R4' + chars(AL, 8) + '/' + chars(AL, 6) + '+' + chars(AL, 4) + '='])()
  return { int, pick, chars, secret }
}
export const strings = (v: any, out: string[] = []): string[] => { if (typeof v === 'string') out.push(v); else if (Array.isArray(v)) v.forEach(x => strings(x, out)); else if (v && typeof v === 'object') for (const x of Object.values(v)) strings(x, out); return out }
// visible: whole secret, or a run of 9 characters of it
export const shows = (text: string, s: string) => { if (text.includes(s)) return 2; for (let i = 0; i + 9 <= s.length; i += 3) if (text.includes(s.slice(i, i + 9))) return 1; return text.includes(s.slice(-9)) ? 1 : 0 }
export const tmpl = (t: string, ss: string[]) => { ss.forEach((s, i) => { t = t.split(s).join(`<v${i}>`) }); return t.replace(/[A-Za-z0-9+/]{9,}/g, m => /\d/.test(m) && /[a-z]/i.test(m) ? `<part:${m.length}>` : m) }
export const eq = (a: any, b: any) => JSON.stringify(a) === JSON.stringify(b)
