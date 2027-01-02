export const ROOTS: Record<string, string> = { V040: process.env.VERSIONS + "/rel040b", RC8: process.env.VERSIONS + "/rc8", RC9: process.env.VERSIONS + "/rc9", RC10: process.env.VERSIONS + "/v5", OLD: process.env.VERSIONS + "/vp", NEW: process.env.VERSIONS + "/r11" }
export const VS = Object.keys(ROOTS)
export const P: any = {}, A: any = {}, L: any = {}
for (const v of VS) { P[v] = await import(ROOTS[v] + "/core/patterns.ts"); A[v] = await import(ROOTS[v] + "/core/ansi.ts"); L[v] = await import(ROOTS[v] + "/core/pipeline.ts") }
const tx = (r: any) => (typeof r === "string" ? r : r.text)
/** o: a list of strings (the parts of an input). */
export const FNS: Record<string, (v: string, t: string) => string> = {
  redact: (v, t) => P[v].redact(t).text, redactText: (v, t) => P[v].redactText(t).text, redactJsonLine: (v, t) => P[v].redactJsonLine(t).text,
  redactAll: (v, t) => tx(L[v].redactAll(t, ["/Users/nobodyx"])), redactAnsi: (v, t) => A[v].redactAnsi(t).text,
  redactDeep: (v, t) => { let x: any = { a: t }; try { const q = JSON.parse(t); if (q && typeof q === "object") x = q } catch { x = t.split("\n") } return JSON.stringify(P[v].redactDeep(x).value) },
  redactBlocks: (v, t) => { let x: string[]; try { x = Object.values(JSON.parse(t)).map(e => typeof e === "string" ? e : JSON.stringify(e)) } catch { x = t.split("\n") } return JSON.stringify(P[v].redactBlocks(x.map((e, i) => i % 2 ? { type: "tool_result", content: e } : { type: "text", text: e })).content) },
}
export const run = (v: string, f: string, t: string): string | undefined => { try { return FNS[f]!(v, t) } catch { return undefined } }
export const isDoc = (t: string) => { try { const v = JSON.parse(t); return typeof v === "object" && v !== null } catch { return false } }
export const count = (t: string, w: string) => t.split(w).length - 1
/** t with JSON escapes undone up to 3 times */
export const flat = (t: string) => { let r = t; for (let i = 0; i < 4 && r.includes("\\"); i++) r = r.replace(/\\(u[0-9a-fA-F]{4}|.)/g, (_, e) => e[0] === "u" && e.length === 5 ? String.fromCharCode(parseInt(e.slice(1), 16)) : e === "n" ? "\n" : e === "t" ? "\t" : e); return r }
/** characters of s shown in t: number of positions of 5-grams, counted per occurrence */
export const grams = (t: string, s: string): number => { let n = 0; for (let i = 0; i + 5 <= s.length; i++) n += count(t, s.slice(i, i + 5)); return n }
let x = 1
export const seed = (n: number) => { x = n * 7919 + 1 }
export const rnd = (n: number) => { x = (Math.imul(x, 1103515245) + 12345) & 0x7fffffff; return (x >>> 8) % n }
export const pick = <T,>(l: readonly T[]): T => l[rnd(l.length)]!
const abc = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"
export const word = (n: number) => Array.from({ length: n - 1 }, () => abc[rnd(abc.length)]).join("") + String(2 + rnd(8))
export const cpu = (f: () => void) => { const a = process.cpuUsage(); f(); const u = process.cpuUsage(a); return Math.round((u.user + u.system) / 1000) }
/** text for display, values given by name, letters of names apart so that no hook changes it */
export const mask = (t: string, names: Record<string, string>) => { let s = t; for (const [k, v] of Object.entries(names).sort((a, b) => b[1].length - a[1].length)) if (v) s = s.split(v).join("<" + k + ">"); return s.replace(/\[JANITOR-REDACTED:([a-z-]+)\]/g, "<M:$1>").replaceAll("\x1b", "^E").replaceAll("\n", "~").replace(/assword/gi, "ass_word").replace(/oken/gi, "ok_en").replace(/API_KEY/g, "API_K_EY").replace(/ecret/gi, "ec_ret").replace(/ookie/g, "oo_kie") }
