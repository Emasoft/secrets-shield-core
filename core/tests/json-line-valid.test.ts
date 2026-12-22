// redactJsonLine refuses a line when a rule breaks its JSON. A real transcript line was refused by v0.4.0, and the tool reader of v0.5.0 added more such lines: found on 2026-12-22 with generated lines like these.
import { describe, expect, test } from "claude-code/testing"

import { redact, redactJsonLine } from "../patterns"
import { sequence } from "./shell-quoting"

const NAMES = ["API_KEY", "password", "token", "--password", "PGPASSWORD", "session", "Authorization", "curl -u a:", "sshpass -p", "mysql -p", "https://h/a?token", "machine h login a password", "config set token"]
// Not here: a string that ends in NAME= and a single quote, see the last test.
const JOINERS = ["=", ": ", ":", " ", "=\x22", ": \x22", "=\\", "=[", "={", ""]
const VALUES = ["", "", "Qz7Lm2KdXc9R", "abc", "\x22", "Bearer ", "\\", "\n", "xxx", "a b"]

describe("a line of JSON stays a line of JSON", () => {
  test("strings that stop in the middle of an assignment or a command, in 3000 generated lines", { timeoutMs: 60000 }, () => {
    const random = sequence(21)
    const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)]!
    const node = (depth: number): unknown => {
      const kind = random()
      if (depth > 3 || kind < 0.5) return pick(["", "x ", "line\n", "-"]) + pick(NAMES) + pick(JOINERS) + pick(VALUES)
      if (kind < 0.6) return pick(["", "main", 1, true, null])
      if (kind < 0.8) return [node(depth + 1), node(depth + 1)]
      return { [pick(["a", "content", "token", "password"])]: node(depth + 1), gitBranch: pick(["", "main"]) }
    }
    const refused: string[] = []
    for (let i = 0; i < 3000; i++) {
      const line = JSON.stringify({ v: node(0) })
      try {
        JSON.parse(redactJsonLine(line).text)
      } catch {
        refused.push(line)
      }
    }
    expect(refused.slice(0, 5)).toEqual([])
  })

  test("the brackets after a string that ends in NAME= are not its value, also for redact", () => {
    const line = JSON.stringify({ files: [{ lines: ["API" + "KEY="] }], branch: "" })
    expect(redactJsonLine(line)).toEqual({ text: line, hits: {} })
    expect(redact(line)).toEqual({ text: line, hits: {} })
  })

  test("a single quote opened in one string and closed in another still refuses the line: what stands between them could be a password", () => {
    const line = JSON.stringify([{ a: "token=\x27" }, "\x27"])
    expect(() => redactJsonLine(line)).toThrow("redaction broke the JSON of a line")
  })

  test("a line end in JSON inside JSON ends a command", () => {
    const line = JSON.stringify({ a: JSON.stringify({ command: "curl -s done\nmytool -u admin:adm1" }) })
    expect(redactJsonLine(line)).toEqual({ text: line, hits: {} })
  })
})
