// CPU cost of a long run beside a hidden value. argv: tree, part, parts, [n]
const [, , v, part, parts, size, only, doorset] = process.argv // only: comma list of fills; doorset: redact,redactText,deepKey,jsonLine
const m = await import(`${process.env.VERSIONS}/r06${v}/core/patterns.ts`) as any
const A = await import(`${process.env.VERSIONS}/r06${v}/core/ansi.ts`) as any, U = v === "v4" ? {} as any : await import(`${process.env.VERSIONS}/r06${v}/core/unlabeled.ts`) as any
const n = Number(size ?? 16384), S = "Zq7Lm4" + "Rt9Wx2kVb8"
const fills: Record<string, string> = { sp: " ", tab: "\t", comma: ",", cs: ", ", sc: " ,", mix: " \t", nl: "\n", crlf: "\r\n", nbsp: "\u00a0", wn: "\\n", wt: "\\t", spn: " \\n", cr: "\r", bs: " \\", col: " :", eq: "= " }
const heads: Record<string, string> = {
  none: "", inl: `x password='${S}' `, inlq: `x password='${S}' y='`, open: `x password='`, asg: `password=${S}`, asgO: `password=`, name: `password`, nameq: `"password"`, jpair: `{"password":"${S}",`, jname: `{"password"`, jcol: `{"password":`,
  jin: `{"a":"password='${S}' `, jesc: `{"a":"{\\"b\\":\\"password=${S}`, jkey: `{"password=`, jkeyc: `{"token:`, call: `f("password"`, callc: `f("password",`, callo: `f(`, curl: `curl -u a:${S} `, curlo: `curl -u`, curlh: `curl -b `, ssh: `sshpass -p`, docker: `docker login -p ${S} `, mysql: `mysql -p${S} "`,
  conn: `Server=h;Password=${S};`, conno: `x;Password`, cookie: `Cookie: session=${S};`, cookieo: `Cookie:`, cookies: `Cookie: session="a `, bearer: `Authorization: Bearer ${S}`, bearero: `Authorization: Bearer`, basic: `Authorization`, conf: `npm config set password ${S} `, confo: `config`, netrc: `machine h login u password ${S} `, netrco: `machine h login`, flag: `--password ${S} `, flago: `--password`,
  exp: `export `, expk: `password: string`, aws: `aws_secret_access_key`, ses: `"SessionToken"`, npmrc: `//r/:_authToken`, pk: `-----BEGIN `, brk: `[INFO] {"a":1} password='${S}' `, brk8: `[[[[[[[[ password='${S}' `, esc: `\x1b[31mpassword='${S}'\x1b[0m `, esco: `password=\x1b[31m`, gl: `"_gitlab_session"`, val: `"value": "${"ab12".repeat(8)}"`, ssk: `ssh-rsa`, url: `https://u:${S}@h/?token=${S} `, yaml: `password: |`, md: `| password | ${S} |`,
}
const tails: Record<string, string> = { none: "", y: "y", q: "'", dq: '"', jend: 'y"}', jend2: '"}', eq: "=", colv: `: "${S}"`, comma: ",y", val: `=${S}`, brk: "}]", quoteval: `"${S}"`, bslash: "\\", nl: "\nx" }
const cost = (f: () => unknown) => { const c = process.cpuUsage(); try { f() } catch {} const d = process.cpuUsage(c); return (d.user + d.system) / 1000 }
for (let i = 0; i < 30; i++) m.redactText(heads.jin + " ".repeat(200) + 'y"}')
let k = 0, runs = 0, last = ''; const stop = Date.now() + 50000; const use = new Set((doorset ?? 'redactText').split(',')); const fs = (only ?? 'sp').split(','); const limit = Number(process.env.LIMIT ?? 25)
for (const [h, head] of Object.entries(heads)) {
  if (k++ % Number(parts) !== Number(part)) continue
  for (const [f, fill] of Object.entries(fills).filter(([f]) => fs.includes(f))) for (const [t, tail] of Object.entries(tails)) {
    const s = head + fill.repeat(Math.ceil(n / fill.length)) + tail
    const doors: [string, () => unknown][] = [["asKey", () => m.redactText(JSON.stringify({ [s]: S }))], ["asValue", () => m.redactText(JSON.stringify({ password: s, b: s.slice(1) }))], ["ansi", () => A.redactAnsi("\x1b[1m" + s)], ["unl", () => U.redactUnlabeled(s)], ["redact", () => m.redact(s)], ["redactText", () => m.redactText(s)], ["deepKey", () => m.redactDeep({ [s]: S, b: 1 })]]
    try { JSON.parse(s); doors.push(["jsonLine", () => m.redactJsonLine(s)]) } catch {}
    if (Date.now() > stop) { console.log('STOPPED at', h, f, t); process.exit(1) }
    for (const [d, g] of doors) { if (!use.has(d)) continue; runs++; let c = cost(g); if (c > limit) c = Math.min(c, cost(g), cost(g)); if (c > limit) console.log("SLOW", h, f, t, d, Math.round(c)) }
  }
  if (Date.now() > stop) { console.log("STOPPED at", h); break }
}
console.log("done", v, part, "runs", runs)
