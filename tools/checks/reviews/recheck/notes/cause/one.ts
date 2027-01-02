const NEW = (await import((process.env.NEW ?? "VERSIONS/c938f4b8") + "/core/patterns.ts")) as any
const OLD = (await import("VERSIONS/62f197ed/core/patterns.ts")) as any
const word = () => Array.from({ length: 5 + Math.floor(Math.random() * 12) }, () => "abcdefghkmnpqrstuvwxyzABCDEFGH23456789"[Math.floor(Math.random() * 38)]).join("") + ["7", "Q"].join("")
const pw = ["pass", "word"].join("")
const tally: Record<string, number> = {}
let shown = false
for (let i = 0; i < 300; i++) {
  const v = word(), w = word(), B = Buffer.from("u:" + v).toString("base64")
  const T = `https://u:${w}@h/${pw}=${w}  ${pw}: >-\n    ${v}\n    ${w}h.io:5432:a:b:${v}curl -u a:${v}_auth=${B}_auth=${B}mysql -p${w}curl -u a:${v}`
  const x = JSON.stringify({ a: T, auth: B, n: [T] })
  for (const f of ["redact", "redactText", "redactJsonLine"]) {
    const a = OLD[f](x).text as string, c = NEW[f](x).text as string
    if (c.split(v).length > a.split(v).length) {
      tally[f] = (tally[f] ?? 0) + 1
      if (!shown) { shown = true; const m = (t: string) => t.replaceAll(B, "<B>").replaceAll(v, "<v>").replaceAll(w, "<w>").replace(/JANITOR-REDACTED/g, "JR"); console.log(f, "\nBEFORE", JSON.stringify(m(a)), "\nNEW", JSON.stringify(m(c))) }
    }
  }
}
console.log(JSON.stringify(tally))
