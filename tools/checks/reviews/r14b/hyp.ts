// Aimed inputs for each hypothesis from reading the code.
import { V, w, PW, TK, rng, rand, isDoc, shown, FNS, run, cnt } from "./lib.ts"
const g = rng(7)
const v1 = rand(g, 14) + "7a", v2 = rand(g, 15) + "9K", rest = rand(g, 12) + "4z", card = w("4111", "1111", "1111", "1111")
const mask = (t: string) => t.replaceAll(v1, "<v1>").replaceAll(v2, "<v2>").replaceAll(rest, "<rest>").replaceAll(card, "<card>").replaceAll("JANITOR-REDACTED", "JR")
const show = (label: string, fn: string, t: string) => {
  console.log("\n## " + label + " " + fn + " doc=" + isDoc(t) + "\n  IN   " + mask(JSON.stringify(t)))
  for (const n of ["NEW", "PREV", "V040"]) { const r = run(n, fn, t); console.log("  " + n.padEnd(5) + mask(JSON.stringify(r.text)) + " hits=" + JSON.stringify(r.hits).replaceAll("JANITOR-REDACTED","JR") + " doc=" + isDoc(r.text) + (r.err ? " ERR " + r.err : "") ) }
}
const deep = (label: string, o: any) => {
  console.log("\n## deep " + label + "\n  IN   " + mask(JSON.stringify(o)))
  for (const n of ["NEW", "PREV", "V040"]) { const r = V[n].core.redactDeep(o); console.log("  " + n.padEnd(5) + mask(JSON.stringify(r.value)) + " hits=" + JSON.stringify(r.hits)) }
}
deep("rest behind copy", { log: PW + "=" + v1, [PW]: v1 + rest })
deep("rest in front of copy", { log: PW + "=" + v1, [PW]: rest + v1 })
deep("quote in value", { [PW]: v1 + "\"" + rest, log: "x " + v1 + "\"" + rest })
deep("bs end", { [PW]: v1 + "\\", log: "x " + v1 + "\\" })
deep("copy json", { [PW]: v1, log: JSON.stringify({ a: "\n" + v1 }) })
const E = "\u001b[m"
for (const tok of [w("gl", "pat-") + rand(g, 20)]) {
  for (const num of [48213377, card]) {
    show("raw reading with bare number", "jsonLine", JSON.stringify([PW + "=", 0]).slice(0, -2) + num + "," + JSON.stringify("x") + "," + JSON.stringify(tok + E + "-" + PW + "=" + v1) + "]")
    show("raw reading with bare number", "jsonLine", "[" + JSON.stringify(PW + "=") + "," + num + "," + JSON.stringify(tok + "\\e[m-" + PW + "=" + v1) + "]")
    show("raw reading without number", "jsonLine", "[" + JSON.stringify(tok + "\\e[m-" + PW + "=" + v1) + "]")
  }
}
for (const t of [JSON.stringify({ a: "Cookie: sid=" }), JSON.stringify({ a: "Cookie: sid=", b: [] }), JSON.stringify({ a: ["Cookie: sid="], b: 1 }), JSON.stringify({ a: JSON.stringify({ b: ["Cookie: sid="] }) }), JSON.stringify([["Cookie: a="], []])])
  for (const fn of ["redact", "jsonLine", "redactText"]) show("signs only", fn, t)
show("number, not JSON line", "redact", "x [" + JSON.stringify(PW + "=") + ",48213377," + JSON.stringify("y") + "] tail")
const pem = ["-----BEGIN RSA PRIV" + "ATE KEY-----", rand(g, 40), "-----END RSA PRIV" + "ATE KEY-----"]
const doc = JSON.stringify({ k: pem, b: 1 }, null, 2)
show("key over lines whole", "redact", doc)
show("key over lines block", "redact", "note\n" + doc + "\nend")
show("line with comma", "redact", "{\"a\":\"API_" + "KEY=" + v1 + "\"},\nnext")
show("block", "redact", "x\n" + JSON.stringify({ env: ["API_" + "KEY=" + v1, "b"] }, null, 2) + "\nend")
