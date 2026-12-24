import { describe, expect, test } from "claude-code/testing"
import { redact, redactJsonLine, redactText } from "../patterns"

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
  test("names, words, results and other members are left", () => {
    for (const text of [
      'token = os.environ.get("HF_TOKEN") or os.environ.get("HF_TOKEN_2")', 'api_key = key or "FMP_API_KEY2"', 'token = opts.token || "auto"', 'password = ok ? "present" : "missing"',
      `c ? "${"PASS"}" : "${"FAIL"}"`, 'token = a ? "utf-8" : "base64"', `x = env.X || "${V}"`, `if (token == a || "${V}") y()`, `password = read(); url = a || "${V}"`, `const t = { token: a, id: b || "${V}" }`, 'secretName = a || "my-secret-2"',
    ]) expect(redact(text)).toEqual({ text, hits: {} })
  })
  test("many names on one line take linear time", { timeoutMs: 120000 }, () => {
    const cpu = (n: number): number => {
      const text = "token=a||b?c:d ".repeat(n)
      const from = process.cpuUsage()
      redact(text)
      const { user, system } = process.cpuUsage(from)
      return (user + system) / 1000
    }
    cpu(1000)
    expect(cpu(16000) / cpu(4000)).toBeLessThan(10)
  })
})
