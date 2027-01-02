// Own run of the three items recheck-4 calls open: d997684b-F10, 4ce3c25e-Q2-gap, 4ce3c25e-Q5. bun verify-2.ts
// Prints verdicts only, no value. Each item has a control that differs in the one thing the finding is about.
const ROOTS: Record<string, string> = { NEW: "VERSIONS/c938f4b8", BEFORE: "VERSIONS/62f197ed", V050: "VERSIONS/v050", V040: "VERSIONS/rel040b" }
const M: Record<string, any> = {}
for (const [k, root] of Object.entries(ROOTS)) M[k] = await import(root + "/core/patterns.ts")
const abc = "abcdefghkmnpqrstuvwxyz", rnd = (k: number) => Math.floor(Math.random() * k)
// letters of both cases and digits, n characters
const mixed = (n: number) => { let s = ""; for (let i = 0; i < n; i++) s += i % 3 === 0 ? abc[rnd(abc.length)]! : i % 3 === 1 ? abc[rnd(abc.length)]!.toUpperCase() : String(2 + rnd(8)); return s }
const PW = ["pass", "word"].join(""), J = JSON.stringify
const v = "v" + mixed(9), long = "v" + mixed(23), a64 = mixed(64)
const pem = (kind: string) => "-----BEGIN " + kind + " PRIVATE KEY-----"
const parses = (s: string) => { try { JSON.parse(s); return "parses" } catch { return "BROKEN" } }
const kinds = (s: string) => [...s.matchAll(/REDACTED:([a-z0-9-]+)/g)].map(x => x[1]).join("+") || "none"
const count = (h: Record<string, number>) => Object.values(h).reduce((a, b) => a + b, 0)
const row = (id: string, f: (m: any) => string) => { for (const k of Object.keys(ROOTS)) { let o: string; try { o = f(M[k]) } catch (e) { o = "THROWN " + (e as Error).name } console.log(id.padEnd(44), k.padEnd(7), o) } }

// --- F10
const apply = (m: any, fn: string, text: string): { t: string; n: number } => {
  if (fn === "redactDeep") { const o = m.redactDeep(JSON.parse(text)); return { t: J(o.value), n: count(o.hits) } }
  const o = m[fn](text); return { t: o.text, n: count(o.hits) }
}
const twice = (id: string, text: string, fn = "redact") => row(id + " " + fn, m => {
  const one = apply(m, fn, text), two = apply(m, fn, one.t), three = apply(m, fn, two.t)
  return `${one.t === two.t ? "stable" : "CHANGES"} hits ${one.n},${two.n},${three.n} markers ${kinds(one.t)} -> ${kinds(two.t)} first ${parses(one.t)} second ${parses(two.t)} header-back=${two.t.includes("BEGIN ")}`
})
for (const fn of ["redact", "redactText", "redactJsonLine", "redactDeep"]) twice("F10 as reported", J({ [PW]: J([pem("A")]), b: 1 }), fn)
twice("F10 kind RSA, name private_key", J({ private_key: J([pem("RSA")]), b: 1 }))
twice("F10 control: with an END line", J({ [PW]: J([pem("A") + "\n" + mixed(40) + "\n-----END A PRIVATE KEY-----"]), b: 1 }))
twice("F10 control: no list, header as the string", J({ [PW]: pem("A"), b: 1 }))

// --- Q2-gap
const lines = (id: string, head: string, val: string, fn = "redact") => row(id + " " + fn, m => {
  const out: string[] = m[fn](head + "\nmysql " + val + "\nx=" + val).text.split("\n")
  return "lines that show <v>: " + (out.map((l, i) => (l.includes(val) ? i + 1 : 0)).filter(Boolean).join(",") || "none")
})
for (const [label, val] of [["10 chars", v], ["24 chars", long]] as const) {
  lines("Q2 blank at start, " + label, "db_" + PW + "=' " + val + "'", val)
  lines("Q2 control no blank, " + label, "db_" + PW + "='" + val + "'", val)
}
lines("Q2 blank at end, 24 chars", "db_" + PW + "='" + long + " '", long)
lines("Q2 blank at start, 24 chars", "db_" + PW + "=' " + long + "'", long, "redactText")
lines("Q2 blank, name " + PW.toUpperCase(), PW.toUpperCase() + "=\" " + long + "\"", long)
row("Q2 redactDeep: member with blank + copy", m => {
  const out = m.redactDeep({ [PW]: " " + long, note: "login " + long + " ok" }).value
  return "member shows=" + out[PW].includes(long) + " copy shows=" + out.note.includes(long)
})
row("Q2 redactJsonLine: member with blank + copy", m => {
  const out = JSON.parse(m.redactJsonLine(J({ [PW]: " " + long, note: "login " + long + " ok" })).text)
  return "member shows=" + out[PW].includes(long) + " copy shows=" + out.note.includes(long)
})

// --- Q5
const shows = (id: string, text: string, val: string) => row(id, m => (m.redact(text).text.includes(val) ? "visible" : "hidden"))
shows("Q5 sshpass -p, blank at END", "sshpass -p '" + v + " '", v)
shows("Q5 sshpass -p, blank at START", "sshpass -p ' " + v + "'", v)
shows("Q5 sshpass -p, blank at both ends", "sshpass -p ' " + v + " '", v)
shows("Q5 STORAGE_KEY blank, 64 chars", "STORAGE_KEY=\" " + a64 + "\"", a64)
shows("Q5 STORAGE_KEY control no blank", "STORAGE_KEY=\"" + a64 + "\"", a64)
shows("Q5 STORAGE_KEY JSON pair blank", J({ STORAGE_KEY: " " + a64 }), a64)
shows("Q5 STORAGE_KEY JSON pair control", J({ STORAGE_KEY: a64 }), a64)
shows("Q5 session blank, 64 chars", "session=\" " + a64 + "\"", a64)
shows("Q5 session control no blank", "session=\"" + a64 + "\"", a64)
for (const [label, val] of [["comma", v + ",x"], ["dotted", "cfg." + v + ".key"], ["brackets", v + "(x)"]] as const) {
  shows("Q5 " + label + " blank at start", PW + "=\" " + val + "\"", v)
  shows("Q5 " + label + " control no blank", PW + "=\"" + val + "\"", v)
}
