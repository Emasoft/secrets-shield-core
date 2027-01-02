// (b) real forms: which versions hide the value.
import { N, val, rnd, b64, hide, show, hidden, fmt, P, T, S } from "./lib.ts"

const q = '"'
const sq = "'"
const bs = "\\"
const out = (name: string, text: string, secret: string, entry: any = "redact") => {
  const r = hidden(text, secret, entry)
  console.log(`${r.NEW ? "ok  " : "MISS"} ${name} [${entry}] ${fmt(r)}\n      in ${show(text)}${r.NEW ? "" : "\n      NEW " + show(N[entry as "redact"](text).text)}`)
}
const pg = (pw: string, host = "db.example.com", port = "5432") => `${host}:${port}:app:admin:${pw}`
const strong = val()
console.log("--- pgpass")
out("control plain", pg(strong), strong)
out("control planted-absent (must be MISS)", "nothing " + strong, strong)
for (const [name, mid] of [["escaped colon", bs + ":"], ["escaped backslash", bs + bs], ["double quote", q], ["single quote", sq], ["space", " "]] as const) {
  const a = val(8), z = val(8)
  const s = hide(a + mid + z)
  out("password with " + name, pg(s), z)
}
{ const v = val(); out("comment behind", pg(v) + " # prod db", v) }
{ const v = val(); out("trailing space", pg(v) + "  ", v) }
{ const v = val(); out("CRLF", pg(v) + "\r\n" + pg(v) + "\r\n", v) }
{ const v = val(); out("BOM first line", "\uFEFF" + pg(v), v) }
{ const v = val(); out("indented (heredoc)", "    " + pg(v), v) }
{ const v = val(); out("ipv6 bare host", pg(v, "::1"), v) }
{ const v = val(); out("ipv6 escaped host", pg(v, `${bs}:${bs}:1`), v) }
{ const v = val(); out("unix socket host", pg(v, "/var/run/postgresql"), v) }
{ const v = val(); out("underscore host", pg(v, "db_primary"), v) }
{ const v = val(); out("user with @ domain", `db:5432:app:admin@corp:${v}`, v) }
{ const v = val(); out("user with escaped backslash", `db:5432:app:CORP${bs}${bs}admin:${v}`, v) }
{ const v = val(); out("echo unquoted >> pgpass", `echo ${pg(v)} >> ~/.pgpass`, v) }
{ const v = val(); out("echo quoted", `echo "${pg(v)}" > ~/.pgpass`, v) }
{ const v = val(); out("other port strong", pg(v, "db", "5555"), v) }
{ const v = hide("kq" + "fjrtyplmnbv"); out("other port lowercase long", pg(v, "db", "5555"), v) }
{ const v = val(); out("grep -n of pgpass", "/home/u/.pgpass:1:" + pg(v), v) }
{ const v = val(); out("cat -n", "     1\t" + pg(v), v) }
{ const v = val(); out("json string of file", JSON.stringify({ content: pg(v) + "\n" + pg(v) }), v, "redactJsonLine") }
{ const v = val(); out("inside text JSON.stringify read as text", JSON.stringify({ content: pg(v) + "\nx" }), v) }

console.log("--- docker")
const login = () => { const pw = val(); return { pw, b: hide(b64("admin:" + pw)) } }
const au = "au" + "th"
{ const l = login(); out("control", `{"auths":{"r.io":{"${au}":"${l.b}"}}}`, l.b) }
{ const l = login(); out("pretty with credHelpers", JSON.stringify({ auths: { "r.io": { [au]: l.b } }, credHelpers: { "g.io": "gcloud" } }, null, 2), l.b) }
{ const l = login(); out("empty auth next to real", JSON.stringify({ auths: { a: { [au]: "" }, b: { [au]: l.b } } }), l.b) }
{ const l = login(); out("url-safe no padding", `{"${au}":"${l.b.replace(/=+$/, "")}"}`, l.b.replace(/=+$/, "")) }
{ const l = login(); out("value on next line", `{\n "${au}":\n    "${l.b}"\n}`, l.b) }
{ const l = login(); out("escaped slash (PHP json)", `{"${au}":"${l.b.slice(0, 6)}${bs}/${l.b.slice(6)}"}`, l.b.slice(6)) }
{ const pw = val(); const b = hide(b64("admin:" + pw + "é")); out("non-ascii password", `{"${au}":"${b}"}`, b) }
{ const b = hide(b64(":" + val())); out("empty user", `{"${au}":"${b}"}`, b) }
{ const b = hide(b64("my user:" + val())); out("user with space", `{"${au}":"${b}"}`, b) }
{ const b = hide(b64("admin:" + val() + "\n")); out("login with newline (echo | base64)", `{"${au}":"${b}"}`, b) }
{ const v = val(30); out("identitytoken", `{"identity${T}":"${v}"}`, v) }
{ const l = login(); out("k8s dockerconfigjson b64", `  .dockerconfigjson: ${hide(b64(JSON.stringify({ auths: { r: { [au]: l.b } } })))}`, b64(JSON.stringify({ auths: { r: { [au]: l.b } } }))) }
{ const l = login(); out("redactDeep-like jsonline", JSON.stringify({ auths: { r: { [au]: l.b } } }), l.b, "redactJsonLine") }
{ const l = login(); out("redactText json", JSON.stringify({ auths: { r: { [au]: l.b } } }), l.b, "redactText") }
{ const l = login(); out("yaml form auth:", `${au}: ${l.b}`, l.b) }

