// (d) state: twice, second run, overlaps, redactDeep, redactAnsi, propagation, JSON validity.
import { credentialSpans } from "VERSIONS/c938f4b8/core/credential-files.ts"
import { N, B, V4, NA, BA, val, b64, hide, show, rnd, P, T } from "./lib"

const au = "au" + "th"
const U = "_" + au
const W = "_" + P
const pwv = val()
const login = hide(b64("admin:" + pwv))
const head = "-----BEGIN RSA " + "PRIVATE" + " KEY-----\n"
const key = hide(b64(head + rnd(300)))
const k = key.match(/.{1,64}/g)!
k.forEach(hide)
const v = val()
const forms: Record<string, string> = {
  pgpass: `db:5432:app:admin:${v}\n`,
  docker: `{"auths":{"r":{"${au}":"${login}"}}}`,
  npm: `//r/:${U}=${login}\n`,
  npmpw: `//r/:${W}=${b64(v)}\n`,
  key: `client-key-data: ${key}\n`,
  keywrap: `k: >\n  ${k.join("\n  ")}\n`,
  yaml: `${P}: |\n  ${v}\nuser: x\n`,
}
hide(b64(v))
console.log("--- twice / second run")
for (const [name, text] of Object.entries(forms)) {
  const a = N.redact(text), a2 = N.redact(text), again = N.redact(a.text)
  const aj = N.redactJsonLine(text.startsWith("{") ? text : JSON.stringify({ c: text }))
  const aj2 = N.redactJsonLine(aj.text)
  const at = N.redactText(a.text)
  console.log(name.padEnd(8), "same twice:", a.text === a2.text, "| second run same:", again.text === a.text, "hits2:", JSON.stringify(again.hits), "| json second:", aj2.text === aj.text, JSON.stringify(aj2.hits), "| redactText second:", at.text === a.text, "| hits", JSON.stringify(a.hits), "| BEFORE hits", JSON.stringify(B.redact(text).hits))
}
console.log("--- redactDeep with keys")
for (const [name, obj] of [["pw+auth", { [P]: v, [au]: login }], ["nested docker", { auths: { r: { [au]: login } } }], ["npm key", { [U]: login }], ["content", { content: forms.pgpass, f: forms.yaml }], ["key data", { "client-key-data": key }], ["auth b64 plain word", { [au]: "required" }], ["_password key", { [W]: hide(b64(v)) }]] as const) {
  const n = N.redactDeep(obj), bf = B.redactDeep(obj)
  console.log(name, "NEW", show(JSON.stringify(n.value)), JSON.stringify(n.hits), "\n      BEF", show(JSON.stringify(bf.value)), JSON.stringify(bf.hits), "| second same", JSON.stringify(N.redactDeep(n.value).value) === JSON.stringify(n.value))
}
console.log("--- ansi")
for (const [name, text] of Object.entries(forms)) {
  for (const [cn, col] of [["line colour", text.replace(/^(.+)$/gm, "\x1b[32m$1\x1b[0m")], ["value colour", text.replace(v, `\x1b[01;31m\x1b[K${v}\x1b[m\x1b[K`).replace(login, `\x1b[31m${login}\x1b[0m`).replace(key, `\x1b[31m${key}\x1b[0m`)]] as const) {
    if (col === text) continue
    const n: any = NA.redactAnsi(col), bf: any = BA.redactAnsi(col)
    const out = typeof n === "string" ? n : n.text
    const bo = typeof bf === "string" ? bf : bf.text
    const plain = out.replace(/\x1b\[[0-9;]*[mK]/g, "")
    const left = [v, login, key, b64(v), ...k].filter(s => text.includes(s) && plain.includes(s)).length
    console.log(name.padEnd(8), cn.padEnd(12), left ? "SHOWN" : "hid", "| BEFORE changed:", bo !== col, left ? "\n      " + show(out) : "")
  }
}
console.log("--- propagation of an ordinary value to its other places")
for (const [name, text] of [
  ["yaml pwd dir", `pwd: |\n  /var/lib/appdata\nvolume: /var/lib/appdata\n`],
  ["yaml secrets block", `secrets: |\n  id=npmrc,src=.npmrc\nrun: id=npmrc,src=.npmrc\n`],
  ["yaml token ref", `token: |\n  GIT_AUTH_TOKEN\nenv: GIT_AUTH_TOKEN\n`],
  ["grep line", `config.py:6432:class:Meta:abstract_base=True1\nother: abstract_base=True1\n`],
  ["pgpass log", `db:5432:LOG:statement:checkpoint_completed\nnext checkpoint_completed at noon\n`],
] as const) {
  const a = N.redact(text)
  console.log(name, show(a.text), JSON.stringify(a.hits), "BEFORE hits", JSON.stringify(B.redact(text).hits))
}
console.log("--- JSON lines that must still parse")
let bad = 0, n = 0
const frags = [`db:5432:a:b:${v}`, `db:5432:a:b:${v}\\`, `x "db:5432:a:b:${v}" y`, `"${au}":"${login}"`, `\\"${au}\\":\\"${login}\\"`, `${U}=${login}`, `${U}="${login}"`, `${P}: |\n  ${v}\n`, `${key}`, `h:5432:a:b:ab\\ncd${v}`, `"db:5432:a:b:${v}\\n"`, `db:5432:a:b:${v}\u2028x`]
for (const f of frags) {
  for (const line of [JSON.stringify({ c: f }), JSON.stringify([f, 1]), JSON.stringify({ [P]: f }), JSON.stringify(JSON.stringify({ c: f }))]) {
    n++
    for (const fn of ["redactJsonLine", "redact", "redactText"] as const) {
      try { JSON.parse(N[fn](line).text) } catch { bad++; console.log("BROKEN", fn, show(line), show(N[fn](line).text)) }
    }
  }
}
console.log("json lines", n, "broken", bad)
console.log("--- overlap: a block line that also starts a wrapped key")
{
  const a = `${P}: |\n  x=${k[0]}\n${k.slice(1).join("\n")}\n`
  const spans = credentialSpans(a, () => true, () => true)
  console.log(spans.map(s => `${s.kind}@${s.start}-${s.end}`).join(" "))
  const out = N.redact(a).text
  console.log("redact: key lines left", k.filter(l => out.includes(l)).length, "of", k.length, "| BEFORE", k.filter(l => B.redact(a).text.includes(l)).length)
}
console.log("--- key followed by a plain word line")
for (const tail of ["done", "else", "kind", "EOF1"]) {
  const t = `k=$(cat <<EOF\n${k.slice(0, -1).join("\n")}\n${"A".repeat(64)}\n${tail}\n`
  console.log(tail, "word kept:", N.redact(t).text.includes("\n" + tail))
}
