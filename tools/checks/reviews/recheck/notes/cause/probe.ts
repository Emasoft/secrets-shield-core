const NEW = (await import((process.env.NEW ?? "VERSIONS/c938f4b8") + "/core/patterns.ts")) as any
const OLD = (await import("VERSIONS/62f197ed/core/patterns.ts")) as any
const word = () => Array.from({ length: 5 + Math.floor(Math.random() * 12) }, () => "abcdefghkmnpqrstuvwxyzABCDEFGH23456789"[Math.floor(Math.random() * 38)]).join("") + ["7", "Q"].join("")
let v = "", w = "", B = ""
const make = () => { v = word(); w = word(); B = Buffer.from("u:" + v).toString("base64") }
const m = (t: string) => JSON.stringify(t.replaceAll(B, "<B>").replaceAll(v, "<v>").replaceAll(w, "<w>").replace(/JANITOR-REDACTED/g, "JR"))
const T = () => `s://u:${w}@${B}mysql ${w}curl -u:${v}`
const W = (t: string) => JSON.stringify({ a: t, auth: B, n: [t] })
for (let i = 0; i < 200; i++) { make(); const a = OLD.redactText(W(T())).text, c = NEW.redactText(W(T())).text; if (c.split(v).length > a.split(v).length) break }
for (const [n, x] of [["plain", T()], ["a", JSON.stringify({ a: T() })], ["a+auth", JSON.stringify({ a: T(), auth: B })], ["two strings", JSON.stringify({ a: T(), n: B })], ["obj", W(T())]] as const) {
  console.log("--", n)
  for (const f of ["redact", "redactText", "redactJsonLine"]) console.log(" ", f, "\n    BEFORE", m(OLD[f](x).text), "\n    NEW   ", m(NEW[f](x).text))
}
