// bun textfuzz.ts <seed> <seconds> <out>: all text functions; leaks against PREV and V040, document forms, second and third run, AsText against PREV
import { V, FNS, run, rng, rand, shown, isDoc, cnt, w, PW } from "./lib.ts"
import { gen } from "../r14b/gen.ts"
const seed = Number(process.argv[2]), g = rng(seed), end = Date.now() + Number(process.argv[3]) * 1000
const stats: Record<string, number> = {}, kept: any[] = []; const add = (k: string, x?: any) => { stats[k] = (stats[k] ?? 0) + 1; if (x && kept.filter(e => e.q === k).length < 400) kept.push({ q: k, ...x }) }
const dec = (s: string) => { let t = s; for (let i = 0; i < 4 && /\\/.test(t); i++) t = t.replace(/\\u([0-9a-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\(["\\/])/g, "$1"); return s + "\n" + t }
const leaks = (own: string, fn: string, t: string, secrets: string[], ref: string) => { const a = own === "ID" ? t : run(own, fn, t).text; const da = dec(a); let b: string | undefined; const out: string[] = []; for (const s of new Set(secrets)) { const x = shown(s, da); if (x < 6) continue; b ??= dec(run(ref, fn, t).text); if (x >= shown(s, b) + 4) out.push(s) } return out }
const pl = rand(g, 12) + "4"
for (const ref of ["PREV", "V040", "BEFORE"]) for (const fn of Object.keys(FNS)) if (fn !== "jsonLine" && leaks("ID", fn, "API_" + "KEY=" + pl, [pl], ref).length !== 1) throw new Error("plant not seen " + ref + " " + fn)
/** promised documents of a text: [start line, end line, end column] */
const forms = (t: string): string[] => { if (isDoc(t)) return ["whole"]; const L = t.split("\n"), o: string[] = []; for (const [i, l] of L.entries()) { if (isDoc(l.replace(/,\s*$/, ""))) o.push("line" + i); } return o }
const docsOf = (t: string, r: string): { form: string; was: string; is: string }[] => { if (isDoc(t)) return [{ form: "whole", was: t, is: r }]; const A = t.split("\n"), B = r.split("\n"); if (A.length !== B.length) return []; const out: any[] = []; for (let i = 0; i < A.length; i++) { const one = A[i]!.replace(/,\s*$/, ""); if (isDoc(one)) { out.push({ form: "line", was: one, is: B[i]!.replace(/,\s*$/, "") }); continue } const m = /^(\s*)[{[]/.exec(A[i]!); if (!m) continue; for (let j = i + 1; j < A.length; j++) { const e = /^(\s*)[}\]]/.exec(A[j]!); if (!e || e[1] !== m[1]) continue; const cut = e[0].length, was = [...A.slice(i, j), A[j]!.slice(0, cut)].join("\n"); if (isDoc(was)) out.push({ form: "block", was, is: [...B.slice(i, j), B[j]!.slice(0, B[j]!.length - (A[j]!.length - cut))].join("\n") }); break } } return out }
let n = 0
while (Date.now() < end) {
  n++
  const { text, secrets } = gen(g)
  // A second pass must be PREV without the repair
  if (n % 2 === 0) { const a = V.NEW.core.redactAsText(text), b = V.PREV.core.redact(text), c = V.BEFORE.core.redact(text); add("astext-runs"); if (a.text !== b.text) { let ba = 0; add("astext-differs"); for (const s of new Set(secrets)) { const x = shown(s, a.text), y = shown(s, b.text); if (x >= 6 && x >= y + 4) ba++ } if (ba) add("astext-leak", { text, secrets, fn: "asText" }) } }
  for (const fn of ["redact", "redactText", "all", "ansi", "blocks", "jsonLine"]) {
    if (fn === "jsonLine" && !isDoc(text)) continue
    if (fn !== "redact" && fn !== "jsonLine" && !g.chance(0.4)) continue
    const r = run("NEW", fn, text); add("runs")
    if (r.err) { add("throw:" + fn, { text, secrets, fn }); continue }
    for (const ref of ["PREV", "V040"]) if (leaks("NEW", fn, text, secrets, ref).length) add("leak:" + ref + ":" + fn, { text, secrets, fn, ref })
    if (r.text !== text && cnt(r.hits) === 0 && fn !== "ansi") add("change-no-hits", { text, secrets, fn })
    if (r.text === text && cnt(r.hits) > 0) add("hits-no-change", { text, secrets, fn })
    if (fn !== "ansi") for (const d of docsOf(text, r.text)) if (!isDoc(d.is)) { const names = r.text.includes("PRIV") || /BEGIN/.test(d.was); add("broken:" + d.form + ":" + fn + (names ? ":key" : ""), { text, secrets, fn, d }) }
    const r2 = run("NEW", fn, r.text)
    if (r2.text !== r.text) { const p = run("PREV", fn, text).text, stable = run("PREV", fn, p).text === p; add("second:" + fn + (stable ? ":prev-stable" : "")); const back = [...new Set(secrets)].filter(s => shown(s, r2.text) >= shown(s, r.text) + 4); if (back.length) add("second-shows", { text, secrets, fn }); if (stable) kept.push({ q: "second", text, secrets, fn }); const r3 = run("NEW", fn, r2.text); if (r3.text !== r2.text) add("third:" + fn, { text, secrets, fn }) }
  }
}
await Bun.write(process.argv[4]!, JSON.stringify(kept))
console.log("textfuzz seed", seed, "texts", n, JSON.stringify(stats, null, 1))
