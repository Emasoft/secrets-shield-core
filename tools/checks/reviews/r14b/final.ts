// Minimal inputs of the findings; prints markers as <M>, names and values as neutral words.
import { V, w, PW, TK, rng, rand, isDoc, shown, run, cnt } from "./lib.ts"
const g = rng(99), A = rand(g, 9) + "7", B = rand(g, 9) + "8", c = w("4111", "1111", "1111", "1111"), AK = w("API_", "KEY")
const m = (t: string) => t.replace(/\[JANITOR-REDACTED:[A-Za-z0-9_-]+\]/g, "<M>").replace(/\[REDACTED-BY[^\]]*\]/g, "<S>").replaceAll(A, "AAA").replaceAll(B, "BBB").replaceAll(c, "CARD").replaceAll(PW, "PWNAME").replaceAll(AK, "AKNAME").replaceAll("PRIVATE KEY", "PK")
const vs = ["NEW", "PREV", "V040", "OLD"]
const text = (l: string, fns: string[], t: string) => { console.log("\n# " + l + "\n  IN " + m(JSON.stringify(t))); for (const f of fns) for (const n of vs) { const r = run(n, f, t); console.log("  " + f + " " + n + " " + m(JSON.stringify(r.text)) + " hits=" + cnt(r.hits) + " same=" + (r.text === t) + " doc=" + isDoc(r.text) + " A=" + shown(A, r.text) + "/10 B=" + shown(B, r.text) + "/10 " + (r.err ?? "")) } }
const deep = (l: string, o: any) => { console.log("\n# deep " + l + "\n  IN " + m(JSON.stringify(o))); for (const n of vs) { const r = V[n].core.redactDeep(o), t = JSON.stringify(r.value); console.log("  " + n + " " + m(t) + " hits=" + cnt(r.hits) + " A=" + shown(A, t) + " B=" + shown(B, t)) } }
const plan = (l: string, t: string) => { console.log("\n# plan " + l + "\n  IN " + m(JSON.stringify(t))); for (const n of vs) { const s = V[n].scan, { hits, plan } = s.planRedaction(t, [], new Set(["secrets", "cards", "email"])); if (!plan) { console.log("  " + n + " NULL PLAN hits=" + cnt(hits)); continue } const p = s.sweepPlan(plan), ids = p.stretches.map((_: any, i: number) => "00000000-0000-4000-8000-" + String(i).padStart(12, "0")), f = s.finalText(p, ids); console.log("  " + n + " final=" + m(JSON.stringify(f)) + " stretches=" + m(JSON.stringify(p.stretches.map((x: any) => x.value))) + " B=" + shown(B, f) + " K=" + shown(K, f) + "/" + K.length) } }
const K = "-----BEGIN RSA " + w("PRIV", "ATE KEY-----") + "\\nProc-Type: 4,ENCRYPTED\\n\\n" + rand(g, 20) + "\\n-----END RSA " + w("PRIV", "ATE KEY-----")
deep("1 copy of a longer member value", { log: PW + "=" + A, x: A + B, [PW]: A + B })
deep("1b other order", { x: B + A, log: PW + "=" + A, [PW]: B + A })
deep("1c only member", { log: PW + "=" + A, [PW]: A + B })
deep("1d tool", { cmd: "c\x75rl -u me:" + A + " https://h.io", x: A + B, [PW]: A + B })
plan("2 number in a string document", JSON.stringify({ [PW]: "[" + c + "]" }))
plan("2b same, card only", JSON.stringify({ body: "[" + c + "]", b: AK + "=" + B }))
plan("2c", JSON.stringify({ body: JSON.stringify({ card: Number(c) }), [PW]: B }))
plan("2d without nested card", JSON.stringify({ card: Number(c), [PW]: B }))
plan("3 comma in a key next to a card", "[\"" + K + "\"," + c + "]")
const old = "[REDACTED-BY-SECRET-SHIELD. Type: assignment. ID: 00000000-0000-4000-8000-00000000abcd]"
plan("3b copy behind an old marker", "{\"k\":[\"" + K + "\"," + c + "]}\n" + old + "\n" + K)
plan("3c", "[\"" + K + "\"," + c + "]" )
for (const s of ["[null]", "[]", "{}", "[true,false]", "[[],{}]"]) text("4 value of signs " + s, ["redact", "jsonLine", "redactText"], JSON.stringify({ [PW]: s }))
text("5 document as a value", ["redact", "jsonLine", "redactText"], JSON.stringify({ [PW]: JSON.stringify({ a: true, b: false, c: null }) }))
text("6 members under one stretch", ["redact"], JSON.stringify({ k: "-----BEGIN A PRIV" + "ATE KEY-----", b: 1, d: 2 }))
text("6b pretty", ["redact"], JSON.stringify({ cert: "-----BEGIN A PRIV" + "ATE KEY-----", host: "h", port: 2, on: true }, null, 1))
text("7 mark cut by a mark", ["redact"], JSON.stringify({ a: "curl -u,-----BEGIN A PRIV" + "ATE KEY-----" }))
text("8 embedded", ["redact"], "x [\"" + PW + "=\",48213377,\"y\"] tail")
for (const v of [A + "," + B, "!" + A + B, A + " " + B]) for (const t of ["<b " + PW + "=\"" + v + "\">", "<" + PW + "=\"" + v + "\">", "<b>" + PW + "=\"" + v + "\"</b>", "<b>" + PW + ": \"" + v + "\"</b>", "<b>\n" + PW + "=\"" + v + "\"</b>"]) text("9", ["redactText"], t)
