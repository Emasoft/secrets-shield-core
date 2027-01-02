const DIR = import.meta.dir
const roots: Record<string, string> = { BEFORE: "VERSIONS/62f197ed", V050: "VERSIONS/v050", V040: "VERSIONS/rel040b", AT3370: `${DIR}/at/3370bcfe`, ATff: `${DIR}/at/ff887e3e`, ATcad: `${DIR}/at/cad8a880` }
const M: Record<string, any> = {}
for (const [n, r] of Object.entries(roots)) M[n] = await import(`${r}/core/patterns.ts`)
const NAME = "DB_" + "PASS" + "WORD"
const PW = "pass" + "word"
const TK = "to" + "ken"
const MK = "[JANITOR-" + "REDACTED:assignment]"
const J = JSON.stringify
const W = "7Qx" + "m2Lp9a"
const V = "4Hd" + "q8ZrT2mWk6Yc3Nb5"
const A = "3Ta" + "f7KpQx2mB"
const B = "9Ru" + "d4LsWv6nC"
const ESC = "\x1b"
const mask = (s: string) => s.replaceAll(V, "<v>").replaceAll(W, "<w>").replaceAll(A, "<a>").replaceAll(B, "<b>").replaceAll("\x1b", "ESC").replace(/JANITOR-REDACTED:[a-z-]+/g, "M")
const p = (id: string, versions: string[], fn: string, input: string) => {
  console.log(`--- ${id} [${fn}] in:  ${J(mask(input))}`)
  for (const v of versions) console.log(`    ${v}: ${J(mask(M[v][fn](input).text))}`)
}
const ALL = ["BEFORE", "V050", "V040"]
for (const [k, val] of [["region", "eu-central-1"], ["id", "release-2026-01-15"], ["id", "blue"], ["user", "admin2"]]) p(`A6-${k}-${val}`, [...ALL, "ATff"], "redact", J({ a: `sshpass -p ${NAME}='{"${k}":"${val}"}' h`, b: J({ [k!]: val }) }))
p("A6-strong", ALL, "redact", J({ a: `sshpass -p ${NAME}='{"region":"${V}"}' h`, b: J({ region: V }) }))
p("A6-two-lines", ALL, "redact", `sshpass -p ${NAME}='{"region":"eu-central-1"}' h\n{"region":"eu-central-1","n":1}`)
p("A6-no-tool-name", ALL, "redact", J({ a: `sshpass -p '{"region":"eu-central-1"}' h`, b: J({ region: "eu-central-1" }) }))
p("A2-pair-same", [...ALL, "ATff"], "redact", J({ a: `sshpass -p ${NAME}='k":"${V}' h`, b: J({ k: V, n: 1 }) }))
p("A2-pair-same-text", [...ALL, "ATff"], "redactText", J({ a: `sshpass -p ${NAME}='k":"${V}' h`, b: J({ k: V, n: 1 }) }))
for (const [tag, b] of [["wq", `sshpass -p'${TK}=${W}"' h`], ["written", `sshpass -p'${TK}=${W}\\"' h`], ["bs", `sshpass -p'${TK}=\\${W}' h`], ["plain", `sshpass -p'${TK}=${W}'`]] as const) p(`F6-${tag}`, [...ALL, "AT3370"], "redactText", J({ a: J({ x: `${TK}=\\${W}` }), b }))
p("F7c", [...ALL, "AT3370"], "redact", `docker login ${PW}:${V}; \nmachine h login u ${PW} ${V};`)
p("F7c-p", ALL, "redact", `docker login -p ${PW}:${V}; \nmachine h login u ${PW} ${V};`)
for (const [tag, code, raw] of [["real", `${ESC}[m`, "\\u001b[m"], ["written", "\\u001b[m", "\\\\u001b[m"]] as const) {
  for (const [bt, second] of [["pw", `${PW}=${A}!${B}`], ["PW", `PW=${A}!${B}`]] as const) {
    const blocks = [{ type: "text", text: `{"a":"${A}!${B}://u:${B}@${raw}${B}"}` }, { type: "text", text: `{"b":"${second}"}` }]
    for (const v of [...ALL, "AT3370", "ATcad"]) console.log(`F7a-${tag}-${bt} ${v}: ${J(mask(M[v].redactBlocks(blocks).content.map((x: any) => x.text).join(" || ")))}`)
    const doc = { a: `${A}!${B}://u:${B}@${code}${B}`, b: second }
    for (const v of [...ALL, "AT3370"]) console.log(`F7a-deep-${tag}-${bt} ${v}: ${J(mask(J(M[v].redactDeep(doc).value)))}`)
  }
}
for (const [tag, text] of [["sshpass", `sshpass -p ${V}...${ESC}[lantern`], ["curl", `curl -u me:${V}...${ESC}[lantern`], ["mark-then", `${TK}=${V}\nsshpass -p ${MK}...${ESC}[lantern`], ["cut", `sshpass -p ${V}${ESC}[lantern`], ["quoted", `${PW}="${V}${ESC}[lantern"`]] as const) {
  for (const v of ["BEFORE", "V040", "V050", "ATcad"]) console.log(`H5d-${tag} ${v}: ${J(mask(M[v].redact(text).text))}`)
  for (const [v, root] of [["V050", "VERSIONS/v050"], ["NEW", "VERSIONS/c938f4b8"], ["ATcad", `${DIR}/at/cad8a880`]] as const) {
    const s = await import(`${root}/scan/redact.ts`)
    const { plan } = s.planRedaction(text, [], new Set(["secrets"]))
    console.log(`H5d-${tag} scan ${v}: ${plan === null ? "no plan" : J(s.vaultEntries(plan).entries.map((e: any) => mask(e.value))) + " final " + J(mask(s.finalText(plan, ["u1", "u2", "u3"])))}`)
  }
}
for (const s of [String.raw`{"k":", 😁\u001b[0m\"\u001b[0m\n"}`, String.raw`{"k":", 😁\u001b[0m\"\n"}`]) {
  try {
    JSON.parse(s)
    console.log("D-F2 parses")
  } catch (e) {
    console.log("D-F2", (e as Error).message, J(s))
  }
}
