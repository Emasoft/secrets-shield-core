// Reduces the two leaking texts to the smallest text. Values are made at run time; they are printed as <v>, <w>, <B>.
const NEW = (await import((process.env.NEW ?? "VERSIONS/c938f4b8") + "/core/patterns.ts")) as any
const OLD = (await import("VERSIONS/62f197ed/core/patterns.ts")) as any
export const word = () => Array.from({ length: 5 + Math.floor(Math.random() * 12) }, () => "abcdefghkmnpqrstuvwxyzABCDEFGH23456789"[Math.floor(Math.random() * 38)]).join("") + ["7", "Q"].join("")
let v = "", w = "", B = ""
const pw = ["pass", "word"].join(""), E = "\x1b[31m"
const make = () => { v = word(); w = word(); B = Buffer.from("u:" + v).toString("base64") }
export const mask = (t: string) => t.replaceAll(B, "<B>").replaceAll(v, "<v>").replaceAll(w, "<w>").replace(/JANITOR-REDACTED/g, "JR")
const T1 = () => `https://u:${w}@h/${pw}=${w}  ${pw}: >-\n    ${v}\n    ${w}h.io:5432:a:b:${v}curl -u a:${v}_auth=${B}_auth=${B}mysql -p${w}curl -u a:${v}`
const T2 = () => `${pw}: |\n  ${v}mysql -p${w}"${pw}":"${v}"h:99:a:b:${v}${E}${v}${E}"auth": "${B}"`
const wrap = (t: string) => JSON.stringify({ a: t, auth: B, n: [t] })
const cases: Array<{ name: string; f: string; T: () => string; secret: () => string; wraps: Array<[string, (t: string) => string]> }> = [
  { name: "one", f: "redactText", T: T1, secret: () => v, wraps: [["wrapper", wrap], ["a-only", t => JSON.stringify({ a: t })], ["plain", t => t]] },
  { name: "two", f: "redactJsonLine", T: T2, secret: () => w, wraps: [["wrapper", wrap], ["a-only", t => JSON.stringify({ a: t })], ["plain", t => t]] },
]
const run = (M: any, f: string, x: string): string => { try { return M[f](x).text } catch { return "THROWN" } }
const leaks = (f: string, x: string, s: string) => { const a = run(OLD, f, x), c = run(NEW, f, x); return a !== "THROWN" && c !== "THROWN" && c.split(s).length > a.split(s).length }
for (const c of cases) {
  for (let i = 0; i < 200; i++) { make(); if (["redact", "redactText", "redactJsonLine"].some(f => leaks(f, c.wraps[0]![1](c.T()), c.secret()))) break }
  const T = c.T(), secret = c.secret()
  for (const [wname, wf] of c.wraps) {
    for (const f of [c.f, "redact", "redactText"]) {
      if (!leaks(f, wf(T), secret)) continue
      // delta debugging over the characters, with the secrets kept as single atoms
      let atoms = T.split(new RegExp(`(${[B, v, w].map(x => x.replace(/[+/=]/g, "\\$&")).join("|")}|\\x1b\\[31m)`)).flatMap((p, i) => (i % 2 ? [p] : [...p]))
      let n = 2
      const start = Date.now()
      while (atoms.length > 1 && Date.now() - start < 12000) {
        const size = Math.ceil(atoms.length / n)
        let cut = false
        for (let i = 0; i < atoms.length; i += size) {
          const less = [...atoms.slice(0, i), ...atoms.slice(i + size)]
          if (leaks(f, wf(less.join("")), secret)) { atoms = less; n = Math.max(2, n - 1); cut = true; break }
        }
        if (!cut) { if (size === 1) break; n = Math.min(atoms.length, n * 2) }
      }
      const t = atoms.join(""), x = wf(t)
      console.log("==", c.name, f, wname, "min T", JSON.stringify(mask(t)))
      console.log("   BEFORE", JSON.stringify(mask(run(OLD, f, x))))
      console.log("   NEW   ", JSON.stringify(mask(run(NEW, f, x))))
      break
    }
  }
}
