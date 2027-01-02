// Blocks behind an open bracket, second run, throw threshold.
import { V, w, PW, rng, rand, isDoc, run, cnt, FNS } from "./lib.ts"
const c = w("4111", "1111", "1111", "1111"), g = rng(12), kv = w("API_", "KEY") + "=" + rand(g, 12) + "7"
const m = (t: string) => t.replace(/\[JANITOR-REDACTED:[A-Za-z0-9_-]+\]/g, "<M>").replaceAll(c, "CARD").replaceAll(PW, "PWNAME").replaceAll(kv, "KV")
const block = (p: string, o: any) => JSON.stringify(o, null, 1).split("\n").map(l => p + l).join("\n")
const cases: Array<[string, string, any]> = [["[INFO] start\n", "  ", { [PW]: 48213377 }], ["[INFO] start\n", "", { [PW]: 48213377 }], ["{\"ok\":1}\n", "  ", { [PW]: 48213377 }], ["{\"ok\":1}\n", "  ", { e: [kv, "b"] }], ["ok\n", "  ", { e: [kv, "b"] }], ["{\"ok\":1}\n", "", { e: [kv, "b"] }]]
for (const [head, p, o] of cases) for (const n of ["NEW", "PREV", "V040"]) { const t = head + block(p, o), r = run(n, "redact", t), body = r.text.slice(head.length); console.log(JSON.stringify(m(t)), n, "block parses:", isDoc(body), JSON.stringify(m(body))) }
const t2 = JSON.stringify({ [PW]: "[\"-----BEGIN A PRIV" + "ATE KEY-----\"]", b: 1 })
for (const n of ["NEW", "PREV", "V040"]) { const a = run(n, "redact", t2), b = run(n, "redact", a.text); console.log("twice", n, m(a.text), "->", m(b.text), cnt(b.hits)) }
for (const lines of [450000, 500000, 600000, 700000]) for (const fn of ["redact", "deepStr", "blocks"]) { let r = "ok"; try { FNS[fn]!(V.NEW, "x\n[\n\"" + kv + "\",\n" + "1,\n".repeat(lines) + "1\n]") } catch (e) { r = (e as Error).name } console.log("lines", lines, fn, r) }