console.log("--- npmrc")
const U = "_" + "au" + "th"
const W = "_" + P
{ const l = login(); out("control", `${U}=${l.b}`, l.b) }
{ const l = login(); out("single quotes", `${U}=${sq}${l.b}${sq}`, l.b) }
{ const l = login(); out("spaces", `${U} = ${l.b}`, l.b) }
{ const l = login(); out("registry", `//registry.npmjs.org/:${U}="${l.b}"`, l.b) }
{ const l = login(); out("config set", `npm config set ${U} "${l.b}"`, l.b) }
{ const l = login(); out("config set -- equals key quoted", `npm config set "//r/:${U}" "${l.b}"`, l.b) }
{ const l = login(); out("comment behind", `${U}=${l.b} ; ci`, l.b) }
{ const l = login(); out("CRLF", `${U}=${l.b}\r\nalways-${au}=true\r\n`, l.b) }
{ const l = login(); out("semicolon directly", `${U}=${l.b};x`, l.b) }
{ const l = login(); out("dot behind (prose)", `the line was ${U}=${l.b}.`, l.b) }
{ const l = login(); out("yarn npmAuthIdent b64", `npm${"Au"}thIdent: "${l.b}"`, l.b) }
{ const v = val(); out("yarn npmAuthIdent plain", `npm${"Au"}thIdent: "admin:${v}"`, v) }
{ const v = val(); out("yarn npmAuthIdent unquoted", `  npm${"Au"}thIdent: admin:${v}`, v) }
{ const v = val(30); out("yarn npmAuthToken", `  npm${"Au"}th${"To"}ken: ${v}`, v) }
{ const l = login(); out("env NPM_CONFIG__AUTH", `NPM_CONFIG_${U.toUpperCase()}=${l.b}`, l.b) }
{ const l = login(); out("env npm_config__auth", `export npm_config_${U}=${l.b}`, l.b) }
{ const l = login(); out("cli --_auth=", `npm publish --${U}=${l.b}`, l.b) }
{ const pw = val(); const b = hide(b64(pw)); out("_password control", `//r/:${W}=${b}`, b) }
{ const pw = val(); const b = hide(b64(pw + " x\t")); out("_password with tab", `//r/:${W}=${b}`, b) }
{ const pw = val(); const b = hide(Buffer.from(pw + "é", "utf8").toString("base64")); out("_password non-ascii", `//r/:${W}=${b}`, b) }
{ const l = login(); out("json string in Dockerfile echo", `RUN echo "//r/:${U}=${l.b}" > .npmrc`, l.b) }

console.log("--- kube / keys")
const head = (kind: string) => "-----BEGIN " + kind + "PRIVATE" + " KEY-----\n"
const keyOf = (kind: string) => hide(b64((kind === "PGP " ? "-----BEGIN PGP PRIVATE" + " KEY BLOCK-----\n" : head(kind)) + rnd(300) + "\n"))
const wrap = (s: string, w: number) => s.match(new RegExp(`.{1,${w}}`, "g"))!
const kd = "client-key-" + "data"
for (const k of ["", "RSA ", "EC ", "DSA ", "OPENSSH ", "ENCRYPTED ", "PGP "]) { const v = keyOf(k); out("one line " + (k || "plain"), `    ${kd}: ${v}`, v) }
for (const [name, w, eol, lead] of [["wrap 64 LF", 64, "\n", "      "], ["wrap 76 CRLF", 76, "\r\n", "      "], ["wrap 64 list item", 64, "\n", "    - "], ["wrap 48", 48, "\n", "      "]] as const) {
  const v = keyOf("RSA "); const parts = wrap(v, w)
  parts.forEach(p => hide(p))
  const text = `    ${kd}: >-${eol}` + parts.map(p => lead + p).join(eol) + eol + "kind: Config"
  const got = N.redact(text).text
  const left = parts.filter(p => got.includes(p)).length
  console.log(`${left ? "MISS" : "ok  "} ${name}: ${left} of ${parts.length} lines left`)
}
{
  const v = keyOf("RSA "); const parts = wrap(v, 64)
  for (const [name, text] of [
    ["JSON escaped wrap", JSON.stringify({ k: parts.join("\n") })],
    ["shell backslash wrap", parts.join(" \\\n")],
    ["quoted yaml wrap backslash", `k: "` + parts.join("\\\n    ") + `"`],
    ["diff added lines", parts.map(p => "+      " + p).join("\n")],
    ["cat -n lines", parts.map((p, i) => `     ${i + 1}\t` + p).join("\n")],
  ] as const) {
    const got = N.redact(text).text
    const left = parts.filter(p => got.includes(p)).length
    console.log(`${left ? "MISS" : "ok  "} ${name}: ${left} of ${parts.length} lines left`)
    const gl = N.redactJsonLine(text).text
    if (name === "JSON escaped wrap") console.log(`     redactJsonLine: ${parts.filter(p => gl.includes(p)).length} left`)
  }
}
{ const v = hide(b64("\n" + head("RSA ") + rnd(200))); out("blank line before BEGIN", `${kd}: ${v}`, v) }
{ const v = hide(b64("Bag Attributes\n" + head("") + rnd(200))); out("bag attributes before BEGIN", `tls.key: ${v}`, v) }

