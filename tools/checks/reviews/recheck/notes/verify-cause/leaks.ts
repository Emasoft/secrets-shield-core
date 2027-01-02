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
const E: Record<string, (m: any, c: { t: string; j: string }) => string> = {
  "redactText(json)": (m, c) => m.p.redactText(c.j).text,
  "redactJsonLine(json)": (m, c) => m.p.redactJsonLine(c.j).text,
  "redact(json)": (m, c) => m.p.redact(c.j).text,
  "redactAnsi(json)": (m, c) => m.a.redactAnsi(c.j).text,
  "redactDeep": (m, c) => JSON.stringify(m.p.redactDeep(JSON.parse(c.j)).value),
  "redactBlocks(json)": (m, c) => JSON.stringify(m.p.redactBlocks([{ type: "text", text: c.j }]).content),
  "redactText(plain)": (m, c) => m.p.redactText(c.t).text,
}
console.log("rounds of 20 that show the secret; columns:", Object.keys(V).join(" "), "| broken JSON of the repaired copy")
for (const k of cases) {
  const inputs = Array.from({ length: 20 }, k.make)
  for (const [name, f] of Object.entries(E)) {
    let broken = 0
    const counts = Object.keys(V).map(ver => inputs.filter(c => {
      const out = f(V[ver], c)
      if (ver === "repaired" && /json|Deep/.test(name)) { try { JSON.parse(name === "redactBlocks(json)" ? JSON.parse(out)[0].text : out) } catch { broken++ } }
      return out.includes(c.secret)
    }).length)
    console.log(k.name.padEnd(20), name.padEnd(22), counts.map(n => String(n).padStart(3)).join(" "), "|", broken)
  }
}
