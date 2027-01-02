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
// BEFORE still shows some rounds: group by the length and case mix of the shown secret
const mix = (s: string) => (/[a-z]/.test(s) ? "a" : "") + (/[A-Z]/.test(s.slice(0, -2)) ? "A" : "") + (/[0-9]/.test(s.slice(0, -2)) ? "1" : "")
for (const k of [cases[0]!, cases[3]!]) {
  const shown: Record<string, number> = {}, all: Record<string, number> = {}
  let differ = 0
  for (let i = 0; i < 200; i++) {
    const c = k.make()
    const f = (m: any) => (k === cases[0] ? m.p.redactText(c.j).text : m.p.redactJsonLine(c.j).text) as string
    const r = f(V.repaired), d = f(V.before)
    if (r.includes(c.secret) !== d.includes(c.secret)) differ++
    const key = "len" + c.secret.length
    all[key] = (all[key] ?? 0) + 1
    if (d.includes(c.secret)) shown[key] = (shown[key] ?? 0) + 1
  }
  console.log(k.name, "of 200 rounds: BEFORE shows, by length", JSON.stringify(shown), "rounds per length", JSON.stringify(all), "repaired differs from BEFORE in", differ)
}
