// Prototype check: patched copy against the frozen pass, results and time; plus the two-regex .pgpass.
import * as O from "VERSIONS/c938f4b8/core/credential-files.ts"
import * as F from "./patched"
import { N, val, b64, rnd, P } from "./lib"

const bs = "\\"
const au = "au" + "th"
const v = val()
const login = b64("admin:" + v)
const head = b64("-----BEGIN RSA " + "PRIVATE" + " KEY-----\n" + rnd(300))
const chunks = head.match(/.{1,64}/g)!
const yes = () => true
const run = (m: typeof O, t: string) => JSON.stringify(m.credentialSpans(t, yes, yes))
const same: [string, string][] = [
  ["yaml", `${P}: |\n  ${v}\nuser: x\n`], ["yaml multi", `${P}: |\n  ${v}\n  more\n`], ["yaml two", `${P}: |\n  ${v}\ntoken: |\n  ${v}\n`],
  ["key wrap", `k: >\n  ${chunks.join("\n  ")}\n`], ["keys in a row", (head.slice(0, 64) + "\n").repeat(20)], ["docker esc", JSON.stringify(JSON.stringify({ [au]: login }))], ["docker", `{"${au}":"${login}"}`],
]
console.log("CONTROL (planted difference seen):", run(O, `${P}: |\n\n  ${v}\n`) !== run(F, `${P}: |\n\n  ${v}\n`))
for (const [n, t] of same) console.log("same", n, run(O, t) === run(F, t))
for (const [n, t] of [["nested", `data: |\n  ${P}: |\n    ${v}\n`], ["script", `script: |\n  ${P}: |\n    ${v}\n`], ["blank line", `${P}: |\n\n  ${v}\n`]]) console.log("fixed", n, "old", run(O, t!) !== "[]", "new", run(F, t!) !== "[]")
const ms = (f: () => void) => { const s = process.cpuUsage(); f(); const u = process.cpuUsage(s); return Math.round((u.user + u.system) / 1000) }
for (const [name, unit, prefix = ""] of [["backslashes", bs, au], ["key lines", head.slice(0, 64) + "\n"], ["yaml blank run", "\n", `${P}: |`], ["yaml headers blank", `a: |\n\n\n`], ["yaml header spaces", "    \n", `${P}: |\n`]] as const) {
  const row = [50, 100, 200, 400].map(kb => { const t = prefix + unit.repeat(Math.ceil((kb * 1024) / unit.length)); return `${kb}K:${ms(() => F.credentialSpans(t, yes, yes))}ms` })
  console.log("time", name, row.join(" "))
}
// .pgpass: one reading for a bare line (escapes, quotes allowed), one for a quoted string closed by the same quote
const HOST = String.raw`(?:\*|[A-Za-z0-9_][A-Za-z0-9_.-]{0,252}|\[[0-9a-fA-F:]{2,45}\])`
const MID = String.raw`:(\*|\d{1,5}):[A-Za-z0-9_.*$-]{1,63}:[A-Za-z0-9_.*$@+-]{1,63}:`
const LINE = new RegExp(String.raw`^[ \t]*${HOST}${MID}((?:\\[^\r\n]|[^\s:\\]){3,200})(?=[ \t]*\r?$)`, "gm")
const pg = (p: string) => `db:5432:app:admin:${p}`
for (const [n, p] of [["colon", v + bs + ":" + v], ["dquote", v + '"' + v], ["squote", v + "'" + v]]) {
  const m = [...pg(p!).matchAll(LINE)]
  console.log("pgpass line", n, "whole:", m[0]?.[2] === p, "| frozen hides whole:", !N.redact(pg(p!)).text.includes(v))
}
const prow = [50, 100, 200, 400].map(kb => { const t = pg("a" + (bs + bs)).repeat(1) + ("\n" + "db:5432:a:b:" + "x".repeat(199) + " ").repeat(kb * 5); return `${kb}K:${ms(() => [...t.matchAll(LINE)])}ms` })
console.log("time pgpass LINE", prow.join(" "))
