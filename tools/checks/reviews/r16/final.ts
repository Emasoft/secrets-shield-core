// The minimal inputs of the report, once more, results as booleans for each version
import { V, w, PW, TK, isDoc } from "./lib.ts"
import { work } from "./worksim.ts"
const a = "Qz7Lm2KdX4", r = "k9ZrTbXw", AK = "API_" + "KEY=", E = "\x1b[0m", CK = w("Coo", "kie: session="), n = "48213377", J = JSON.stringify, L = ["NEW", "BEFORE", "PREV", "V040"]
const D: Record<string, any> = {
  "number beside the copy": { log: AK + a, x: `["${PW}=",${n},"y","${a}${r}"]`, [PW]: a + r },
  "dollar": { log: AK + a, [PW]: a + "$" + r },
  "colour code, value also found": { [PW]: a + r, q: AK + a, x: a + r + E + " Bear\x65r Zk39dkQpwk2kaa", log: PW + "=" + a + r },
  "same without log": { [PW]: a + r, q: AK + a, x: a + r + E + " Bear\x65r Zk39dkQpwk2kaa" },
  "copy cut by a code": { [PW]: a + r, x: `${a}\x1b[31m${r} ${AK}Zk39dkQpwk2k` },
  "written tab": { log: AK + a, cred: w("https", "://u:") + a + "\t" + r + "9@h.io", x: a + "\\t" + r + "9" },
  "written line end, tool password": { a: w("https", "://u:W4\\n") + r + "@h.io", b: "sshpass -pnW4\\n" + r },
}
for (const [k, o] of Object.entries(D)) console.log(k, "| rest visible:", L.map(v => v + " " + J(V[v].core.redactDeep(o).value).includes(r)).join(", "))
const bl = `x\n[{\n  "a": "z",\n  "b": ["${PW}=",${n},"y"]\n}]\ny`
for (const [k, t, part] of [["[{ block", bl, (s: string) => s.split("\n").slice(1, -1).join("\n")], ["line in a string", J({ log: `start\n["${PW}=",${n},"y"]\nend` }), (s: string) => JSON.parse(s).log.split("\n")[1]], ["two tokens as names", J({ [w("gh", "p_") + (a + r).repeat(2)]: [CK, 7], [w("gh", "p_") + (r + a).repeat(2)]: 3 }), (s: string) => s]] as [string, string, any][]) console.log(k, "| parses:", L.map(v => v + " " + isDoc(part(V[v].core.redactText(t).text))).join(", "))
const P = new Set(["secrets", "cards"])
for (const t of [J([`["${CK}",true]`]) + "\n", J([`["${CK}",true]`]) + "\n" + J([AK + a + r]) + "\n"]) console.log("jsonl", L.map(v => { const x = work(v, "jsonl", t, P); return `${v} ${x.out} rounds ${x.rounds} residual ${x.residual}` }).join(" | "))
