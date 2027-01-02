const which = process.argv[2] ?? "trace"
const M = (await import(`../${which}/core/patterns.ts`)) as any
const word = () => Array.from({ length: 5 + Math.floor(Math.random() * 12) }, () => "abcdefghkmnpqrstuvwxyzABCDEFGH23456789"[Math.floor(Math.random() * 38)]).join("") + ["7", "Q"].join("")
const OLD = (await import("VERSIONS/62f197ed/core/patterns.ts")) as any, NEW = (await import("VERSIONS/c938f4b8/core/patterns.ts")) as any
const pw = "passwd"
let v = "", w = "", x = ""
for (let i = 0; i < 300; i++) { v = word(); w = word(); x = JSON.stringify({ a: `${v}mysql -p${w}"${pw}":"${v}"h:9:a:b:${v}\x1b[31m` }); if (NEW.redactJsonLine(x).text.split(w).length > OLD.redactJsonLine(x).text.split(w).length) break }
const m = (t: string) => JSON.stringify(t.replaceAll(v, "<v>").replaceAll(w, "<w>").replace(/JANITOR-REDACTED/g, "JR"))
;(globalThis as any).TR = (tag: string, ...a: unknown[]) => { if (tag === "into" && a[1] === a[2]) return; console.log(tag, ...a.map(e => typeof e === "string" ? m(e) : e)) }
console.log("END", m(M.redactJsonLine(x).text))
