// A value never goes past the end of the JSON string it starts in. A string or a key that stops in the middle of an assignment or a command closes with a quote that reads as an opening one: the value then took the
// brackets or the next string, redactJsonLine refused the line, and redactText left the decoded strings of the line unread. A real transcript line and generated lines showed it on 2026-12-22, and a consumer showed the key.
import { describe, expect, test } from "../../test-support/testing.ts"

import { redact, redactDeep, redactJsonLine, redactText } from "../patterns"
import { measureLinear } from "./load/timing"
import { sequence } from "./shell-quoting"

// Assembled at run time, so no line of this file reads as a secret.
const PASSWORD = "Qz7Lm2Kd" + "Xc9Rt4Wb"
const TOKEN = "gh" + "p_" + "aB3dE5".repeat(6)
const NAMES = ["API_KEY", "password", "token", "--password", "PGPASSWORD", "session", "curl -u a:", "sshpass -p", "mysql -p", "docker login -p", "https://h/a?token", "config set token"]
const JOINERS = ["=", "= ", ": ", ":", " ", "=\x22", "=\x27", ": \x22", ": \x27", "=\\", "\\", "=[", "={", ""]
const SECRETS = [`sshpass -p ${PASSWORD} ssh h`, `curl -u a:${PASSWORD} h`, `x\nPGPASSWORD=${PASSWORD}`, `x\ntoken: ${PASSWORD}`, `https://h/a?token=${PASSWORD}&b=1`, `config set token ${PASSWORD}`, `use\n${TOKEN}`]
const OUTPUTS: Array<[string, (line: string) => string]> = [
  ["redactJsonLine", (line) => redactJsonLine(line).text],
  ["redactText", (line) => redactText(line).text],
  ["redactDeep", (line) => (redactDeep({ line }).value as { line: string }).line],
]

