import { VS, run, mask, isDoc } from "./lib.ts"
export const show = (f: string, t: string, nm: Record<string, string>) => { console.log("## " + f + "\n  in    " + mask(t, nm)); for (const v of VS) { const o = run(v, f, t); console.log("  " + v.padEnd(5), o === undefined ? "THROWS" : (isDoc(t) ? (isDoc(o) ? "J " : "BROKEN ") : "") + mask(o, nm)) } }
