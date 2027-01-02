// Random texts through every public door of both copies. argv: seed, seconds.
const load = async (v: string) => { const c = `${process.env.VERSIONS}/r06${v}/core/`; return { ...(await import(c + "patterns.ts")), ...(await import(c + "unlabeled.ts")), ...(await import(c + "ansi.ts")) } as any }
const O = await load("old"), N = await load("new")
let r = Number(process.argv[2] ?? 1); const stop = Date.now() + 1000 * Number(process.argv[3] ?? 40)
const rnd = (k: number) => { r = (r * 1664525 + 1013904223) >>> 0; return (r >>> 9) % k }
const one = <T>(a: T[]): T => a[rnd(a.length)]!
const A = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
const chars = (k: number, a = A) => Array.from({ length: k }, () => a[rnd(a.length)]).join("")
const secret = () => one([() => "Zq7L" + chars(10), () => chars(8), () => "AK" + "IA" + chars(16, A.slice(26)), () => "gh" + "p_" + chars(24), () => "hf" + "_" + chars(32), () => chars(3), () => "sk" + "-" + chars(24)])()
const begin = () => one(["sk-", "sk-ant-", "AKIA", "glrt-", "gldt-", "SG.", "eyJ", "ghp_", "akia", "x"])
const bare = () => one(["", "(", "(?:", "(("]) + Array.from({ length: 1 + rnd(4) }, begin).join("|") + one(["", ")", "))"])
const blank = () => one([" ", "  ", "\t", " ".repeat(rnd(40)), ",", ", ", " ,", ",,", "\u00a0", "\ufeff", "\\n", "\\t", "\n", "\r\n", "\u2028"])
const name = () => one(["password", "API_KEY", "token", "DB_PASSWORD", "client_secret", "session", "PASS", "name", "MYSQL_PWD"])
const q = () => one(["'", '"', "`", '\\"', ""])
const tool = () => one(["curl -u a:", "sshpass -p ", "docker login -p ", "mysql -p", "mysqldump -p", "mariadb-dump -p", "openssl enc -k ", "curl.exe -u b:", "/usr/bin/curl\" -u a:", "config set password "])
const file = () => one(["main", "a_b", "v1", "x.y"]) + "." + one(["sh", "py", "js", "ts", "tsx", "json", "md", "txt", "swift", "2.3", "exe", "yml"])
const path = () => Array.from({ length: 2 + rnd(5) }, () => one(["src", "Users", "fooBar", "FooBAr", "Ab12", "ab123", "AB", chars(8), "Lib9", "x"])).join("/")
const code = () => one(["\x1b[31m", "\x1b[m", "\x1b[0K", "^[[31m", "\\u001b[31m", "\x1bs", "\x1b(0", "\x1b(B", "\u200b", "\ufe0f", "\u0301", "\u2060", "─"])
const unit = (): string => one([
  () => name() + one(["=", ": ", ":", " = "]) + (rnd(3) ? q() : "") + one([secret, file, bare, path])() + q(),
  () => { const k = q(); return `{${JSON.stringify(name())}:${JSON.stringify(unit2() + k)}}` },
  () => JSON.stringify({ a: blank() + JSON.stringify({ b: unit2(), [name()]: secret() }), c: blank() + "[1," + JSON.stringify(unit2()) + "]" }),
  () => `f(${blank()}${one(["'", '"'])}${name()}'${blank()},${blank()}"${one([bare, secret])()}"${blank()})`,
  () => `f("${name()}", "${bare()}")`, () => tool() + secret(), blank, code, () => chars(rnd(6)), secret, path, () => chars(12) + code() + secret(),
  () => "`" + name() + "`: `" + file() + "`", () => `cd x; ${name()}=\`${file()}\``, () => code() + tool() + q() + secret() + q(), () => one(["{", "}", "[", "]", '"', "'"]),
])()
const unit2 = (): string => rnd(3) ? name() + "=" + one([secret, file, bare])() : tool() + secret()
const doors: [string, (m: any, s: string) => unknown][] = [
  ["redact", (m, s) => m.redact(s)], ["redactText", (m, s) => m.redactText(s)], ["redactJsonLine", (m, s) => m.redactJsonLine(s)], ["redactDeep", (m, s) => m.redactDeep({ a: s, password: [s], [s.slice(0, 40)]: "Zq7L" + "m4Rt9W" })],
  ["redactBlocks", (m, s) => m.redactBlocks([{ type: "text", text: s }, { type: "tool_result", content: [{ type: "text", text: s.slice(5) }] }])], ["redactUnlabeled", (m, s) => m.redactUnlabeled(s)], ["redactAnsi", (m, s) => m.redactAnsi(s)],
]
const run = (f: () => unknown) => { try { return JSON.stringify(f()) } catch (e) { return "THROW " + (e as Error).message } }
const count: Record<string, [number, number, number]> = {}
const mask = (s: string) => s.replace(/[a-z]/g, "a").replace(/[A-Z]/g, "A").replace(/[0-9]/g, "9")
let texts = 0
while (Date.now() < stop) {
  let s = ""; for (let i = 1 + rnd(5); i > 0; i--) s += unit() + (rnd(2) ? blank() : "")
  if (rnd(4) === 0) s = JSON.stringify({ m: s, n: [s.slice(3), 1] }) + one(["", ",", " , ", "  "])
  texts++
  for (const [d, f] of doors) { const a = run(() => f(O, s)), b = run(() => f(N, s)); const c = (count[d] ??= [0, 0, 0]); c[0]++; if (a !== run(() => s) && /REDACTED|\*\*/.test(a)) c[1]++; if (a !== b && c[2]++ < 3) console.log("DIFF", d, mask(JSON.stringify(s))) }
}
console.log("seed", process.argv[2], "texts", texts, "[runs, with a mark, diffs]", JSON.stringify(count))
