import { w, PW, TK, rand, rng, shown } from "./lib.ts"
import { work } from "./worksim.ts"
const g = rng(3), v = rand(g, 13) + "5", card = w("4111","1111","1111","1111"), CK = w("Coo", "kie: session="), J = JSON.stringify, P = new Set(["secrets", "cards"]), E = "\x1b[0m"
const cs: Record<string, [string, string]> = {
  T1: ["text", `API_` + `KEY=${v}${E}q\n`], T2: ["text", `--${PW} ${v}${E}q\n`], T3: ["text", `${w("gh", "p_")}${v}${v}${E}${v}\n`], T4: ["text", `API_` + `KEY=${v.slice(0, 7)}${E}${v.slice(7)}\n`], T5: ["jsonl", J(["API_" + `KEY=${v.slice(0, 7)}${E}${v.slice(7)}`]) + "\n"], T6: ["text", `API_` + `KEY=${v}${E}\n`],
  U1: ["jsonl", J([`["curl -u",${card}]`]) + "\n"], U2: ["text", `["curl -u",${card}]\n`], U3: ["jsonl", `["curl -u",${card}]\n`],
  U4: ["jsonl", J({ [`export ${TK}="`]: `[${card},"x"]` }) + "\n"],
  G1: ["jsonl", J([`["${CK}",true]`]) + "\n"], G1s: ["jsonl", J([`["${CK}",true]`]) + "\n" + J(["API_" + "KEY=" + v]) + "\n"], G1e: ["jsonl", J([`["${CK}",[]]`]) + "\n"], G1str: ["jsonl", J([`["${CK}",{"a":"x"}]`]) + "\n"],
  L1: ["jsonl", `["${CK}",7]\n` + J(["API_" + "KEY=" + v]) + "\n"], L2: ["jsonl", `["${CK}",true]\n` + J(["API_" + "KEY=" + v]) + "\n"], L3: ["text", `["${CK}",true]\n` + J(["API_" + "KEY=" + v]) + "\n"], L4: ["jsonl", `["${PW}=",48213377,"y"]\n` + J(["API_" + "KEY=" + v]) + "\n"],
}
for (const [k, [kind, t]] of Object.entries(cs)) console.log(k.padEnd(5), kind.padEnd(6), ["NEW", "BEFORE", "PREV", "V040"].map(ver => { const r = work(ver, kind, t, P); return `${ver}=${r.out} first${r.first} rounds${r.rounds} res${r.residual}${r.final ? " v-shown" + shown(v, r.final) : ""}` }).join(" | "))
