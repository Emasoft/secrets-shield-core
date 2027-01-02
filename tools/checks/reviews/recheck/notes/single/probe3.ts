const M: Record<string, any> = {}
for (const [n, r] of Object.entries({ BEFORE: "VERSIONS/62f197ed", NEW: "VERSIONS/c938f4b8", V040: "VERSIONS/rel040b", ATff: `${import.meta.dir}/at/ff887e3e` })) M[n] = await import(`${r}/core/patterns.ts`)
const NAME = "DB_" + "PASS" + "WORD"
const J = JSON.stringify
const shapes: Record<string, string> = { strong9: "7Qx" + "m2Lp9a", letters: "Qwerty" + "uio", lettersLong: "Qwerty" + "uiopasdf", ident: "myValue" + "Name", digits: "48213" + "9076", slug: "blue-" + "green-lake", email: "ab7" + "@host.example", hostport: "db7.local" + ":5432", b64slash: "/Ab9" + "dEfGh/Kl", list: "4821," + "9076", snake: "my_secret" + "_value" }
const pos: Record<string, (w: string) => string> = { behind: (w) => `${w}"`, front: (w) => `"${w}`, both: (w) => `"${w}"` }
const tools: Record<string, (x: string) => string> = { sshpass: (x) => `sshpass -p ${NAME}='${x}' h`, docker: (x) => `docker login -p ${NAME}='${x}' h`, noname: (x) => `sshpass -p '${x}' h` }
const around: Record<string, (c: string) => string> = { see: (c) => `see ${c} end`, alone: (c) => c, endOfString: (c) => `see ${c}`, assign: (c) => `x=${c} y`, paren: (c) => `(${c})`, comma: (c) => `${c}, z` }
const count = (s: string, w: string) => s.split(w).length - 1
let n = 0
const worse: string[] = []
for (const [sn, w] of Object.entries(shapes)) for (const [pn, p] of Object.entries(pos)) for (const [tn, t] of Object.entries(tools)) for (const [an, a] of Object.entries(around)) {
  const input = J({ a: t(p(w)), b: a(p(w)) })
  for (const fn of ["redactText", "redactJsonLine", "redact"]) {
    n++
    const old = M.V040[fn]
    let was: string
    try { was = old(input).text } catch { continue }
    for (const v of ["BEFORE", "NEW", "ATff"]) {
      const now = M[v][fn](input).text
      if (count(now, w) > count(was, w)) worse.push(`${v} ${fn} ${sn} ${pn} ${tn} ${an} shown ${count(now, w)} v040 ${count(was, w)} v040-json ${(() => { try { JSON.parse(was); return "ok" } catch { return "broken" } })()}`)
    }
  }
}
console.log(`${n} inputs; versions showing more copies than v0.4.0: ${worse.length}`)
const by: Record<string, number> = {}
for (const x of worse) { const f = x.split(" "); const k = `${f[0]} ${f[1]} ${f[2]} v040-json=${f.at(-1)}`; by[k] = (by[k] ?? 0) + 1 }
console.log(J(by, null, 1))
console.log(worse.filter((x) => x.endsWith("ok")).slice(0, 12).join("\n"))
