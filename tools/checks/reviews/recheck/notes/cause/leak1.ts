// Reduces the first leak to its smallest text with the same method as min.ts, and prints masked outputs. bun leak1.ts
const NEW = (await import("VERSIONS/c938f4b8/core/patterns.ts")) as any, OLD = (await import("VERSIONS/62f197ed/core/patterns.ts")) as any
const word = () => Array.from({ length: 5 + Math.floor(Math.random() * 12) }, () => "abcdefghkmnpqrstuvwxyzABCDEFGH23456789"[Math.floor(Math.random() * 38)]).join("") + ["7", "Q"].join("")
const pw = ["pass", "word"].join("")
let v = "", w = "", B = ""
const mask = (t: string) => t.replaceAll(B, "<B>").replaceAll(v, "<v>").replaceAll(w, "<w>").replace(/JANITOR-REDACTED/g, "JR")
const forms: Array<[string, () => string]> = [
  ["full", () => `https://u:${w}@h/${pw}=${w}  ${pw}: >-\n    ${v}\n    ${w}h.io:5432:a:b:${v}curl -u a:${v}_auth=${B}_auth=${B}mysql -p${w}curl -u a:${v}`],
  ["earlier minimum", () => `s://u:${w}@${B}mysql ${w}curl -u:${v}`],
  ["candidate", () => `${B}mysql -p${w}curl -u a:${v}`],
]
for (const [name, T] of forms) {
  const n: Record<string, number> = {}
  let sample = ""
  for (let i = 0; i < 60; i++) {
    v = word(); w = word(); B = Buffer.from("u:" + v).toString("base64")
    const x = JSON.stringify({ a: T(), auth: B })
    const a = OLD.redactText(x).text as string, c = NEW.redactText(x).text as string
    const key = `BEFORE shows ${a.includes(v) ? 1 : 0}, NEW shows ${c.includes(v) ? 1 : 0}`
    n[key] = (n[key] ?? 0) + 1
    if (!a.includes(v) && c.includes(v) && !sample) sample = JSON.stringify(mask(x)) + "\n    BEFORE " + mask(a) + "\n    NEW    " + mask(c)
  }
  console.log(name, JSON.stringify(n), "\n   ", sample)
}
