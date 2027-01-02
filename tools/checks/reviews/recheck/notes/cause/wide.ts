// Wider random check than dbg.ts: more forms of the new pass and more entry points. NEW=<folder of the repair> bun wide.ts <seed>, about 40 seconds. Values are made at run time.
// lostB / lost4: a result shows more of a secret than BEFORE / V040. lostN: more than the unrepaired pass (NEW). broken: JSON that BEFORE kept parsable and this one did not. again: a second run changes the text.
const load = async (d: string) => ({ p: (await import(d + "/core/patterns.ts")) as any, a: (await import(d + "/core/ansi.ts")) as any })
const R = await load(process.env.NEW!), N = await load("VERSIONS/c938f4b8"), B = await load("VERSIONS/62f197ed"), V = await load("VERSIONS/rel040b")
let s = Number(process.argv[2]) * 7919 + 17
const r = (k: number) => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s % k }, pick = <T,>(l: T[]) => l[r(l.length)]!
const word = () => Array.from({ length: 5 + r(12) }, () => "abcdefghkmnpqrstuvwxyzABCDEFGH23456789"[r(38)]).join("") + ["7", "Q"].join("")
const b = (t: string) => Buffer.from(t).toString("base64"), pw = ["pass", "word"].join(""), idt = ["identity", "token"].join("")
const pem = (v: string) => b(["-----BEGIN ", "PRIVATE", " KEY-----\n"].join("") + v.repeat(6) + "\n")
const run = (M: { p: any; a: any }, f: string, x: string): string => {
  try {
    if (f === "redactAnsi") return M.a.redactAnsi(x).text
    if (f === "redactDeep") return JSON.stringify(M.p.redactDeep(JSON.parse(x)).value)
    if (f === "deepText") return M.p.redactDeep(x).value
    if (f === "redactBlocks") return JSON.stringify(M.p.redactBlocks([{ type: "text", text: x }, { type: "tool_result", content: x }]).content)
    return M.p[f](x).text
  } catch { return "THROWN" }
}
const parses = (t: string) => { try { JSON.parse(t); return true } catch { return false } }
const end = Date.now() + 40000, tally: Record<string, number> = {}, first: Record<string, string> = {}
let runs = 0, seen = 0
while (Date.now() < end) {
  const v = word(), w = word(), L = b("u:" + v), K = pem(v)
  const P = [`h.io:5432:a:b:${v}`, `h.io:15432:a:b:${v}`, `"auth": "${L}"`, `_auth=${L}`, `npm config set _auth ${L}`, `:_${pw}=${b(v)}`, `${pw}: |\n  ${v}`, `  ${pw}: |-\n    ${v}\n`, `"${idt}":"${v}"`, `${idt}=${v}`, `${idt}: ${v}`, `"registry${"token"}": "${v}"`, K, K.slice(0, 64) + "\n" + K.slice(64), `client-key-data: ${K}`, `${pw}=${w}`, `"${pw}":"${v}"`, `https://u:${w}@h/`, `curl -u a:${v}`, `mysql -p${w}`, `?token=${v}&a=1`, `Bearer ${w}`, v, w, L, "\n", "\n", " ", ":", '"', "'", "{", "}", "[", "]", "\\", "=", "\x1b[31m", "\x1b[0m", "- ", ",", "\\n"]
  const t = Array.from({ length: 2 + r(9) }, () => pick(P)).join("")
  const doc = JSON.stringify({ a: t, auth: L, [idt]: w, n: [t] }), nest = JSON.stringify({ o: JSON.stringify({ c: t, auth: L }) }), lines = "x\n" + doc + "\ny " + t
  const cases: Array<[string, string]> = [["redact", t], ["redactText", t], ["redactAnsi", t], ["redactBlocks", t], ["redact", doc], ["redactText", doc], ["redactJsonLine", doc], ["redactJsonLine", nest], ["redactDeep", doc], ["redactDeep", nest], ["deepText", lines], ["redactText", lines], ["redactBlocks", doc], ["redactJsonLineAsText", doc]]
  for (const [f, x] of cases) {
    const a = run(B, f, x), c = run(R, f, x)
    runs++
    if (a !== c) seen++
    if (a === "THROWN") continue
    const note = (k: string) => { tally[k] = (tally[k] ?? 0) + 1; const m = [f, x, a, c].map(q => q.replaceAll(K, "<K>").replaceAll(L, "<B>").replaceAll(b(v), "<b>").replaceAll(v, "<v>").replaceAll(w, "<w>").replace(/JANITOR-REDACTED/g, "JR")); const line = JSON.stringify(m); if (first[k] === undefined || line.length < first[k]!.length) first[k] = line }
    if (c === "THROWN") { note("throws " + f); continue }
    const more = (other: string) => [v, w, L, K].some(q => c.split(q).length > other.split(q).length)
    if (more(a)) note("lostB " + f)
    const z = f.startsWith("redactJson") || f === "redact" || f === "redactText" ? run(V, f, x) : "THROWN"
    if (z !== "THROWN" && more(z)) note("lost4 " + f)
    const n = run(N, f, x)
    if (n !== "THROWN" && more(n)) {
      note("lostN " + f)
      const which = ["v", "w", "B", "K"].filter((_, i) => { const q = [v, w, L, K][i]!; return c.split(q).length > n.split(q).length }).join("")
      const m = (q: string) => q.replaceAll(K, "<K>").replaceAll(L, "<B>").replaceAll(b(v), "<b>").replaceAll(v, "<v>").replaceAll(w, "<w>").replace(/JANITOR-REDACTED/g, "JR")
      const line = JSON.stringify([f, which, m(x), m(c), m(n)]), key = "unrepaired-hides-more " + which
      if (first[key] === undefined || line.length < first[key]!.length) first[key] = line
    }
    if ((x === doc || x === nest) && f !== "redactDeep" && parses(a) && !parses(c)) note("broken " + f)
    if (f === "redact" || f === "redactText" || f === "redactJsonLine") {
      if (run(R, f, c) !== c) { note("again " + f); if (run(B, f, a) === a) note("again-not-before " + f) }
    }
  }
}
console.log(JSON.stringify({ runs, seen, tally }))
for (const [k, line] of Object.entries(first)) if (process.env.SHOW && k.includes(process.env.SHOW)) console.log(k, line.replace(/LS0tLS1CRUdJTi[A-Za-z0-9+/=]*(\\+n[A-Za-z0-9+/=]+)?/g, "<K-part>").slice(0, 900))
