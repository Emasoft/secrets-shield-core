// bun min.ts <file> <q> <max> [filter]: shrinks finds by deleting pieces while the predicate holds, prints masked.
import { run, isDoc, shown, cnt } from "./lib.ts"
import { docsOf } from "./docs.ts"
const [file, q, max, flt] = process.argv.slice(2) as string[]
let list = JSON.parse(await Bun.file(file!).text()).filter((x: any) => x.q === q && (!flt || JSON.stringify(x).includes(flt)))
list.sort((a: any, b: any) => a.text.length - b.text.length)
console.log(q, list.length)
const end = Date.now() + 50000
const block = (t: string, o: string) => { const ds = docsOf(o); if (!ds.length) return 0; if (ds[0]![0] < 0) return isDoc(t) ? 0 : 1; const L = t.split("\n"); if (L.length !== o.split("\n").length) return 0; return ds.filter(([i, j]) => !isDoc(L.slice(i, j + 1).join("\n").trimEnd().replace(/,$/, ""))).length }
const shape = (v: any): any => (Array.isArray(v) ? v.map(shape) : v && typeof v === "object" ? Object.values(v).map(shape) : typeof v === "number" ? 1 : typeof v === "string" ? 1 : v)
const sh = (t: string) => JSON.stringify(shape(JSON.parse(t)))
const pred: Record<string, (x: any, t: string) => boolean> = {
  LEAK: (x, t) => { if (!t.includes(x.s) && !x.cut) return false; const a = run("NEW", x.fn, t), b = run("PREV", x.fn, t); if (a.err || (b.err && !x.prevErr)) return false; return shown(x.s, a.text) >= 5 && shown(x.s, a.text) >= (b.err ? 0 : shown(x.s, b.text)) + 3 },
  BROKE: (x, t) => isDoc(t) && !isDoc(run("NEW", x.fn, t).text),
  BLOCK: (x, t) => { const a = run("NEW", x.fn, t); return !isDoc(t) && block(a.text, t) > 0 },
  SHAPE: (x, t) => { if (!isDoc(t)) return false; const a = run("NEW", x.fn, t).text, b = run("PREV", x.fn, t).text; return isDoc(a) && sh(a) !== sh(t) && !(isDoc(b) && sh(a) === sh(b)) },
  HITS0: (x, t) => { const a = run("NEW", x.fn, t); return a.text === t && cnt(a.hits) > 0 },
  NOHITS: (x, t) => { const a = run("NEW", x.fn, t); return a.text !== t && cnt(a.hits) === 0 },
  TWICE: (x, t) => { const a = run("NEW", x.fn, t), b = run("PREV", x.fn, t); if (a.err || b.err) return false; return run("NEW", x.fn, a.text).text !== a.text && run("PREV", x.fn, b.text).text === b.text },
}
export const mask = (t: string, s: string[]) => { [...new Set(s)].sort((a, b) => b.length - a.length).forEach((v, i) => { t = t.replaceAll(v, "{v" + i + "}") }); return t.replace(/\[JANITOR-REDACTED:([a-z-]+)\]/g, "<<$1>>").replaceAll("passw\x6frd", "pw_").replaceAll("PASSW\x4fRD", "PW_").replaceAll("t\x6fken", "tk_").replaceAll("secr\x65t", "se_").replaceAll("API_K\x45Y", "AK_").replaceAll("Cookie", "Ck_").replaceAll("PRIVATE K\x45Y", "PK_") }
for (const x of list.slice(0, Number(max ?? 5))) {
  if (Date.now() > end) break
  let t = x.text as string
  const p = (y: string) => { try { return pred[q!]!(x, y) } catch { return false } }
  if (q === "LEAK" && !t.includes(x.s)) x.cut = true
  if (!p(t)) { console.log("not reproduced", x.fn); continue }
  for (let size = Math.max(1, t.length >> 1); size >= 1 && Date.now() < end; size = size === 1 ? 0 : size >> 1)
    for (let again = true; again && Date.now() < end; ) { again = false; for (let i = 0; i + size <= t.length && Date.now() < end; ) { const y = t.slice(0, i) + t.slice(i + size); if (p(y)) { t = y; again = size <= 8 } else i += size > 8 ? size >> 1 : 1 } }
  const pv = (n: string) => { const r = run(n, x.fn, t); return n.padEnd(4) + " " + mask(JSON.stringify(r.text), x.secrets) + " " + JSON.stringify(r.hits) + " doc=" + isDoc(r.text) + (x.s ? " shown=" + shown(x.s, r.text) + "/" + x.s.length : "") + (r.err ? " ERR" : "") }
  console.log("---", x.fn, x.shape, "\nIN   " + mask(JSON.stringify(t), x.secrets) + "\n" + ["NEW", "PREV", "V040", "OLD"].map(pv).join("\n"))
}
