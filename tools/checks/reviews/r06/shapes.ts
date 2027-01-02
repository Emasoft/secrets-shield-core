// Repeated and structured shapes: CPU at n and 2n (best of 3); ratio near 4 is quadratic. argv: tree
const v = process.argv[2]!, m = await import(`${process.env.VERSIONS}/r06${v}/core/patterns.ts`) as any
const S = "Zq7Lm4" + "Rt9Wx2kVb8", B = (n: number, c = " ") => c.repeat(Math.max(0, Math.floor(n / c.length)))
const shapes: Record<string, (n: number) => string> = {
  manyValsBlanks: n => (`x password='${S}'` + B(200)).repeat(n / 230) , manyVals1: n => `x password='${S}' `.repeat(n / 29),
  manyValsHalf: n => `x password='${S}' `.repeat(n / 58) + B(n / 2) + "y", manyValsTail: n => B(n / 2) + ` x password='${S}'`.repeat(n / 58),
  sqrt: n => { const k = Math.floor(Math.sqrt(n)); return (`x password='${S}'` + B(k)).repeat(n / (k + 29)) + "y" },
  jsonManyKeys: n => `{` + Array.from({ length: n / 60 }, (_, i) => `"k${i}":"password=${S}"${B(20)}`).join(",") + `}`,
  jsonBlanksBetween: n => `{"a":"x password='${S}' "${B(n)},"b":1}`, jsonBlankPrefix: n => B(n) + `{"a":"x password='${S}' "}`, jsonBlankSuffix: n => `{"a":"x password='${S}' "}` + B(n), jsonBlankSuffixComma: n => `"a":"x password='${S}' "` + B(n) + ",",
  jsonArrayBlank: n => `[` + `"x password='${S}'"${B(50)},${B(50)}`.repeat(n / 130) + `1]`,
  nestedEscBlank: n => JSON.stringify({ a: JSON.stringify({ b: `x password='${S}' ` + B(n) + "y", c: 1 }) }), nestedLead: n => JSON.stringify({ a: B(n) + JSON.stringify({ b: `x password='${S}'` }) }), nestedLeadN: n => JSON.stringify({ a: B(n, " \n") + `x password='${S}'` }),
  nestedLeadNoBrace: n => `{"a":"${B(n, " \\n")}x password='${S}'"}`, nestedMany: n => `{"a":[${Array.from({ length: n / 200 }, () => JSON.stringify(B(100) + JSON.stringify({ b: `password=${S}` }))).join(",")}]}`,
  key: n => JSON.stringify({ ["password=" + B(n) + "x"]: S }), keyMid: n => JSON.stringify({ ["password" + B(n) + "x="]: S }), keyNl: n => JSON.stringify({ ["password=" + B(n, "\n") + "x"]: S }), keySlash: n => JSON.stringify({ ["password=" + B(n, "\\ ") + "x"]: S }),
  keyNames: n => JSON.stringify({ ["password= ".repeat(n / 10) + "x"]: S }), keyQuote: n => JSON.stringify({ ["password='" + B(n) + "="]: S }),
  prettyMember: n => `  "a": "x password='${S}' ",${B(n)}\n  "b": 1`, commasMid: n => `x password='${S}' ` + B(n, ",") + "y", commaBlank: n => `x password='${S}' ` + B(n, ", ") + "y",
  brackets: n => `x password='${S}' ` + B(n / 2, "[ ") + B(n / 2) + "y", braceStr: n => `x password='${S}' ` + `{"a ${B(n)}`.concat("y"), brace8: n => `x password='${S}' ` + `{"${B(n / 8)}`.repeat(8), closed: n => `x password='${S}' ` + `{ ${B(30)}} `.repeat(n / 34),
  goodParts: n => `x password='${S}' ` + `{"a":1}${B(40)}`.repeat(n / 47) + "y", linesEach: n => (`x password='${S}'` + B(300) + "y\n").repeat(n / 330),
  colour: n => `x password='${S}'\x1b[0m ` + B(n) + "\x1b[31my", colourMany: n => `password=\x1b[31m${S}\x1b[0m${B(100)}`.repeat(n / 135), colourOpen: n => `password=\x1b[31m` + B(n) + "y", written: n => `x password='${S}'\\u001b[0m ` + B(n) + "y",
  curlJson: n => `{"cmd":"curl -u a:${S} ${B(n)}","cwd":"/t"}`, curlQuote: n => `curl -H "${B(n)}" -u a:${S}`, curlTabs: n => `curl -u a:${S} ` + B(n, "\t") + `-u b:${S}`, curlCont: n => `curl ` + B(n, " \\\n") + `-u a:${S}`, curlMany: n => (`curl -u a:${S}` + B(100)).repeat(n / 130), curlPre: n => B(n) + `curl -u a:${S}`,
  toolsBlank: n => ["curl", "docker login", "mysql", "sshpass", "openssl enc"].join(B(n / 5)) + ` -p ${S}`, sshOpen: n => `sshpass -p "${S}` + B(n) + "y", netrc: n => `machine h${B(n / 3)}login${B(n / 3)}u${B(n / 3)}password ${S}`, netrcMany: n => `machine${B(60)}`.repeat(n / 67) + `password ${S}`,
  config: n => `npm config${B(n)}set password ${S}`, configMany: n => `config${B(60)}`.repeat(n / 66) + `set password ${S}`, configSetMany: n => `config set${B(60)}`.repeat(n / 70) + ` password ${S}`,
  callBlank: n => `f(${B(n / 2)}"passw\x6frd"${B(n / 2)},"${S}")`, callMany: n => `f(${B(60)}`.repeat(n / 62) + `"passw\x6frd","${S}")`, callValue: n => `f("passw\x6frd","${S}${B(n)}")`, callOpen: n => `f("passw\x6frd","${S}` + B(n),
  assignBlank: n => `${B(n / 2)}password${B(n / 2)}= ${S}`, assignKw: n => `export ${B(n)}password=${S}`, constMany: n => `const `.repeat(n / 6) + `password=${S}`, constBl: n => `const${B(30)}`.repeat(n / 35) + "x", typed: n => `password: string${B(n)}x=${S}`, valTrail: n => `password=${S}${B(n)}y`, valQuoteTrail: n => `password="${S}${B(n)}y`, valInside: n => `password='${S}${B(n)}'`,
  cookieMany: n => `Cookie: ` + `session=${S};${B(60)}`.repeat(n / 85), cookieQ: n => `Cookie: session="${S}` + B(n) + "y", cookieMid: n => `Cookie:${B(n)}session=${S}`, setCookieMany: n => `cookie${B(60)}`.repeat(n / 66) + `: session=${S}`,
  bearer: n => `Authorization${B(n)}: Bearer ${S}`, bearerMany: n => `Bearer${B(60)}`.repeat(n / 66) + S, bearerQ: n => `Bearer${B(n, "\\")}"${S}"`, aws: n => `secret_access_key${B(60)}`.repeat(n / 77) + `=${S}`, token2: n => `x password='${S}' ` + `token:${B(60)}`.repeat(n / 66), flagMany: n => `--password${B(60)}`.repeat(n / 70) + S, flagDash: n => `--password${B(n)}-x ${S}`,
  jsonColon: n => `"password"${B(n / 2)}:${B(n / 2)}"${S}"`, jsonColonMany: n => `"password"${B(60)}`.repeat(n / 70) + `:"${S}"`, jsonEsc: n => `\\"password\\"${B(n / 2)}:${B(n / 2)}\\"${S}\\"`, conn: n => `;${B(60)}`.repeat(n / 61) + `Password=${S};`, connV: n => `Server=h;Password${B(n)}=${S};`, gl: n => `_gitlab_session${B(n)}=${"ab12".repeat(8)}`, glv: n => `"value"${B(60)}`.repeat(n / 67) + `:"${"ab12".repeat(8)}"`,
  glued: n => `password=${S}` + B(n, "\u00a0") + "y", crs: n => `x password='${S}'` + B(n, "\r") + "y", crlfs: n => `x password='${S}'` + B(n, " \r\n") + "y", ls: n => `x password='${S}'` + B(n, "\u2028") + "y",
}
const one = (f: () => void) => { let b = 1e9; for (let i = 0; i < 3; i++) { const c = process.cpuUsage(); f(); const d = process.cpuUsage(c); b = Math.min(b, (d.user + d.system) / 1000) } return b }
const n = Number(process.argv[3] ?? 16384), only = process.argv[4]?.split(","); const safe = (f: () => unknown) => () => { try { f() } catch {} }
for (let i = 0; i < 40; i++) safe(() => m.redactText(shapes.curlJson!(400) + shapes.nestedEscBlank!(300)))()
let c0 = 0, started = false
for (const [k, f] of Object.entries(shapes)) {
  if (only ? !only.includes(k) : process.env.SKIP?.split(',').includes(k)) continue
  if (process.env.AFTER && !started) { started = k === process.env.AFTER; continue }
  const [a, b] = [f(n), f(2 * n)]
  for (const d of ["redact", "redactText"]) { const [x, y] = [one(safe(() => m[d](a))), one(safe(() => m[d](b)))]; c0++; if (only || y > 40 || (y > 12 && y / x > 2.9)) console.log(k, d, "n", a.length, x.toFixed(1), "2n", y.toFixed(1), "ratio", (y / x).toFixed(1)) }
}
console.log("done", v, c0)
