import { describe, expect, test } from "claude-code/testing"
import { redactAnsi } from "../ansi"
import { redact, redactDeep, redactJsonLine, redactText } from "../patterns"

// secrets-shield-core#26. Every value is put together at run time.
const V = ["Kq7", "vTz", "2mX", "w9R", "bPf"].join("")
const W = ["Zt4", "nLc", "8yH!", "g3D"].join("")
const M = "[JANITOR-REDACTED:assignment]"

describe("a password behind an operator of an assignment", () => {
  test("is hidden, and the expression stays", () => {
    for (const [text, hidden] of [
      [`password = env.PW || "${V}"`, `password = env.PW || "${M}"`],
      [`const dbPassword = process.env.DB_PW ?? '${W}'`, `const dbPassword = process.env.DB_PW ?? '${M}'`],
      [`token = os.environ.get("HF_TOKEN") or "${V}"`, `token = os.environ.get("HF_TOKEN") or "${M}"`],
      [`password = ok ? "${V}" : "${W}"`, `password = ok ? "${M}" : "${M}"`],
      [`secret = cached if ok else "${V}"`, `secret = cached if ok else "${M}"`],
      [`password: string = env.PW || \`${V}\``, `password: string = env.PW || \`${M}\``],
      [`f({ password: env.PW || "${V}", user: "bob7788" })`, `f({ password: env.PW || "${M}", user: "bob7788" })`],
    ] as const) {
      expect(redact(text).text).toBe(hidden)
      expect((JSON.parse(redactJsonLine(JSON.stringify({ c: text })).text) as { c: string }).c).toBe(hidden)
      expect((JSON.parse(redactText(JSON.stringify({ c: text })).text) as { c: string }).c).toBe(hidden)
    }
  })
  test("is hidden when the expression goes over line ends, stands in brackets or has the string first", () => {
    for (const nl of ["\n", "\r\n"]) {
      for (const form of [
        ["password = ok", "  ? A", "  : B"], ["password = ok ?", "  A :", "  B"], ["const password =", "  ok ? A : B;"], ["  password: ok", "    ? A", "    : B,"], ["password = ok ? A", "  : B"],
        ["password = env.PW ||", "  A"], ["password = env.PW", "  ?? A"], ["password = (", "    A", "    if ok", "    else B", ")"], ["password = (ok) ? (A) : (B)"], ["password = A if ok else B"], ["password = A or read()"], ["password = A || read()"],
      ]) {
        const text = form.join(nl).replace("A", `"${V}"`).replace("B", `"${W}"`)
        const hidden = form.join(nl).replace("A", `"${M}"`).replace("B", `"${M}"`)
        expect(redact(text).text).toBe(hidden)
        expect(redactText(text).text).toBe(hidden)
        expect((JSON.parse(redactJsonLine(JSON.stringify({ c: text })).text) as { c: string }).c).toBe(hidden)
      }
    }
  })
  test("is hidden right behind the sign, whatever follows it (secrets-shield-core#39)", () => {
    for (const form of [
      "password = (A)", "password =\n  A;", "const password: string =\n  A;", "password = (\n    A\n)", "password = A + x", "password = A foo", 'connect(host="h", password = A, x=1)', "password = A.strip()", "x = 1; password = A; y()", "password := A", `password = A 'b'`,
    ]) {
      const text = form.replace("A", `"${V}"`)
      const hidden = form.replace("A", `"${M}"`)
      for (const out of [redact(text).text, redactText(text).text, (JSON.parse(redactJsonLine(JSON.stringify({ c: text })).text) as { c: string }).c, (JSON.parse(redactText(JSON.stringify({ c: text })).text) as { c: string }).c]) expect(out).toBe(hidden)
      expect(redactAnsi(text).text).not.toContain(V)
    }
  })
  test("a string inside a longer secret does not uncover the rest of it", () => {
    for (const [open, close] of [["token='", "' end"], ['password: "', '" end'], ["--password '", "' end"], ["sshpass -p '", "' h"], ["curl -u 'a:", "' h"]] as const) {
      const inner = open.includes("'") ? '"' : "'"
      for (const between of ["&token=", "x||", "&password=c?", ",token=("]) {
        const text = `${open}${W}${between}${inner}${V}${inner}${close}`
        for (const out of [redact(text).text, redactText(JSON.stringify({ c: text })).text, redactJsonLine(JSON.stringify({ c: text })).text, redactAnsi(text).text]) expect([text, out.includes(W), out.includes(V)]).toEqual([text, false, false])
      }
    }
  })
  test("blanks at the ends of the string stay, the value between them is hidden (secrets-shield-core#29)", () => {
    for (const [before, after] of [["db_password=' ", "'"], ["db_password='", " '"], ['password: "\t', '" y'], ['x token = "  ', '\t" foo'], ['{"a":1,"password":" ', '","b":2}'], [`say "password=' `, `'"`]] as const) {
      const text = `${before}${V}${after}`
      for (const out of [redact(text).text, redactText(text).text, (JSON.parse(redactJsonLine(JSON.stringify({ c: text })).text) as { c: string }).c]) expect(out).toBe(`${before}${M}${after}`)
    }
  })
  test("a passphrase of three or more lower-case words is hidden under the name of a password (secrets-shield-core#29)", () => {
    for (const phrase of ["orange lantern seven", "orange lantern seven marbles", "blue-whale 42 kettle drum", "amber fox river stone kite lamp"]) {
      for (const [before, after] of [['db_password="', '"'], ["password = '", "' foo"], ['const passphrase = "', '";'], ['{"a":1,"password":"', '","b":2}'], ['x passwd: " ', ' " y'], ['password = ("', '")']] as const) {
        const text = `${before}${phrase}${after}`
        for (const out of [redact(text).text, redactText(text).text, (JSON.parse(redactJsonLine(JSON.stringify({ c: text })).text) as { c: string }).c]) expect(out).toBe(`${before}${M}${after}`)
        expect(redactAnsi(text).text).not.toContain(phrase)
      }
      expect(redactDeep({ password: phrase }).value).toEqual({ password: M })
    }
  })
  test("messages about a password, two words and text between strings are left", () => {
    for (const text of ['password: "is too short"', 'password: "should be at least eight long"', 'password: "please enter one"', 'errors.password = "does not match confirmation"', 'password: "two words"', 'secret = "three plain words"', '"token: " some plain words here "x"', '"password: " some plain words "x"', 'passwordHint = "three plain words"', '"x/password": "three plain words"', 'password = "--- --- ---"', 'password = "12 34 56 78"'])
      expect(redact(text)).toEqual({ text, hits: {} })
  })
  test("the text between two strings is no value between blanks, and the secret behind it stays hidden", () => {
    for (const lead of ["it's ", "x ' y "]) for (const between of [" Db2_Password=", " --client2-Secret="]) {
      expect(redact(`${lead}'token: '${between}'${V}'`).text).toBe(`${lead}'token: '${between}'${M}'`)
    }
    for (const between of [" Db2_Password=", " --client2-Secret=", " Abc123xyz "]) for (const lead of ["", "\n", "x".repeat(1999), "x".repeat(2100)]) {
      const out = redact(`${lead}"token: "${between}"${V}"`).text
      expect([between, out.startsWith(`${lead}"token: "${between}"`)]).toEqual([between, true])
      if (between.endsWith("=")) expect(out).not.toContain(V)
    }
  })
  test("a value that holds a marker is left with its marker", () => {
    for (const text of [`password = "xyzAbc12-${M}" ok`, `password = ok ? "xyzAbc12-${M}" : "auto"`]) expect(redact(text)).toEqual({ text, hits: {} })
  })
  test("code between two strings, the end of a longer key and a URL are no such value", () => {
    for (const text of [`u = "&token="+user1IdAb+"&x="`, `"scripts/token.py": "sha256:${"0a1b2c3d".repeat(8)}", "b": 1`, `token = "https://a.example/${V}" foo`, `token = "auto" foo`, `password === "${V}"`, `{"a":"x\\npassword='${V}' y`])
      expect(redact(text)).toEqual({ text, hits: {} })
  })
  test("the next line is read only when the expression goes on", () => {
    for (const text of [
      `password = read()\nurl = a || "${V}"`, `password = a ||\n  b\nurl = c || "${V}"`, `password: a ? b : c,\n  id: d || "${V}"`, `password = ok\n\n  ? "${V}"`, `password = ok ?\n\n  "${V}"`, `password:\n\n\nIs it ok? "${V}"`, `def get(token: str):\n    return cached or "${V}"`, `token:\n  id: a || "${V}"`, `token = read()\nif a or "${V}":\n  pass`,
      `TOKEN=\nURL=a || "${V}"`, `token: str\n: "${V}"`, `password:\n  name: "${V}"`, `password = "auto" if ok else "manual"`, `password = ok\n  ? "present"\n  : "missing"`,
    ]) expect(redact(text)).toEqual({ text, hits: {} })
  })
  test("names, words, results and other members are left", () => {
    for (const text of [
      'token = os.environ.get("HF_TOKEN") or os.environ.get("HF_TOKEN_2")', 'api_key = key or "FMP_API_KEY2"', 'token = opts.token || "auto"', 'password = ok ? "present" : "missing"',
      `c ? "${"PASS"}" : "${"FAIL"}"`, 'token = a ? "utf-8" : "base64"', `x = env.X || "${V}"`, `if (token == a || "${V}") y()`, `password = read(); url = a || "${V}"`, `const t = { token: a, id: b || "${V}" }`, 'secretName = a || "my-secret-2"',
    ]) expect(redact(text)).toEqual({ text, hits: {} })
  })
  test("many names take linear time, on one line and over many", { timeoutMs: 120000 }, () => {
    const cpu = (n: number, unit: string): number => {
      const text = unit.repeat(n)
      const from = process.cpuUsage()
      redact(text)
      const { user, system } = process.cpuUsage(from)
      return (user + system) / 1000
    }
    for (const unit of ["token=a||b?c:d ", "token=\n?\n(\n:\n", 'token="a" if (\n']) {
      cpu(1000, unit)
      expect(cpu(16000, unit) / cpu(4000, unit)).toBeLessThan(10)
    }
  })
})
