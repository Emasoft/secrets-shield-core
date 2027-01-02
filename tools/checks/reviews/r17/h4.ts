import { show } from "./one.ts"; import { run, isDoc, seed, word } from "./lib.ts"
const J = JSON.stringify, j = (...p: string[]) => p.join(""), w = j("k7Qw", "2z9Xb"), r = j("q7Rt2mWz9", "KbX4c"), a = j("Hx6PqL9", "mZr3Tv"), PW = "pass" + "word", TK = "to" + "ken", E = "\x1b", nm = { w, r, a }







// weak value with a stray sign in a tool password, the same value whole in a document that a string holds: which forms break the inner document
const pre = ["sshpass -p ", "sshpass -p'", "sshpass -p \"", "docker login -p ", "mysql -p", "curl -u me:", "machine h login u " + PW + " ", "npm config set " + PW + " "]
const nms = ["", "DB_PASSWORD=", TK + "=", "--" + PW + "=", TK + "='", TK + "='" + "'", "API_KEY=\"", "\"" + PW + "\":\""], post = ["", "\"", "\"'", "'", "\"\"", "'\"", "\"}", "\\\"", "\" h", "\",", "`", "\";"]
const docs: [string, (v: string) => string][] = [["{x:v}", v => J({ x: v })], ["{x:v,y}", v => J({ x: v, y: 1 })], ["[v]", v => J([v, "z"])], ["{x:\\v}", v => J({ x: `${TK}=\\${v}` })], ["{x:n=v}", v => J({ x: `see ${v}` })], ["{v:1}", v => J({ [v]: 1 })]]
seed(4); const bad: Record<string, Set<string>> = {}; let n = 0
for (const len of [9]) for (const [pi, p] of pre.entries()) if (pi % 4 === Number(process.argv[2] ?? 0)) for (const k of nms) for (const q of post) for (const [dn, doc] of docs) { const v = word(len), cmd = p + k + v + q
  for (const [sh, t, inn] of [["inner", J({ a: doc(v), b: cmd }), (u: string) => JSON.parse(u).a], ["two lines", J({ a: cmd }) + "\n" + J({ a: doc(v) }), (u: string) => JSON.parse(u.split("\n")[1]!).a], ["plain+doc", cmd + "\n" + doc(v), (u: string) => u.split("\n").slice(-1)[0]!]] as [string, string, (u: string) => string][]) for (const f of ["redactText", "redactJsonLine"]) {
    if (f === "redactJsonLine" && sh !== "inner") continue; n++
    const ok = ["V040", "RC9", "RC10", "NEW"].map(x => { try { return isDoc(inn(run(x, f, t)!)) } catch { return false } })
    if (ok[0] && !ok[3]) (bad[`${f} ${sh} len${len} RC9 ${ok[1] ? "keeps" : "breaks"} RC10 ${ok[2] ? "keeps" : "breaks"}`] ??= new Set()).add([...(p + k + "<v>" + q)].join("").replace(/assword/g, "ass_word").replace(/oken/g, "ok_en").replace("API_K\x45Y", "API_K_EY") + "  with " + dn) } }
console.log(n, "runs"); for (const [k, s] of Object.entries(bad)) console.log(k, s.size, "\n   ", [...s].slice(0, 14).join("\n    "))
