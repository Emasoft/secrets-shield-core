import { seed, word, run } from "./lib.ts"
const J = JSON.stringify; seed(9); const PW = "pass" + "word", N = 25
const pre: [string, string][] = [["docker -p\\~", "docker login -p\\\n"], ["docker -p \\~", "docker login -p \\\n"], ["docker -p \\~  ", "docker login -p \\\n  "], ["sshpass -p \\~", "sshpass -p \\\n"], ["sshpass -p \\~  ", "sshpass -p \\\n  "], ["curl -u \\~me:", "curl -u \\\nme:"], ["curl -u \\~  ", "curl -u \\\n  me:"], ["plain", "docker login -p "], ["line only", "x \\\n"], ["tab", "docker login -p \t"], ["docker -p~", "docker login -p\n"]]
for (const [k, p] of pre) for (const [nk, nm] of [["DB=", "DB_PASSWORD="], ["pw=", PW + "="], ["pw: ", PW + ":"], ["pw=q", PW + "='"], ["none", ""], ["flag", "--" + PW + "="]] as const) for (const [d, mk] of [["1doc", (v: string) => J({ a: p + nm + v + (nk === "pw=q" ? "'" : "") + " h", b: `see ${v} end` })], ["2lines", (v: string) => J({ a: p + nm + v + (nk === "pw=q" ? "'" : "") + " h" }) + "\n" + J({ b: `see ${v} end` })], ["end", (v: string) => J({ a: p + nm + v + (nk === "pw=q" ? "'" : ""), b: v })]] as const) for (const f of ["redact", "redactText", "redactJsonLine", "redactDeep"]) {
  const c = [0, 0, 0, 0]; if (f === "redactJsonLine" && d === "2lines") continue
  for (let i = 0; i < N; i++) { const v = word(14), t = mk(v); ["V040", "RC9", "RC10", "NEW"].forEach((x, y) => { if (run(x, f, t)!.includes(v)) c[y]!++ }) }
  if (c[3]! > c[0]! || c[3]! > c[1]! || c[3]! > c[2]!) console.log(k, "|", nk, "|", d, f, "of", N, "shown V040/RC9/RC10/NEW", c.join("/")) }
console.log("done")
