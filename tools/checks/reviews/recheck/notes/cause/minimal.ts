// The two smallest leaking texts on every version. Prints only which secret shows (1) or not (0), never a value. bun minimal.ts
const C = "VERSIONS/cause"
const M: Array<[string, any]> = []
for (const [n, d] of [["NEW", "VERSIONS/c938f4b8"], ["BEFORE", "VERSIONS/62f197ed"], ["V050", "VERSIONS/v050"], ["V040", "VERSIONS/rel040b"], ["repair", C], ["finalpass", C + "/v-final"], ["nofound", C + "/v-nofound"]] as const) M.push([n, await import(d + "/core/patterns.ts")])
const { credentialSpans } = (await import("VERSIONS/c938f4b8/core/credential-files.ts")) as any
// WHY 11 and 2: "u:" and the value are then 15 bytes, so <B> has no padding and ends in a letter or digit.
const word = () => Array.from({ length: 11 }, () => "abcdefghkmnpqrstuvwxyzABCDEFGH23456789"[Math.floor(Math.random() * 38)]).join("") + ["7", "Q"].join("")
const rounds = 20, shows: Record<string, number[]> = {}
let spanTakesCode = 0
for (let i = 0; i < rounds; i++) {
  const v = word(), w = word(), B = Buffer.from("u:" + v).toString("base64")
  const T1 = `s://u:${w}@${B}mysql ${w}curl -u:${v}`, T2 = `${v}mysql -p${w}"passwd":"${v}"h:9:a:b:${v}\x1b[31m`
  const cases: Array<[string, string, string, string]> = [
    ["leak1 redactText", "redactText", JSON.stringify({ a: T1, auth: B }), v],
    ["leak1 with identitytoken as the name", "redactText", JSON.stringify({ a: T1, identitytoken: B }), v],
    ["leak2 redactJsonLine", "redactJsonLine", JSON.stringify({ a: T2 }), w],
  ]
  for (const [name, f, x, secret] of cases) M.forEach(([, m], k) => { (shows[name] ??= M.map(() => 0))[k]! += m[f](x).text.includes(secret) ? 1 : 0 })
  for (const s of credentialSpans(T2, () => false, () => true)) if (T2.slice(s.start, s.end).endsWith("\x1b[31m")) spanTakesCode++
}
console.log("rounds", rounds, "order:", M.map(([n]) => n).join(" "))
for (const [k, l] of Object.entries(shows)) console.log(k.padEnd(40), l.join(" "))
console.log("leak2: the pgpass span of the new pass ends in the terminal code in", spanTakesCode, "of", rounds)
