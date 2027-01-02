// (c) CPU time of the pass alone (judges stubbed to true) at 50..400 KB.
import { credentialSpans } from "VERSIONS/c938f4b8/core/credential-files.ts"
import { val, b64, P } from "./lib"

const bs = "\\"
const v = val()
const login = b64("admin:" + v)
const au = "au" + "th"
const head = b64("-----BEGIN " + "PRIVATE" + " KEY-----\n" + "x".repeat(400))
const line64 = head.slice(0, 64)
const U = "_" + au
const shapes: [string, string, string?][] = [
  ["a:", "a:"], ["pipe", "|"], ["keyhead-prefix", "LS0tLS1CRUdJTi"], ["spaces", " "], ["digits", "1"], ["newlines", "\n"], ["quotes", '"'],
  ["pgpass lines", `db:5432:app:admin:${v}\n`], ["pgpass almost", `db:5432:app:admin:${v} \n`], ["pgpass quoted", `"db:5432:a:b:${v}"`], ["pgpass long host", "a.", '"'], ["quote host", `"a:1:b:c:d`],
  ["docker", `"${au}":"${login}",`], ["docker almost", `"${au}":"${login} `], ["docker spaces", `"${au}"        :`], ["backslashes (has auth)", bs, au], ["backslash-quote (has auth)", bs + '"', au],
  ["npm", `${U}=${login}\n`], ["npm almost", `${U}=${login}.\n`], ["npm spaces", `${U}` + " ".repeat(200) + "\n"], ["npm one long space run", " ", U],
  ["yaml block", `${P}: |\n  ${v}\n`], ["yaml almost", `${P}: |\n  ${v}\n    x\n`], ["yaml header only", `a: |\n`], ["yaml lead spaces", " ", `${P}: |`], ["yaml dashes", "- ", `: |`],
  ["yaml blank after value", "\n", `${P}: |\n  ${v}`], ["yaml comment run", "#", `${P}: | #`], ["yaml hash lines", `${P}: | #x`],
  ["key one", head + "\n"], ["key wrapped", line64 + "\n" + ("A".repeat(64) + "\n").repeat(5)], ["key lines of heads (64)", line64 + "\n"], ["key heads same line", line64 + " "], ["key then spaces", " ", line64 + "\n"], ["key full lines", "A".repeat(64) + "\n", line64 + "\n"],
  ["key then blank lines", "\n", line64],
]
const ms = (f: () => void) => { const s = process.cpuUsage(); f(); const u = process.cpuUsage(s); return Math.round((u.user + u.system) / 1000) }
const only = process.argv.slice(2)
const t0 = Date.now()
for (const [name, unit, prefix = ""] of shapes) {
  if (only.length && !only.includes(name)) continue
  const row: string[] = []
  for (const kb of [50, 100, 200, 400]) {
    if (Date.now() - t0 > 40000) { row.push("skipped(budget)"); continue }
    const text = prefix + unit.repeat(Math.ceil((kb * 1024) / unit.length))
    let n = 0
    const t = ms(() => { n = credentialSpans(text, () => true, () => true).length })
    row.push(`${kb}K:${t}ms/${n}`)
    if (t > 3000) break
  }
  console.log(name.padEnd(28), row.join("  "))
}
