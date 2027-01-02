// A second random program with more pieces and entry points than VERSIONS/dbg110.ts. bun wide2.ts <seed>; PLANT=1 plants one loss.
// repaired is compared with BEFORE (may never show more), with NEW (what the pass hid must stay hidden) and counts broken JSON, errors and texts a second run changes.
const load = async (r: string) => ({ p: (await import(r + "/core/patterns.ts")) as any, a: (await import(r + "/core/ansi.ts")) as any })
const HERE = "VERSIONS/verify-cause"
const R = await load(HERE), N = await load("VERSIONS/c938f4b8"), O = await load("VERSIONS/62f197ed"), A = await load("VERSIONS/rel040b")
const seed = Number(process.argv[2]), end = Date.now() + 38000
let s = seed * 7919 + 17
const r = (k: number) => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s % k }, pick = <T,>(l: T[]) => l[r(l.length)]!
const abc = "abcdefghkmnpqrstuvwxyzABCDEFGH23456789", word = (min: number, span: number) => Array.from({ length: min + r(span) }, () => abc[r(abc.length)]).join("") + "7Q"
const b = (t: string) => Buffer.from(t).toString("base64"), pw = ["pass", "word"].join(""), esc = String.fromCharCode(27)
const pem = (body: string) => ["-----BEGIN ", "PRIVATE", " KEY-----\n", body, "\n-----END ", "PRIVATE", " KEY-----"].join("")
const shown: Record<string, string> = {}
const n: Record<string, number> = { results: 0, seen: 0, moreThanBefore: 0, moreThanNew: 0, moreThanV040AndBeforeHides: 0, broken: 0, thrown: 0, secondRunRepaired: 0, secondRunNew: 0, secondRunBefore: 0 }
const TEXT = ["redact", "redactText", "redactJsonLine", "redactAnsi"]
const run = (m: typeof R, e: string, t: string, j: string): string => {
  if (e === "redact") return m.p.redact(t).text
  if (e === "redactText") return m.p.redactText(t).text
  if (e === "redactTextJson") return m.p.redactText(j).text
  if (e === "redactJsonLine") return m.p.redactJsonLine(j).text
  if (e === "redactDeep") return JSON.stringify(m.p.redactDeep(JSON.parse(j)).value)
  if (e === "redactBlocks") return JSON.stringify(m.p.redactBlocks([{ type: "text", text: t }, { type: "text", text: j }]).content)
  return m.a.redactAnsi(t).text
}
const safe = (m: typeof R, e: string, t: string, j: string) => { try { return run(m, e, t, j) } catch { return null } }
const parses = (t: string) => { try { JSON.parse(t); return true } catch { return false } }
while (Date.now() < end) {
  const v = word(5, 12), w = word(8, 8), B = b("u:" + v), K = b(pem(word(30, 4) + word(30, 4)))
  const P = [`h.io:5432:a:b:${v}`, `*:*:*:c:${v}`, `"auth": "${B}"`, `"auth":"${B}"`, `_auth=${B}`, `:_${pw}=${b(v)}`, `${pw}: |\n  ${v}`, `  ${pw}: >-\n    ${v}\n    ${w}`, `${pw}=${w}`, `"${pw}":"${v}"`, `https://u:${w}@h/`, `curl -u a:${v}`, `mysql -p${w}`, `mysql `, `curl -u:${v}`, `sshpass -p ${w} `, `redis-cli -a ${w} `, `"identitytoken":"${v}"`, `identitytoken: ${v}`, `registrytoken=${w}`, `"identitytoken":"`, `"auths":{"r":{"auth":"${B}"}}`, `npm config set _auth ${B}`, `client-key-data: ${K}`, `tls.key: ${K}`, `Cookie: session=${w}`, `export `, `echo `, B, v, w, `\n`, `\r\n`, `\t`, " ", " ", ":", "=", "#", "|", "@", '"', "'", "`", "{", "}", "[", "]", "\\", `${esc}[31m`, `${esc}[0m`, "- ", ",", "."]
  const t = Array.from({ length: 2 + r(8) }, () => pick(P)).join(""), j = JSON.stringify({ a: t, auth: B, identitytoken: pick([v, B, t]), n: [t, { [pw]: w }] })
  const secrets: [string, string][] = [["<B>", B], ["<K>", K], ["<v>", v], ["<w>", w], ["<b>", b(v)]]
  const mask = (x: string) => secrets.reduce((acc, [m, q]) => acc.split(q).join(m), x).replace(/JANITOR-REDACTED/g, "JR")
  const note = (k: string, e: string) => { n[k]!++; const msg = e + " IN " + JSON.stringify(mask(/Json|Deep/.test(e) ? j : t)); if (!shown[k] || msg.length < shown[k]!.length) shown[k] = msg }
  for (const e of ["redact", "redactText", "redactTextJson", "redactJsonLine", "redactDeep", "redactBlocks", "redactAnsi"]) {
    let c = safe(R, e, t, j)
    const a = safe(O, e, t, j), m = safe(N, e, t, j), old = safe(A, e, t, j)
    if (process.env.PLANT && n.results === 30) c = t + j
    n.results!++
    if (a === null) continue
    if (c === null) { note("thrown", e); continue }
    if (a !== c) n.seen!++
    const count = (x: string, q: string) => x.split(q).length - 1
    if (secrets.some(([, q]) => count(c, q) > count(a, q))) note("moreThanBefore", e)
    if (m !== null && secrets.some(([, q]) => count(c, q) > count(m, q))) note("moreThanNew", e)
    if (old !== null && secrets.some(([, q]) => count(c, q) > 0 && count(old, q) === 0 && count(a, q) === 0)) note("moreThanV040AndBeforeHides", e)
    if (/Json|Deep/.test(e) && parses(a) && !parses(c)) note("broken", e)
    if (TEXT.includes(e)) {
      // the second run takes the finished text as its input
      const again = (ver: typeof R, out: string | null) => out !== null && safe(ver, e, out, out) !== out
      if (again(R, c)) note("secondRunRepaired", e)
      if (again(N, m)) note("secondRunNew", e)
      if (again(O, a)) note("secondRunBefore", e)
    }
  }
}
console.log(JSON.stringify({ seed, plant: !!process.env.PLANT, ...n }))
for (const [k, x] of Object.entries(shown)) if (!k.startsWith("secondRunN") && !k.startsWith("secondRunB")) console.log("shortest", k, x)
