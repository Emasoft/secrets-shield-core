// (c) full redact, NEW against BEFORE. argv: shape name, sizes in KB.
import { N, B, val, b64, P } from "./lib"

const bs = "\\"
const v = val()
const au = "au" + "th"
const head = b64("-----BEGIN " + "PRIVATE" + " KEY-----\n" + "x".repeat(400))
const line64 = head.slice(0, 64)
const login = b64("admin:" + v)
const U = "_" + au
const shapes: Record<string, [string, string?]> = {
  "backslashes-auth": [bs, au], "key-lines": [line64 + "\n"], "a:": ["a:"], "pipe": ["|"], "keyhead": ["LS0tLS1CRUdJTi"], "spaces": [" "], "digits": ["1"],
  "pgpass": [`db:5432:app:admin:${v}\n`], "docker": [`"${au}":"${login}",`], "npm": [`${U}=${login}\n`], "yaml": [`${P}: |\n  ${v}\n`],
}
const ms = (f: () => void) => { const s = process.cpuUsage(); f(); const u = process.cpuUsage(s); return Math.round((u.user + u.system) / 1000) }
const [name, ...kbs] = process.argv.slice(2)
const [unit, prefix = ""] = shapes[name!]!
const t0 = Date.now()
for (const [label, mod] of [["BEFORE", B], ["NEW", N]] as const) {
  const row: string[] = []
  for (const kb of kbs.map(Number)) {
    if (Date.now() - t0 > 30000) { row.push("skipped(budget)"); continue }
    const text = prefix + unit.repeat(Math.ceil((kb * 1024) / unit.length))
    const t = ms(() => mod.redact(text))
    row.push(`${kb}K:${t}ms`)
    if (t > 6000) break
  }
  console.log(name!.padEnd(18), label.padEnd(7), row.join("  "))
}
