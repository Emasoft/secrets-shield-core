// Exhaustive / generated equivalence of each changed piece, read out of both source trees.
import { readFileSync } from "node:fs"
const src = (v: string, f: string) => readFileSync(`${process.env.VERSIONS}/r06${v}/core/${f}`, "utf8")
const [o, n] = [src("old", "patterns.ts"), src("new", "patterns.ts")]
const strip = (s: string) => new Bun.Transpiler({ loader: "ts" }).transformSync(s)
const grab = (s: string, re: RegExp) => { const m = re.exec(s); if (!m) throw new Error("no " + re); return m[1]! }
const lit = (s: string, name: string): RegExp => eval(grab(s, new RegExp(`const ${name} =\\s*(/.*/[a-z]*)\\n`)))
let bad = 0, total = 0
const cmp = (what: string, a: unknown, b: unknown, x: string) => { total++; if (a !== b) { if (bad++ < 20) console.log("DIFF", what, JSON.stringify(x).slice(0, 200), a, b) } }
const words = (alpha: string[], max: number, f: (s: string) => void) => { const go = (s: string, d: number) => { f(s); if (d) for (const c of alpha) go(s + c, d - 1) }; go("", max) }
const report = (w: string) => { console.log(w, "cases", total, "diffs", bad); total = 0; bad = 0 }
// 1 NO_COLUMN over every code point (and lone surrogates)
const a1 = lit(src("old", "ansi.ts"), "NO_COLUMN"), b1 = lit(src("new", "ansi.ts"), "NO_COLUMN")
for (let c = 0; c <= 0x10ffff; c++) { const s = String.fromCodePoint(c); cmp("NO_COLUMN", a1.test(s), b1.test(s), s) }
report("NO_COLUMN")
// 2 jsonParts end
const ws = [..."\t\n\v\f\r \u00a0\u1680\u2000\u200a\u2028\u2029\u202f\u205f\u3000\ufeff\u180e\u200b\u0085"]
const nb = (l: string) => { const e = l.trimEnd(); return e.endsWith(",") ? e.slice(0, -1) : e }
const ob = (l: string) => l.replace(/,?\s*$/, "")
for (let c = 0; c < 65536; c++) for (const s of ["a" + String.fromCharCode(c), "a," + String.fromCharCode(c)]) cmp("end1", ob(s), nb(s), s)
words([" ", ",", "a", "\n", "\ufeff", "\t"], 7, s => cmp("end", ob(s), nb(s), s))
words(ws.concat(","), 3, s => cmp("end-ws", ob("x" + s), nb("x" + s), s))
report("jsonParts end")
// 3 leafStrings
const lo = /^"\s*(?:\\[nrt]\s*)*[{[]/, ln = /^"(?:\s|\\[nrt])*[{[]/
if (!o.includes(String(lo)) || !n.includes(String(ln))) throw new Error("leaf source")
words([" ", "\\", "n", "t", "{", "[", '"', "a", "\n"], 6, s => cmp("leaf", lo.test('"' + s), ln.test('"' + s), s))
report("leafStrings")
// 4 FILE_OR_VERSION, BEGINS, TOOL: same set of alternatives; judged on generated words
const exts = "sh py js mjs cjs ts tsx json yml yaml toml md txt rs go rb swift s p tsxx j jsonl shx".split(" ")
const fo = lit(o, "FILE_OR_VERSION"), fn = lit(n, "FILE_OR_VERSION")
for (const e of exts) for (const x of exts) for (const h of ["a.", "", ".", "a b.", "v1.", "é.", "_-."]) for (const s of [h + e, h + e + "." + x, h + e + x, h + e + "\n"]) cmp("FILE", fo.test(s), fn.test(s), s)
words([..."v1.0 "], 7, s => cmp("VER", fo.test(s), fn.test(s), s))
report("FILE_OR_VERSION")
const tools = "sshpass docker curl openssl mysql mysqldump mysqladmin mysqlcheck mysqlimport mysqlshow mariadb mariadb-dump mariadb-admin mysqlx dockerx cur ssh".split(" ")
const ends = ["", ".exe", " ", "\t", "\\\n", "\\\r\n", '" ', "' ", "\\\" ", "` ", "\\", '"', "x", "-", "\n", ".exe ", ".exe\" "]
const bo = lit(o, "BEGINS"), bn = lit(n, "BEGINS"), to = lit(src("old", "tool-commands.ts"), "TOOL"), tn = lit(src("new", "tool-commands.ts"), "TOOL")
const all = (re: RegExp, s: string) => JSON.stringify([...s.matchAll(re)].map(m => [m.index, m[0]]))
for (const a of tools) for (const e of ends) for (const b of tools) for (const f of ends) for (const c of [a, a.toUpperCase()]) { const s = c + e + b + f; cmp("BEGINS", bo.exec(s)?.[0], bn.exec(s)?.[0], s); cmp("TOOL", all(to, s), all(tn, s), s) }
report("BEGINS+TOOL")
// 5 isPathWord
const pw = /^[a-z]*(?:[A-Z][a-z]+)*[0-9]{0,2}$/
const u = src("new", "unlabeled.ts"); (0, eval)(strip("globalThis.ip = " + grab(u, /const isPathWord = (.*)\n/))); const ip = (globalThis as any).ip as (s: string) => boolean
if (!src("old", "unlabeled.ts").includes(String(pw))) throw new Error("path source")
words([..."aB9é-\nZ"], 7, s => cmp("path", pw.test(s), ip(s), s))
report("isPathWord")
// 6 isBareBeginning
const block = (s: string, from: string, to: string) => s.slice(s.indexOf(from), s.indexOf(to))
const oldBare = new Function(strip(block(o, "const PREFIX_FORM", "/** Values passed next to")) + ";return BARE_PREFIX")() as RegExp
const newBare = new Function(strip(block(n, "const PREFIX_FORM", "/** Values passed next to")) + ";return isBareBeginning")() as (s: string) => boolean
const P = ["sk-", "sk-ant-", "AKIA", "ya29.", "glrt-", "xoxe.xoxb-", "x", "", "akia"]
words(["(", ")", "?:", "|", "AKIA", "sk-", "ant-", "\n", "x"], 7, s => cmp("bare", oldBare.test(s), newBare(s), s))
let r = 7; const rnd = (k: number) => (r = (r * 1103515245 + 12345) & 0x7fffffff, (r >> 8) % k)
for (let i = 0; i < 300000; i++) { const s = ["", "(", "(?:", "?:", "(("][rnd(5)]! + Array.from({ length: 1 + rnd(5) }, () => P[rnd(rnd(3) ? 6 : 9)]).join("|") + ["", ")", "))", ")\n"][rnd(4)]!; cmp("bare2", oldBare.test(s), newBare(s), s) }
report("isBareBeginning <=400")
const list = (k: number) => Array.from({ length: k }, () => "AKIA").join("|")
for (const k of [80, 81]) console.log("list length", list(k).length, "old", oldBare.test(list(k)), "new", newBare(list(k)))
