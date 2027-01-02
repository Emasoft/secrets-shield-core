const OLD = (await import("VERSIONS/62f197ed/core/patterns.ts")) as any
const word = () => Array.from({ length: 5 + Math.floor(Math.random() * 12) }, () => "abcdefghkmnpqrstuvwxyzABCDEFGH23456789"[Math.floor(Math.random() * 38)]).join("") + ["7", "Q"].join("")
const mk = (k: string) => `[JANITOR-REDACTED:${k}]`
let v = "", B = ""
for (let i = 0; i < 300; i++) { v = word(); B = Buffer.from("u:" + v).toString("base64"); const t = `s://u:${mk("url-password")}@${B}mysql ${mk("url-password")}curl -u:${v}`; if (!OLD.redact(t).text.includes(v)) break }
const m = (t: string) => JSON.stringify(t.replaceAll(B, "<B>").replaceAll(v, "<v>").replace(/JANITOR-REDACTED/g, "JR"))
for (const first of [B, mk("assignment")]) {
  const t = `s://u:${mk("url-password")}@${first}mysql ${mk("url-password")}curl -u:${v}`
  console.log("redact   ", m(OLD.redact(t).text))
  console.log("  pair   ", m(OLD.redact(`"a":${JSON.stringify(t)}`).text))
  console.log("  jsonl  ", m(OLD.redactJsonLine(JSON.stringify({ a: t })).text))
}
