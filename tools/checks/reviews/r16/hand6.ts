// documents: causes other than a repeated hidden name; stale openers; inner line ends; duplicates; documents as a line in a string
import { V, FNS, w, PW, TK, isDoc, rand, rng } from "./lib.ts"
const g = rng(5), v = rand(g, 13) + "5", n = "48213377", CK = w("Coo", "kie: session="), BE = w("-----BEGIN RSA PRIV", "ATE KEY-----"), EN = w("-----END RSA PRIV", "ATE KEY-----")
const bad = `["${CK}",7]`, badN = `["${PW}=",${n},"y"]`
const J = JSON.stringify
const dq = (o: any) => J(o)
const cs: [string, string, (r: string) => string][] = [
  ["dup names in the text", `{"a":1,"a":${bad}}`, r => r],
  ["dup names, big values", `{"a":[1,2],"a":3,"b":${bad}}`, r => r],
  ["one name = open key", J({ k: BE, b: 1 }), r => r],
  ["two names behind open key", J({ k: BE, b: 1, d: 2 }), r => r],
  ["list behind open key", J([BE, 1, "x", [2]]), r => r],
  ["block, key over lines closed", `x\n[\n"${BE}",\n"${v}",\n"${EN}",\n1\n]\ny`, r => r.split("\n").slice(1, -1).join("\n")],
  ["whole, key over lines closed", `[\n"${BE}",\n"${v}",\n"${EN}",\n1\n]`, r => r],
  ["block, names of one list row", `x\n[\n"API_KEY=${v}",\n1\n]\ny`, r => r.split("\n").slice(1, -1).join("\n")],
  ["block opening [{", `x\n[{\n  "a": ["${CK}",\n 7]\n}]\ny`, r => r.split("\n").slice(1, -1).join("\n")],
  ["block opening [{ closed }]", `x\n[{\n  "a": "${v}",\n  "b": ${badN}\n}]\ny`, r => r.split("\n").slice(1, -1).join("\n")],
  ["8 stale openers", Array.from({ length: 8 }, (_, i) => " ".repeat(i) + "[INFO] a").join("\n") + `\n         [\n         "API_KEY=${v}",\n         1\n         ]`, r => r.split("\n").slice(8).join("\n")],
  ["7 stale openers", Array.from({ length: 7 }, (_, i) => " ".repeat(i) + "[INFO] a").join("\n") + `\n         [\n         "API_KEY=${v}",\n         1\n         ]`, r => r.split("\n").slice(7).join("\n")],
  ["line in a string", J({ log: `start\n${bad}\nend` }), r => { try { return JSON.parse(r).log.split("\n")[1] } catch { return "" } }],
  ["line in a string, number", J({ log: `start\n${badN}\nend` }), r => { try { return JSON.parse(r).log.split("\n")[1] } catch { return "" } }],
  ["doc in 3 strings", J([J([J([bad])])]), r => { try { return JSON.parse(JSON.parse(JSON.parse(JSON.parse(r)[0])[0])[0])[0] === undefined ? "" : JSON.parse(JSON.parse(JSON.parse(r)[0])[0])[0] } catch { return "" } }],
  ["doc in 4 strings", J([J([J([J([bad])])])]), r => { try { return JSON.parse(JSON.parse(JSON.parse(JSON.parse(r)[0])[0])[0])[0] } catch { return "" } }],
  ["crlf block", `x\r\n[\r\n"API_KEY=${v}",\r\n1\r\n]\r\ny`, r => r.split("\n").slice(1, -1).join("\n")],
  ["bom whole", `\ufeff[\n"API_KEY=${v}",\n1\n]`, r => r],
  ["block with tab and blank", `x\n\t[\n\t"API_KEY=${v}",\n\t1\n\t]\ny`, r => r.split("\n").slice(1, -1).join("\n")],
  ["empty names hidden to one", J({ a: "x", ["ghp_" + "Zk39dkQpwk2kZk39dkQpwk2kZk39dkQpwk2k"]: ["Cookie: session=", 7], ["ghp_" + "Ak39dkQpwk2kZk39dkQpwk2kZk39dkQpwk2k"]: 3 }), r => r],
  ["two docs same line", `${bad},${bad}`, r => r],
  ["line, comma and blanks", `x\n${bad} ,  \ny`, r => r.split("\n")[1]!.replace(/\s*,\s*$/, "")],
]
for (const [k, t, part] of cs) console.log(k.padEnd(34), ["redact", "redactText", "blocks", "all"].map(f => f + ":" + ["NEW", "BEFORE", "PREV", "V040"].map(ver => { const r = FNS[f]!(V[ver], t).text; const p = r === t ? "same" : isDoc(part(r)) ? "ok" : "BROKEN"; return p }).join(",")).join("  "))
