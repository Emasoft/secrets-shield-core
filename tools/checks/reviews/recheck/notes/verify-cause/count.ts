// The smallest text where the repair counts one hit more than it writes markers, 20 rounds, five versions.
const ROOTS: Record<string, string> = { repaired: "VERSIONS/verify-cause", new: "VERSIONS/c938f4b8", before: "VERSIONS/62f197ed", v050: "VERSIONS/v050", v040: "VERSIONS/rel040b" }
const M: Record<string, any> = {}
for (const [k, root] of Object.entries(ROOTS)) M[k] = await import(root + "/core/patterns.ts")
const abc = "abcdefghkmnpqrstuvwxyzABCDEFGH23456789", rnd = (k: number) => Math.floor(Math.random() * k)
const word = () => Array.from({ length: 8 + rnd(9) }, () => abc[rnd(abc.length)]).join("") + "7Q"
const pw = ["pass", "word"].join(""), q = '"', bs = "\\"
const tally: Record<string, number> = {}
for (let i = 0; i < 20; i++) {
  const v = word(), w = word(), B = Buffer.from("u:" + v).toString("base64")
  const t = `"auth": "${B}"mysql -p${w}${q}${pw}":"${v}"${bs}"auth": "${B}"`
  for (const k of Object.keys(ROOTS)) for (const e of ["redact", "redactText"]) {
    const o = M[k][e](t)
    const markers = o.text.split(["[JANITOR", "REDACTED:"].join("-")).length - 1
    const total = Object.values(o.hits as Record<string, number>).reduce((a, b) => a + b, 0)
    const shows = [v, w, B].filter(x => o.text.includes(x)).length
    const key = `${k} ${e}: hits ${total}, markers ${markers}, secrets showing ${shows}`
    tally[key] = (tally[key] ?? 0) + 1
  }
}
for (const [key, n] of Object.entries(tally)) console.log(key, "in", n, "of 20")
