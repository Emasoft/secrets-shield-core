import { run, isDoc, seed, word, VS } from "./lib.ts"
const J = JSON.stringify, PW = "pass" + "word", TK = "to" + "ken", B = "\\"; seed(33)
const row = (k: string, f: string, t: string, s: string) => console.log(k.padEnd(44), f.padEnd(14), VS.map(x => { const o = run(x, f, t); return o === undefined ? "THROWS" : (o.split(s).length - 1) + "/" + (t.split(s).length - 1) + (isDoc(t) ? isDoc(o) ? "J" : "BROKEN" : "") }).join("  "))
const a = word(10), b = word(12), v = word(14), gh = "gh" + "p_" + word(36)
for (const f of ["redact", "redactText", "redactAnsi", "redactAll", "redactDeep", "redactBlocks"]) row("F1 <a> shown", f, `API_KEY=${a}:${b}\ncurl -u ${a}:${b} h`, a)
for (const f of ["redactJsonLine", "redactAll"]) row("F1 <a> shown, json", f, J({ x: `API_KEY=${a}:${b}`, y: `curl -u ${a}:${b} h` }), a)
for (const f of ["redact", "redactText", "redactAnsi", "redactAll", "redactDeep", "redactBlocks"]) row("F2 <v> shown", f, `curl -u svc-${gh}:${v} h`, v)
row("F2 json", "redactJsonLine", J({ y: `curl -u svc-${gh}:${v} h` }), v)
for (const f of ["redactText", "redactAll", "redactJsonLine", "redactDeep", "redactBlocks"]) row("F3 form 1", f, J({ a: `docker login -p \\\nDB_PASSWORD=${v}`, b: v }), v)
// (3) three nested pairs of quotes in a tool argument of a document that a string holds
const q3: [string, (x: string) => string][] = [["\"'\"", x => `"'"${x}"'"`], ["'\"'", x => `'"'${x}'"'`], ["\"\\\"'", x => `"\\"'${x}'\\""`], ["name", x => `"${PW}='"${x}"'"`], ["name2", x => `"'${PW}="${x}"'"`], ["name3", x => `'"${PW}='${x}'"'`]]
for (const [n, q] of q3) for (const c of ["sshpass -p ", "docker login -p ", "mysql -p"]) row("(3) " + c + n.replace(/\\/g, "b"), "redactText", J({ a: J({ c: `${c}${q(v)} h` }), b: `see ${v} end` }), v)
// F1 traced: with the colon of the user part among the signs the copy is hidden
const m = await import(import.meta.dir + "/x/colon/core/patterns.ts"); const o = m.redact(`API_KEY=${a}:${b}\ncurl -u ${a}:${b} h`).text; console.log("F1 with a colon in ENDS_PARAMETER: <a> shown", o.split(a).length - 1)
// kind recorded again without a new value
for (const r of ["rc10", "new"]) { const M = await import(import.meta.dir + `/x/${r}/core/patterns.ts`); const f = new Map([[v, "assignment"]]); M.xHideKnown(v, f); f.set(v, "jwt"); console.log("kind set again", r, M.xHideKnown(v, f).includes("jwt") ? "new kind" : "old kind") }