console.log("--- yaml block")
const blk = (name: string, text: string, v: string, entry: any = "redact") => out(name, text, v, entry)
const pw = P
{ const v = val(); blk("control", `${pw}: |\n  ${v}\n`, v) }
{ const v = val(); blk("in list, first key", `- ${pw}: |\n    ${v}\n- a: b\n`, v) }
{ const v = val(); blk("list item of blocks", `${pw}s:\n  - |\n    ${v}\n`, v) }
{ const v = val(); blk("comment behind sign", `${pw}: |- # prod\n  ${v}\n`, v) }
{ const v = val(); blk("double quoted key", `"db.${pw}": |\n  ${v}\n`, v) }
{ const v = val(); blk("single quoted key", `'${pw}': >-\n  ${v}\n`, v) }
{ const v = val(); blk("key with slash", `app.io/${pw}: |\n  ${v}\n`, v) }
{ const v = val(); blk("blank line before value", `${pw}: |\n\n  ${v}\n`, v) }
{ const v = val(); blk("two documents", `a: 1\n---\n${pw}: |\n  ${v}\n---\nb: 2\n`, v) }
{ const v = val(); blk("end of file no newline", `${pw}: |\n  ${v}`, v) }
{ const v = val(); blk("CRLF", `${pw}: |\r\n  ${v}\r\nuser: x\r\n`, v) }
{ const v = val(); blk("comment line after, indented", `a:\n  ${pw}: |\n    ${v}\n    # rotated\n`, v) }
{ const v = val(); blk("comment line after at deeper than key", `a:\n${pw}: |\n    ${v}\n  # rotated\nb: 1`, v) }
{ const v = val(); blk("nested under data: |", `data: |\n  ${pw}: |\n    ${v}\n`, v) }
{ const v = val(); blk("nested configmap", `kind: ConfigMap\ndata:\n  app.yaml: |\n    db:\n      ${pw}: |\n        ${v}\n`, v) }
{ const v = val(); blk("after another block whose first line is a key", `script: |\n  ${pw}: |\n    ${v}\n`, v) }
{ const v = val(); blk("tag before sign", `${pw}: !!str |\n  ${v}\n`, v) }
{ const v = val(); blk("anchor before sign", `${pw}: &pw |\n  ${v}\n`, v) }
{ const v = val(); blk("space before colon", `${pw} : |\n  ${v}\n`, v) }
{ const v = val(); blk("diff added", `+${pw}: |\n+  ${v}\n`, v) }
{ const v = val(); blk("cat -n", `     1\t${pw}: |\n     2\t  ${v}\n`, v) }
{ const v = val(); blk("value with space (passphrase)", `${pw}: |\n  ${v} ${val()}\n`, v) }
{ const v = val(); blk("PGPASSWORD", `env:\n  PG${P.toUpperCase()}: |\n    ${v}\n`, v) }
{ const v = val(); blk("apiKey camel", `apiKey: |\n  ${v}\n`, v) }
{ const v = val(); blk("camel dbPassword", `dbPassword: |\n  ${v}\n`, v) }
{ const v = val(); blk("two blocks in a row", `${pw}: |\n  ${val()}\n${T}: |\n  ${v}\n`, v) }
{ const v = val(); blk("JSON string yaml", JSON.stringify({ c: `${pw}: |\n  ${v}\n` }), v, "redactJsonLine") }
{ const v = val(); blk("JSON string yaml read as text", JSON.stringify({ c: `${pw}: |\n  ${v}\n` }), v) }
