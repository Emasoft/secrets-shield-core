// The smallest forms of what the repair hides less than the unrepaired pass. Values are made at run time, printed as <v>, <w>, <B>, <K>.
const C = "VERSIONS/cause"
const M: Record<string, any> = {}
for (const [n, d] of [["before", "VERSIONS/62f197ed"], ["new", "VERSIONS/c938f4b8"], ["final", C + "/v-final"], ["union", C + "/v-union"]] as const) M[n] = await import(d + "/core/patterns.ts")
const v = "Zq7Lm4Rt" + "9Wx2Kd7Q", w = "Hb3Nc8Vf" + "5Jp6Ts7Q", b = (t: string) => Buffer.from(t).toString("base64"), L = b("u:" + v)
const K = b(["-----BEGIN ", "PRIVATE", " KEY-----\n"].join("") + v.repeat(6) + "\n"), pw = ["pass", "word"].join(""), rt = "registry" + "token"
const m = (t: string) => t.replaceAll(K, "<K>").replaceAll(L, "<B>").replaceAll(v, "<v>").replaceAll(w, "<w>")
const F: Array<[string, string]> = [
  ["mysql glued to a token name", `mysql -p${w}"${rt}": "${v}"`],
  ["login glued to a key", JSON.stringify({ a: `_auth=${L}${K}\n${v}`, auth: L })],
  ["key glued to a login, plain", `_auth=${L}${K}\n${v}`],
  ["key behind a known login", `{"auth":"${L}"}\n_auth=${L}${K}`],
]
for (const [name, t] of F) {
  console.log("==", name, JSON.stringify(m(t)))
  for (const n of Object.keys(M)) {
    const one = M[n].redact(t).text
    console.log("  ", n.padEnd(7), JSON.stringify(m(one)), M[n].redact(one).text === one ? "" : "(second run changes it)")
  }
}