describe("a line of JSON stays a line of JSON and hides its secrets", () => {
  test("next to strings and keys that stop in the middle of an assignment or a command", { timeoutMs: 60000 }, () => {
    const random = sequence(21)
    const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)]!
    const node = (depth: number): unknown => {
      const kind = random()
      if (depth > 2 || kind < 0.5) return random() < 0.3 ? pick(SECRETS) : pick(["", "x ", "line\n", "-"]) + pick(NAMES) + pick(JOINERS)
      if (kind < 0.6) return pick(["", "main", 1, true, null, "\x22", "\x27"])
      if (kind < 0.8) return [node(depth + 1), node(depth + 1)]
      return { [random() < 0.5 ? pick(["a", "content", "token"]) : pick(NAMES) + pick(JOINERS)]: node(depth + 1), b: node(depth + 1) }
    }
    const wrong: string[] = []
    for (let i = 0; i < 1500; i++) {
      const line = JSON.stringify({ v: node(0), w: pick(SECRETS) })
      for (const [name, run] of OUTPUTS) {
        try {
          const text = run(line)
          JSON.parse(text)
          if (!text.includes(PASSWORD) && !text.includes(TOKEN)) continue
        } catch {}
        wrong.push(`${name} ${line}`)
      }
    }
    expect(wrong.slice(0, 5)).toEqual([])
  })

  test("a key that ends in NAME= hides its value and does not stop the reading of the other strings", () => {
    for (const key of ["password=", "API" + "_KEY= ", "token:", "client_secret="]) {
      const line = JSON.stringify({ [key]: PASSWORD, note: `use\n${TOKEN}`, more: `x\npassword=${PASSWORD}` })
      for (const [name, run] of OUTPUTS) {
        const text = run(line)
        expect(`${name} ${text.includes(PASSWORD) || text.includes(TOKEN)}`).toBe(`${name} false`)
        expect(Object.keys(JSON.parse(text) as object)).toEqual([key, "note", "more"])
      }
    }
  })

  test("the text between two strings is no value", () => {
    for (const doc of [{ files: [{ lines: ["API" + "KEY="] }], branch: "" }, [{ a: "token=\x27" }, "\x27"], ["password:", [null, 1], ""]]) {
      const line = JSON.stringify(doc)
      for (const [, run] of OUTPUTS) expect(run(line)).toBe(line)
      expect(redact(line)).toEqual({ text: line, hits: {} })
    }
  })

  test("also on a line with text around the JSON, and pretty-printed: the JSON stays and a secret beside it is hidden", () => {
    const doc = { files: [{ lines: ["API" + "KEY=", "sshpass -p \\"] }], token: ["mysql -p="], note: `use\n${TOKEN}`, more: `x\npassword=${PASSWORD}`, branch: "" }
    const harmless = JSON.stringify({ files: [{ lines: ["API" + "KEY="] }], branch: "" })
    for (const [before, after] of [["", ","], ["12:", ""], ["    12\t", ""], ["INFO got ", ""], ["[INFO] ", ""], ["[2026-12-22 10:00] [main] {a} ", ""], ["[a] [b] [c] [d] [e] [f] [g] ", ""], ["", " took 5 ms"], ["", " [200]"], ["", " {ok} [\x22a\x22]"], ["msg=\x22x y\x22 ", " by=\x27me\x27"], ["it\x27s ", ""], ["", " token="], ["", " token=\x22\x22 \x22x\x22"], ["password= ", ""]] as const) {
      const out = redactText(before + JSON.stringify(doc) + after).text
      expect(out.startsWith(before) && out.endsWith(after)).toBe(true)
      expect(Object.keys(JSON.parse(out.slice(before.length, out.length - after.length)) as object)).toEqual(Object.keys(doc))
      // Not PASSWORD: behind an escape on a line with a prefix it stays visible, as in v0.4.0 (docs/API.md, "A line with text before the JSON").
      expect(out).not.toContain(TOKEN)
      expect(redactText(before + harmless + after)).toEqual({ text: before + harmless + after, hits: {} })
    }
    for (const run of [redact, redactText]) {
      const out = run(JSON.stringify(doc, null, 2)).text
      expect(() => JSON.parse(out)).not.toThrow()
      expect(out).not.toContain(TOKEN)
    }
  })

  test("a key that stops in an assignment gives its value the context of the name, any other key does not", () => {
    for (const key of ["token:", "token= ", "export TOKEN=", "export TOKEN=\x22", "x password=\x27"]) {
      for (const [name, run] of OUTPUTS) expect(`${name} ${key} ${run(JSON.stringify({ [key]: PASSWORD })).includes(PASSWORD)}`).toBe(`${name} ${key} false`)
    }
    const line = JSON.stringify({ "Token?": "yes1", "export TOKEN": "yes1", "password ": "yes1", "token: last used": "2026-12-22", "token: \x22last used\x22": "2026-12-22", "Jwt:ClientId": "yes1" })
    expect(redactJsonLine(line)).toEqual({ text: line, hits: {} })
  })
  test("KNOWN LIMIT: after 8 brackets that open no document the JSON of a line is no longer found, and redact can break it as v0.4.0 does", () => {
    const line = JSON.stringify({ files: [{ lines: ["API" + "KEY="] }], branch: "" })
    expect(redact("[a] ".repeat(7) + line).hits).toEqual({})
    expect(redact("[a] ".repeat(8) + line).hits).toEqual({ assignment: 1 })
  })

  test("a password can hold brackets and start with JSON", () => {
    for (const value of ["}1234567", "]12345", ",1234567"]) expect(redact(`cd app; password="${value}" npm start`).text).not.toContain(value)
    for (const value of ["[]Qz7Lm2Kd", "Qz7{}Lm2Kd", "Qz7[]Lm2Kd", "[1]Qz7Lm2Kd"]) for (const quote of ["\x22", "\x27"]) {
      expect(redact(`sshpass -p ${quote}${value}${quote} ssh host`).text).not.toContain("Lm2Kd")
      expect(redactJsonLine(JSON.stringify({ command: `sshpass -p ${quote}${value}${quote} ssh host` })).text).not.toContain("Lm2Kd")
    }
  })

  for (const [name, start, unit] of [["brackets that open no document", "", "{[ token=a1b2c3d4 "], ["many documents on one line", "", "{\x22a\x22:\x22token=a1b2c3d4 \x22} "], ["one long broken document", "{", "\x22x token=a1b2c3d4\x22, "], ["brackets that never close", "", "[\x22token=a1b2c3d4 \x22,"]] as const) {
    test(`${name}: the search for JSON is linear`, { timeoutMs: 120000 }, () => {
      const make = (n: number): string => (start + unit.repeat(Math.ceil(n / unit.length))).slice(0, n)
      expect(measureLinear((text) => redact(text).text.length, make, 8 * 1024, 64 * 1024).verdict).toBe("linear")
    })
  }

  test("a line end in JSON inside JSON ends a command", () => {
    const line = JSON.stringify({ a: JSON.stringify({ command: "curl -s done\nmytool -u admin:adm1" }) })
    expect(redactJsonLine(line)).toEqual({ text: line, hits: {} })
  })
})
