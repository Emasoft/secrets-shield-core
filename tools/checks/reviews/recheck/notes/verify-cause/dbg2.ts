// VERSIONS/dbg110.ts, mode rnd, with NEW taken from the folder in NEWDIR. Same seed gives the same texts as the original.
// NEWDIR=<folder> [SKIP=<texts>] [PLANT=1] bun dbg2.ts <seed>. BEFORE = VERSIONS/62f197ed. Prints only counts and <v> shapes.
const N = (await import(process.env.NEWDIR + "/core/patterns.ts")) as any, O = (await import("VERSIONS/62f197ed/core/patterns.ts")) as any
const seed = Number(process.argv[2]), end = Date.now() + 40000, skip = Number(process.env.SKIP ?? 0)
let s = seed * 7919 + 17
const r = (k: number) => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s % k }, pick = <T,>(l: T[]) => l[r(l.length)]!
const word = () => Array.from({ length: 5 + r(12) }, () => "abcdefghkmnpqrstuvwxyzABCDEFGH23456789"[r(38)]).join("") + "7Q", b = (t: string) => Buffer.from(t).toString("base64")
const pw = ["pass", "word"].join("")
let texts = 0, runs = 0, lost = 0, broken = 0, seen = 0, firstLost = -1
const where: Record<string, number> = {}
while (Date.now() < end) {
  const v = word(), w = word()
  const P = [`h.io:5432:a:b:${v}`, `*:*:*:c:${v}`, `h:99:a:b:${v}`, `"auth": "${b("u:" + v)}"`, `_auth=${b("u:" + v)}`, `:_${pw}=${b(v)}`, `${pw}: |\n  ${v}`, `  ${pw}: >-\n    ${v}\n    ${w}`, `${pw}=${w}`, `"${pw}":"${v}"`, `https://u:${w}@h/`, `curl -u a:${v}`, `mysql -p${w}`, v, w, "\n", "\n", " ", ":", '"', "'", "{", "}", "\\", "\x1b[31m", "- ", ","]
  const t = Array.from({ length: 2 + r(9) }, () => pick(P)).join(""), j = JSON.stringify({ a: t, auth: b("u:" + v), n: [t] })
  if (texts++ < skip) continue
  for (const [f, x] of [["redact", t], ["redactText", t], ["redactText", j], ["redactJsonLine", j]] as const) {
    let a: string, c: string
    try { a = O[f](x).text } catch { a = "THROWN" }
    try { c = N[f](x).text } catch { c = "THROWN" }
    // planted difference: the program must report it as a loss
    if (process.env.PLANT && runs === 40) c = x
    runs++
    if (a !== c) seen++
    if (a === "THROWN") continue
    if (c === "THROWN") { broken++; continue }
    for (const q of [v, w, b("u:" + v)]) if (c.split(q).length > a.split(q).length) { lost++; if (firstLost < 0) firstLost = runs; where[f + (x === j ? " json" : " plain")] = (where[f + (x === j ? " json" : " plain")] ?? 0) + 1 }
    if (x === j) { let ok = true; try { JSON.parse(a) } catch { ok = false } if (ok) try { JSON.parse(c) } catch { broken++ } }
  }
}
console.log(JSON.stringify({ seed, skip, plant: !!process.env.PLANT, texts, runs, seen, seenShare: Number((seen / runs).toFixed(3)), lost, firstLostAtResult: firstLost, broken, where }))
