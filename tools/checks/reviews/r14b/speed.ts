// bun speed.ts <shape>: CPU ms at n, 2n, 4n for NEW and PREV
import { V, w, PW, rng, rand } from "./lib.ts"
const g = rng(3), AK = w("API_", "KEY"), c16 = w("4111", "1111", "1111", "1111")
const kv = () => AK + "=" + rand(g, 12) + "7"
const S: Record<string, [number, (n: number) => string, string[]]> = {
  blanks: [20000, n => "x\n{\"a\":\"" + kv() + "\"," + " ".repeat(n) + "\"b\":" + c16 + "}\ny", ["all"]],
  blanksKv: [20000, n => "x\n{\n\"e\":[\n{" + " ".repeat(n) + "\"a\":[\"" + PW + "=\",48213377]}\n]\n}\ny", ["redact", "redactText"]],
  openers: [4000, n => Array.from({ length: n }, () => "{ \"a\": \"" + kv() + "\",").join("\n"), ["redact"]],
  openersInd: [4000, n => Array.from({ length: n }, (_, i) => " ".repeat(i % 50) + "[\n" + "\"" + kv() + "\",").join("\n"), ["redact"]],
  blocks: [2000, n => "x\n" + Array.from({ length: n }, () => "{\n \"e\": [\n  \"" + kv() + "\",\n  \"b\"\n ]\n}").join("\n"), ["redact", "redactText"]],
  huge: [5000, n => "[\n" + Array.from({ length: n }, () => " \"" + kv() + "\"").join(",\n") + "\n]", ["redact", "redactText"]],
  hugeBlock: [5000, n => "x\n[\n" + Array.from({ length: n }, () => " \"" + kv() + "\"").join(",\n") + "\n]", ["redact"]],
  cardsLine: [10000, n => "[" + Array.from({ length: n }, () => c16).join(",") + "]", ["all"]],
  cardsPretty: [10000, n => JSON.stringify(Array.from({ length: n }, () => Number(c16)), null, 1), ["all"]],
  jsonl: [5000, n => Array.from({ length: n }, () => "{\"c\":" + c16 + ",\"a\":\"" + kv() + "\"}").join("\n"), ["all", "redactText"]],
  nested: [2000, n => JSON.stringify({ a: JSON.stringify({ b: JSON.stringify(Array.from({ length: n }, () => kv()), null, 1) }) }), ["redact", "jsonLine"]],
  equal: [5000, n => { const v = rand(g, 12) + "7"; return "[\n" + Array.from({ length: n }, () => " \"" + AK + "=" + v + "\"").join(",\n") + "\n]" }, ["redact"]],
  digits: [5000, n => "[" + Array.from({ length: n }, (_, i) => (i % 2 ? c16 : "1")).join(",") + "]", ["all"]],
  backslashes: [5000, n => "[\n\"" + "\\\\".repeat(n) + "\",\n" + Array.from({ length: 50 }, () => "\"" + kv() + "\"").join(",\n") + "\n]", ["redact"]],
  keyswallow: [3000, n => Array.from({ length: n }, (_, i) => "{\n\"k\": \"-----BEGIN A PRIV" + "ATE KEY-----\",\n\"b\": \"x" + i + "\"\n}\n-----END A PRIV" + "ATE KEY-----").join("\n"), ["redact"]],
  quotesOpen: [20000, n => "[\n\"" + kv() + "\",\n\"" + "\\\"nrt".repeat(n) + "\"\n]", ["redact"]],
}
import { FNS } from "./lib.ts"
for (const [k, [n0, f, fns]] of Object.entries(S)) {
  if (process.argv[2] && !process.argv.slice(2).includes(k)) continue
  for (const fn of fns) for (const ver of ["NEW", "PREV"]) {
    const ms: string[] = []
    for (const m of [1, 2, 4]) { const t = f(n0 * m); const s = process.cpuUsage(); let r = ""; try { r = String(FNS[fn]!(V[ver], t).text.length) } catch (e) { r = "ERR " + (e as Error).message } const e = process.cpuUsage(s); ms.push(((e.user + e.system) / 1000).toFixed(0) + (r.startsWith("ERR") ? r : "")); if ((e.user + e.system) > 15e6) break }
    console.log(k, fn, ver, "n=" + n0, ms.join(" / "))
  }
}
