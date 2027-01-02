// The three smallest texts of cause.md, 20 rounds each, on the repaired copy, NEW, BEFORE, 0.5.0, v0.4.0.
const load = async (r: string) => ({ p: (await import(r + "/core/patterns.ts")) as any, a: (await import(r + "/core/ansi.ts")) as any })
const HERE = "VERSIONS/verify-cause"
const V: any = { repaired: await load(HERE), new: await load("VERSIONS/c938f4b8"), before: await load("VERSIONS/62f197ed"), v050: await load("VERSIONS/v050"), v040: await load("VERSIONS/rel040b") }
const abc = "abcdefghkmnpqrstuvwxyzABCDEFGH23456789", rnd = (k: number) => Math.floor(Math.random() * k)
const word = (len = 5 + rnd(12)) => Array.from({ length: len }, () => abc[rnd(abc.length)]).join("") + "7Q"
const b = (t: string) => Buffer.from(t).toString("base64"), esc = String.fromCharCode(27)
const pw = ["pass", "wd"].join("")
type Case = { name: string; make: () => { t: string; j: string; secret: string } }
// length of "u:" + <v> divisible by 3, so that <B> has no padding
const unpadded = () => word([5, 8, 11, 14][rnd(4)])
const leak1 = (member: string) => () => { const v = unpadded(), w = word(), B = b("u:" + v); const t = "s://u:" + w + "@" + B + "mysql " + w + "curl -u:" + v; return { t, j: JSON.stringify({ a: t, [member]: B }), secret: v } }
const cases: Case[] = [
  { name: "leak1 auth", make: leak1("auth") },
  { name: "leak1 identitytoken", make: leak1("identitytoken") },
  { name: "leak1 registrytoken", make: leak1("registrytoken") },
  { name: "leak2 esc", make: () => { const v = word(), w = word(); const t = v + "mysql -p" + w + '"' + pw + '":"' + v + '"h:9:a:b:' + v + esc + "[31m"; return { t, j: JSON.stringify({ a: t }), secret: w } } },
]
// what decides whether BEFORE shows: character classes of the secret
const cls = (ch: string) => (/[a-z]/.test(ch) ? "lower" : /[A-Z]/.test(ch) ? "upper" : "digit")
for (const k of [cases[0]!, cases[3]!]) {
  const tally: Record<string, [number, number]> = {}
  for (let i = 0; i < 300; i++) {
    const c = k.make(), s = c.secret, body = s.slice(0, -2)
    const d = (k === cases[0] ? V.before.p.redactText(c.j).text : V.before.p.redactJsonLine(c.j).text) as string
    for (const key of ["first=" + cls(s[0]!), "hasUpper=" + /[A-Z]/.test(body), "hasDigit=" + /[0-9]/.test(body), "hasLower=" + /[a-z]/.test(body)]) { const t = (tally[key] ??= [0, 0]); t[0] += d.includes(s) ? 1 : 0; t[1]++ }
  }
  console.log(k.name, "BEFORE shows / rounds:", JSON.stringify(tally))
}
