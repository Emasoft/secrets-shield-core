// CPU time of one folder's core over the same texts: bun bench.ts <folder> <mode>. mode: hit (texts that the new pass changes) or plain (source files of VERSIONS/c938f4b8, no credential files).
import { readdirSync, readFileSync, statSync } from "node:fs"
const M = (await import(process.argv[2] + "/core/patterns.ts")) as any
const b = (t: string) => Buffer.from(t).toString("base64"), pw = ["pass", "word"].join("")
const T: string[] = []
if (process.argv[3] === "hit") {
  let s = 12345
  const r = (k: number) => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s % k }
  const word = () => Array.from({ length: 5 + r(12) }, () => "abcdefghkmnpqrstuvwxyzABCDEFGH23456789"[r(38)]).join("") + ["7", "Q"].join("")
  for (let i = 0; i < 150; i++) {
    const v = word(), w = word(), t = `h.io:5432:a:b:${v}\n_auth=${b("u:" + v)}\n${pw}: |\n  ${w}\nmysql -p${w} \x1b[31m${v}`
    T.push(t, JSON.stringify({ a: t, auth: b("u:" + v), n: [t] }))
  }
} else {
  const walk = (d: string) => { for (const x of readdirSync(d, { withFileTypes: true })) { const p = d + "/" + x.name; if (x.isDirectory()) { if (!/^(node_modules|\.git|tests|reports|design)$/.test(x.name)) walk(p) } else if (/\.(ts|md|json)$/.test(x.name) && statSync(p).size < 40000) T.push(readFileSync(p, "utf8")) } }
  walk("VERSIONS/c938f4b8")
  T.length = Math.min(T.length, 60)
}
const time = () => { const a = process.cpuUsage(); for (const t of T) { M.redact(t); M.redactText(t); M.redactJsonLine(t) } return process.cpuUsage(a).user / 1000 }
time()
let best = Infinity
for (let i = 0; i < 3; i++) best = Math.min(best, time())
console.log(JSON.stringify({ texts: T.length, chars: T.reduce((n, t) => n + t.length, 0), cpuMs: Math.round(best) }))
