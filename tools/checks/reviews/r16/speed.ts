// CPU time at n, 2n, 4n. bun speed.ts <part>
import { V, w, PW, TK } from "./lib.ts"
const v = "Qz7Lm2Kd" + "Xc9Rt4", u = "Bn5Wx8Ty3Hj", AK = "API_" + "KEY=", J = JSON.stringify, bl = (n: number) => " ".repeat(n), CK = w("Coo", "kie: session=")
const cpu = (f: () => void): string => { const a = process.cpuUsage(); let e = ""; try { f() } catch (x) { e = " THREW " + (x as Error).name } const b = process.cpuUsage(a); return Math.round((b.user + b.system) / 1000) + e }
const row = (n: number) => `["${PW}=",${48213377 + n},"y${n}"]`
type S = [string, number, (n: number) => any, "redact" | "deep" | "all" | "text" | "scan" | "jsonl" | "jl"]
const parts: Record<string, S[]> = {
  a: [
    ["open brackets, each one blank more", 500, n => Array.from({ length: n }, (_, i) => bl(i) + "[").join("\n") + `\n${AK}${v}`, "redact"],
    ["8 open, then many blocks", 20000, n => Array.from({ length: 8 }, (_, i) => bl(i) + "[INFO").join("\n") + "\n" + Array.from({ length: n }, () => `         [\n         "${AK}${v}",\n         1\n         ]`).join("\n"), "redact"],
    ["nested 8, one change in each", 2000, n => { let t = Array.from({ length: n }, () => `${bl(8)}"${AK}${v}",\n${bl(8)}1`).join(",\n"); for (let i = 7; i >= 0; i--) t = `${bl(i)}[\n${t}\n${bl(i)}]`; return "x\n" + t }, "redact"],
    ["many short changed lines", 5000, n => "x\n" + Array.from({ length: n }, (_, i) => row(i)).join("\n"), "redact"],
    ["many short changed lines", 5000, n => "x\n" + Array.from({ length: n }, (_, i) => row(i)).join("\n"), "text"],
    ["many short blocks", 5000, n => "x\n" + Array.from({ length: n }, (_, i) => `[\n"${AK}${v}${i}",\n1\n]`).join("\n"), "redact"],
    ["blanks at a comma", 40000, n => `x\n{"a":"${AK}${v}",${bl(n)}"b":1}\ny`, "redact"], ["blanks at a comma, card", 40000, n => `x\n{"a":${w("4111","1111","1111","1111")},${bl(n)}"b":1}\ny`, "all"],
    ["blanks before a bracket", 40000, n => `x\n${bl(n)}["${AK}${v}",1]\n${bl(n)}]`, "redact"],
  ],
  b: [
    ["document of 5 MB", 25000, n => "[" + Array.from({ length: n }, (_, i) => i % 50 ? `{"id":${i},"name":"item number ${i}"}` : row(i)).join(",\n") + "]", "redact"],
    ["document of 5 MB", 25000, n => "[" + Array.from({ length: n }, (_, i) => i % 50 ? `{"id":${i},"name":"item number ${i}"}` : row(i)).join(",\n") + "]", "deep1"] as any,
    ["block of many lines", 250000, n => `x\n[\n"${AK}${v}",\n` + "1,\n".repeat(n) + "1\n]", "redact"],
    ["block of many lines", 250000, n => `x\n[\n"${AK}${v}",\n` + "1,\n".repeat(n) + "1\n]", "text"],
  ],
  c: [
    ["members with copies", 1500, n => Object.fromEntries(Array.from({ length: n }, (_, i) => ["m" + i, `a ${v} b ${v}${u} c ${i}`]).concat([["log", `${PW}=${v}`], [PW, v + u]])), "deep"],
    ["judged members, each another value, copies in one", 1500, n => ({ ...Object.fromEntries(Array.from({ length: n }, (_, i) => [PW + i, `${v}${i}${u}`])), log: AK + v, x: Array.from({ length: n }, (_, i) => `${v}${i}${u}`).join(" ") }), "deep"],
    ["judged members, copies in each other member", 1000, n => ({ log: AK + v, ...Object.fromEntries(Array.from({ length: n }, (_, i) => [PW + i, `${v}${i}${u}`])), ...Object.fromEntries(Array.from({ length: n }, (_, i) => ["x" + i, `${AK}${v} ${v}${i}${u}`])) }), "deep"],
    ["one long string with many copies of two", 10000, n => ({ log: AK + v, x: Array.from({ length: n }, (_, i) => `${v}${u} line ${i} ${v}`).join("\n"), [PW]: v + u }), "deep"],
    ["one long string of JSON lines, copies and numbers", 4000, n => ({ log: AK + v, x: Array.from({ length: n }, (_, i) => `["${PW}=",${48213377 + i},"${v}${u}"]`).join("\n"), [PW]: v + u }), "deep"],
    ["one long string with codes", 4000, n => ({ log: AK + v, x: Array.from({ length: n }, (_, i) => `\x1b[31m${v}${u}\x1b[0m line ${i} ${v}`).join("\n"), [PW]: v + u }), "deep"],
    ["escapes before each copy", 8000, n => ({ log: AK + v, x: Array.from({ length: n }, () => `\\\\u001b${v}${u}\\\\`).join(""), [PW]: v + u }), "deep"],
  ],
  d: [
    ["scan: doc with many numbers", 3000, n => "[" + Array.from({ length: n }, (_, i) => row(i)).join(",\n") + "]", "scan"],
    ["jsonl: many lines with a number in a string", 1500, n => Array.from({ length: n }, (_, i) => J([row(i)])).join("\n") + "\n", "jl"],
    ["jsonl: one line, many documents in it", 1500, n => J(Array.from({ length: n }, (_, i) => row(i))) + "\n", "jl"],
    ["jsonl: many lines that are refused", 1500, n => Array.from({ length: n }, () => `["${CK}",7]`).join("\n") + "\n", "jl"],
    ["jsonLine: many documents in strings", 1500, n => J(Array.from({ length: n }, (_, i) => J([row(i)]))), "jsonl"],
  ],
}
const call = (ver: string, how: string, x: any) => { const c = V[ver]; if (how === "deep") c.core.redactDeep(x); else if (how === "deep1") c.core.redactDeep({ a: x, [PW]: v + u, b: v + u }); else if (how === "redact") c.core.redact(x); else if (how === "text") c.core.redactText(x); else if (how === "all") c.pipe.redactAll(x, []); else if (how === "scan") c.scan.planRedaction(x, [], new Set(["secrets", "cards"])); else if (how === "jl") c.jl.planJsonl(x, [], new Set(["secrets", "cards"]), "nonce123"); else c.core.redactJsonLine(x) }
const end = Date.now() + 75000
const only = process.argv[3] ? process.argv[3].split(",").map(Number) : undefined
for (const [ix, [name, n, make, how]] of parts[process.argv[2]!]!.entries()) { if (only && !only.includes(ix)) continue; const out: string[] = []; for (const ver of ["NEW", "PREV"]) { call(ver, how, make(Math.max(10, n >> 5))); out.push(ver + " " + [1, 2, 4].map(k => { if (Date.now() > end) return "-"; const x = make(n * k); return cpu(() => call(ver, how, x)) }).join(" / ")) } console.log(`${process.argv[2]} | ${name} (${how}) | n=${n} | ${out.join(" | ")}`) }
