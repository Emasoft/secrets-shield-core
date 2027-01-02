const DIR = import.meta.dir
const M: Record<string, any> = {}
for (const [n, r] of Object.entries({ BEFORE: "VERSIONS/62f197ed", V040: "VERSIONS/rel040b", V050: "VERSIONS/v050", AT: `${DIR}/at/3370bcfe` })) M[n] = await import(`${r}/core/patterns.ts`)
const TK = "to" + "ken"
const W = "7Qx" + "m2Lp9a"
const NAME = "DB_" + "PASS" + "WORD"
const J = JSON.stringify
const ok = (s: string) => { try { JSON.parse(s); return true } catch { return false } }
const inner = (out: string) => { if (!ok(out)) return "outer-broken"; const a = JSON.parse(out).a; return ok(a) ? "kept" : "broken" }
const docs: Record<string, string> = { bs: J({ x: `${TK}=\\${W}` }), nobs: J({ x: `${TK}=${W}` }), id: J({ id: W, n: 1 }) }
const heads = ["sshpass -p'", "sshpass -p '", `sshpass -p ${NAME}='`, "docker login -p '", "machine h login u password "]
const pres = [`${TK}=`, `${TK}='`, "", `\\`, `${TK}=\\`]
const tails = [`'`, `"'`, `\\"'`, `"}'`, `",'`, `'"`, `"`, `\\"`]
const hits: string[] = []
let n = 0
for (const [dn, a] of Object.entries(docs)) for (const h of heads) for (const pre of pres) for (const t of tails) {
  const input = J({ a, b: `${h}${pre}${W}${t} h` })
  n++
  if (inner(M.AT.redactText(input).text) === "broken" && inner(M.V040.redactText(input).text) === "kept") hits.push(J([dn, h, pre, t]) + ` BEFORE=${inner(M.BEFORE.redactText(input).text)} V050=${inner(M.V050.redactText(input).text)}`)
}
console.log(`${n} inputs; broken at 3370bcfe and kept by V040: ${hits.length}`)
const by: Record<string, number> = {}
for (const h of hits) by[h.split("] ")[1]!] = (by[h.split("] ")[1]!] ?? 0) + 1
console.log(J(by))
console.log(hits.slice(0, 8).join("\n"))
for (const [tag, text] of [["dots", `${TK}=${W}Zq4Rm8Tn...\x1b[lantern`], ["glued", `${TK}=${W}Zq4Rm8Tn\x1b[lantern`]] as const) {
  for (const [v, root] of [["V050", "VERSIONS/v050"], ["NEW", "VERSIONS/c938f4b8"], ["ATcad", `${DIR}/at/cad8a880`]] as const) {
    const s = await import(`${root}/scan/redact.ts`)
    const { plan } = s.planRedaction(text, [], new Set(["secrets"]))
    const f = s.finalText(plan, ["u1"])
    console.log(`H5d-${tag} ${v}: whole word 'lantern' kept ${f.includes("lantern")}, vault value lengths ${J(s.vaultEntries(plan).entries.map((e: any) => e.value.length))} (secret ${(W + "Zq4Rm8Tn").length})`)
  }
}
