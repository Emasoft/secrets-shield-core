export { w, PW, TK, rng, rand, isDoc, shown, FNS, cnt } from "../r14b/lib.ts"
import { FNS } from "../r14b/lib.ts"
const load = async (r: string) => ({ core: await import(r + "/core/patterns.ts"), pipe: await import(r + "/core/pipeline.ts"), ansi: await import(r + "/core/ansi.ts"), scan: await import(r + "/scan/redact.ts"), jl: await import(r + "/scan/jsonl.ts") })
export const V: Record<string, any> = { NEW: await load(process.env.VERSIONS + "/k7"), BEFORE: await load(process.env.VERSIONS + "/k5"), PREV: await load(process.env.VERSIONS + "/next"), V040: await load(process.env.VERSIONS + "/rel040b") }
export const run = (n: string, fn: string, t: string): { text: string; hits: any; err?: string } => { try { const r = FNS[fn]!(V[n], t); return typeof r === "string" ? { text: r as any, hits: {} } : r } catch (e) { return { text: "", hits: {}, err: String((e as Error).message).slice(0, 90) } } }
export const deep = (n: string, o: any): any => V[n].core.redactDeep(o)
/** mask planted values and markers for display */
export const mask = (t: string, names: Record<string, string>): string => { let s = t.replace(/\[JANITOR-REDACTED:[a-z-]*\]/g, "<M>").replace(/\[REDACTED-BY[^\]]*\]/g, "<S>"); for (const [k, v] of Object.entries(names).sort((a, b) => b[1].length - a[1].length)) if (v) s = s.split(v).join("<" + k + ">"); return s.replaceAll("passw\x6frd", "pw_").replaceAll("t\x6fken", "tk_").replaceAll("Cookie", "Ck_").replaceAll("secr\x65t", "sc_") }
