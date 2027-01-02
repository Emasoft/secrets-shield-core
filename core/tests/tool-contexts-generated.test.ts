import { describe, expect, test } from "../../test-support/testing.ts"

import { redact, redactDeep, redactJsonLine } from "../patterns"
import { makeCase, makeNested, sequence, TEMPLATES, type Case } from "./shell-quoting"

// WHY this file exists: see shell-quoting.ts. The first run of this generator found an escaped blank, an escaped quote and a command after a written line end, which eight rounds of review had not.
const cases = (seed: number, count: number): Case[] => {
  const random = sequence(seed)
  return Array.from({ length: count }, () => makeCase(random))
}
/** The commands that show a part of their password in the output of `run`, a few of them for the failure message. The values are random, so printing them shows no secret. */
const shown = (seed: number, count: number, run: (command: string) => string): string[] => cases(seed, count).filter(({ command, words }) => {
  const out = run(command)
  return words.some((word) => out.includes(word))
}).map(({ command }) => command).slice(0, 5)

describe("a tool password is hidden in every quoting style shell-quoting.ts writes", () => {
  for (const seed of [1, 2, 3]) {
    test(`redact, sequence ${seed}`, { timeoutMs: 60000 }, () => {
      expect(shown(seed, 1500, (command) => redact(command).text)).toEqual([])
    })
  }

  test("redactJsonLine keeps the line valid, and redactDeep", { timeoutMs: 60000 }, () => {
    const line = (command: string): string => {
      const out = redactJsonLine(JSON.stringify({ command, next: "x:y" })).text
      expect(JSON.parse(out).next).toBe("x:y")
      return out
    }
    expect(shown(4, 1000, line)).toEqual([])
    expect(shown(5, 1000, (command) => JSON.stringify(redactDeep({ command }).value))).toEqual([])
  })

  test("in a string of another command, of source code or of JSON", { timeoutMs: 60000 }, () => {
    const random = sequence(7)
    const leaks = Array.from({ length: 1000 }, () => makeNested(random)).filter(({ command, words }) => {
      const out = redact(command).text
      return words.some((word) => out.includes(word))
    })
    expect(leaks.map(({ command }) => command).slice(0, 5)).toEqual([])
  })

  // WHY beside the random sequences: they almost never write one plain word with a sign at each end, and 85884 of their commands missed that `!Summer24!` stayed visible.
  test("an ordinary password with any sign before and after it, in every tool form and quoting", { timeoutMs: 120000 }, () => {
    const styles = [(text: string) => text.replace(/[^A-Za-z0-9]/g, "\\$&"), (text: string) => `\x27${text}\x27`, (text: string) => `"${text.replace(/[\\"$\x60]/g, "\\$&")}"`]
    const visible: string[] = []
    for (const template of TEMPLATES) for (const word of ["letmein", "Summer24", "Tr0ub4dor"]) for (const sign of ["", ..."!@#^&*()-_=+[]};:,.>/?|~"]) for (const quote of styles) {
      const password = sign + word + sign
      const command = template.replace("@", "admin:").replace("W", () => quote(password)).replace("U", () => quote(`admin:${password}`))
      if (redact(command).text.includes(word) || redactJsonLine(JSON.stringify({ command })).text.includes(word)) visible.push(command)
    }
    expect(visible.slice(0, 5)).toEqual([])
  })

  test("the text around the argument does not change", { timeoutMs: 60000 }, () => {
    const changed = cases(6, 1500).filter(({ command, before, after }) => {
      const out = redact(command).text
      return !out.startsWith(before) || !out.endsWith(after)
    })
    expect(changed.map(({ command }) => command).slice(0, 5)).toEqual([])
  })
})
