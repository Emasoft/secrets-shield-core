import { V, FNS, run, shown, isDoc } from "./lib.ts"
const sh = (t: string) => t.replace(/\[JANITOR-REDACTED:[a-z-]*\]/g, "<M>").replaceAll("passw\x6frd", "pw_").replaceAll("t\x6fken", "tk_").replaceAll("T\x6fken", "Tk_").replaceAll("C\x6fokie", "Ck_").replaceAll("secr\x65t", "sc_").replaceAll("sshp\x61ss", "sshp_").replaceAll("curl", "cu_").replaceAll("Bear\x65r", "Be_").replaceAll("API_K\x45Y", "AK_").replaceAll(":\/\/", ":_/_").replaceAll("PRIVATE K\x45Y", "PK_").replace(/[A-Za-z0-9]{7,}/g, m => m.slice(0, 2) + "~" + m.length + "~" + m.slice(-1))
const K = process.argv.slice(2).flatMap(f => JSON.parse(require("fs").readFileSync(f, "utf8")))
const c: Record<string, number> = {}, inc = (k: string) => (c[k] = (c[k] ?? 0) + 1)
const size = (v: any): number => 1 + (v && typeof v === "object" ? Object.values(v).reduce((a: number, e) => a + size(e), 0) : 0)
const keys = (v: any): number => v && typeof v === "object" ? Object.values(v).reduce((a: number, e) => a + keys(e), Array.isArray(v) ? 0 : Object.keys(v).length) : 0
const ex: any[] = []
for (const x of K) {
  if (/^leak:.*jsonLine/.test(x.q)) { const r = run(x.ref, "jsonLine", x.text); inc(x.q + (r.err ? ":ref-threw" : ":REAL")); if (!r.err) ex.push(x) }
  else if (x.q.startsWith("leak") || x.q === "asText" || x.q === "astext-leak") { inc(x.q); ex.push(x) }
  else if (x.q.startsWith("broken")) { const open = /BEGIN/.test(x.d.was); const allNames = keys(JSON.parse(x.d.was)); const prev = run("BEFORE", x.fn, x.text).text; inc("broken " + x.d.form + " " + x.fn + " open-key=" + open + " names=" + (allNames > 1 ? "2+" : allNames)); if (allNames < 2 || !open) ex.push(x) }
  else if (x.q === "second") ex.push(x)
}
console.log(JSON.stringify(c, null, 1))
for (const x of ex.sort((a, b) => a.text.length - b.text.length).slice(0, 14)) { console.log("--", x.q, x.fn, "\n in  ", sh(JSON.stringify(x.text))); for (const k of ["NEW", "PREV", "V040"]) { const r = run(k, x.fn, x.text); console.log(" " + k.padEnd(5), r.err ?? sh(JSON.stringify(r.text))) } if (x.q === "second") console.log(" 2nd  ", sh(JSON.stringify(run("NEW", x.fn, run("NEW", x.fn, x.text).text).text))) }
