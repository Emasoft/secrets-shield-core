import { describe, expect, test } from "bun:test"
import { endOfCodes, isOnlyCodes } from "../escape"
import { redact, redactBlocks, redactJsonLine, redactText } from "../patterns"

// Every value is put together at run time, so no scanner reads one in this file.
const ESC = "\x1b"
const V = ["Kq7", "vTz", "2mX", "w9R", "bPf"].join("")
const W = ["Zt4", "nLc", "8yH", "g3D", "sQj"].join("")
const readers = { redact, redactText, redactJsonLine }
/** `text` as the string in `depth` JSON documents, each carried as a string by the next. */
const nest = (text: string, depth: number, key = "note"): string => {
  let out = text
  for (let i = 0; i < depth; i++) out = JSON.stringify({ [key]: out })
  return out
}
const unnest = (text: string, depth: number, key = "note"): string => {
  let out = text
  for (let i = 0; i < depth; i++) out = (JSON.parse(out) as Record<string, string>)[key]!
  return out
}
const shows = (text: string, ...values: string[]): boolean => values.some(value => text.includes(value.slice(0, 6)) || text.includes(value.slice(-6)))

describe("a terminal code where a password is read", () => {
  test("isOnlyCodes and endOfCodes know a code of any kind, real or written", () => {
    const codes = [`${ESC}[0m`, `${ESC}[2J`, `${ESC}[?25h`, `${ESC}(B`, `${ESC}7`, "\x9b2J", "\\u001b[0m", "\\\\u001b[31m", `${"\\".repeat(16)}u001b[0m`, "\\x1b[K", "\\033[m", "^[[0m"]
    for (const code of codes) {
      expect([code, isOnlyCodes(code)]).toEqual([code, true])
      expect(isOnlyCodes(code + code)).toBe(true)
      expect(isOnlyCodes(code + "x9")).toBe(false)
      expect(endOfCodes(`ab${code}x9`, 2)).toBe(2 + code.length)
    }
    expect(isOnlyCodes("")).toBe(false)
    expect(endOfCodes("abc", 1)).toBe(1)
  })

  // Reported by the janitor on 0.5.0-rc7: the code was taken for the password of sshpass, looked for everywhere else, and its marker cut the second value in pieces.
  test("is not the password, and the value of the next name stays hidden whole", () => {
    const reset = "\\u001b[0m"
    for (const depth of [1, 2, 3, 4]) {
      for (const code of [`${ESC}[0m`, reset]) {
        for (const text of [`sshpass -p${code} ${V}\n${code}--password ${W.slice(0, 7)}${code}${W.slice(7)}`, `sshpass -p${code} ${V}${code} token="${W.slice(0, 9)}${code}${W.slice(9)}"`]) {
          const out = redactText(nest(text, depth)).text
          expect([depth, text, shows(out, V, W)]).toEqual([depth, text, false])
          expect(unnest(out, depth)).toContain("sshpass -p")
        }
      }
    }
  })
})

describe("a value with a code right behind it", () => {
  test("is hidden before a cursor, clear or mode code, and the code stays", () => {
    for (const code of [`${ESC}[2J`, `${ESC}[?25h`, `${ESC}[1C`, `${ESC}[3;1H`, `${ESC}(0`]) {
      for (const head of ["password=", "cd app; DB_PASSWORD=", "tool --password ", "x: 1, token: "]) {
        for (const [name, read] of Object.entries(readers)) {
          const out = read(`${head}${V}${code} done`)
          expect([name, head, code, shows(out.text, V)]).toEqual([name, head, code, false])
          expect(out.text.endsWith(`${code} done`)).toBe(true)
          expect(out.hits).toEqual({ assignment: 1 })
        }
      }
    }
  })

  test("an index and a call are still code", () => {
    for (const text of [`token=item${V}[0]`, `token=item${V}(x)`, `token=item${V}${ESC}[33m(x)`]) expect(redact(text).text).toBe(text)
  })

  test("is hidden before a bracket behind a code that v0.4.0 did not know", () => {
    for (const code of ["\\\\u001b[0m", "\\\\\\\\u001b[0m", "\\u001b(B"]) {
      for (const tail of ["[INFO] done", "(x) done", "ab[1]"]) {
        const out = redact(`PASSWORD=${ESC}[32m${V}${code}${tail}`)
        expect([code, tail, shows(out.text, V)]).toEqual([code, tail, false])
      }
    }
  })
})

describe("a line of JSON is read raw and decoded, and what either reading hides is hidden", () => {
  test("a value that a written code cuts is hidden to its end", () => {
    for (const depth of [1, 2, 3, 4]) {
      for (const [text, rest] of [
        [`Cookie: session=${V}${ESC}[2J${W}`, ""],
        [` token=${ESC}(B${V}\\033[m${W}`, ""],
        [`password: ${ESC}[32m${V}\\033[0m${W} done`, " done"],
      ] as const) {
        const out = redactText(nest(text, depth))
        expect([depth, text, shows(out.text, V, W)]).toEqual([depth, text, false])
        expect(unnest(out.text, depth).endsWith(rest)).toBe(true)
        expect(out.hits.assignment).toBeGreaterThan(0)
      }
    }
  })

  test("a tool password before a written code does not run past the end of its string", () => {
    for (const depth of [1, 2, 3, 4]) {
      const out = redactText(nest(`apikey:"${V}"sshpass -p${W}\\u001b(B`, depth)).text
      expect([depth, shows(out, V, W)]).toEqual([depth, false])
      expect(unnest(out, depth)).toStartWith('apikey:"')
    }
  })

  test("the blocks of a row are read the same way", () => {
    const text = nest(`Cookie: session=${V}${ESC}[2J${W}`, 2)
    const out = redactBlocks([{ type: "text", text }, { type: "tool_result", content: [{ type: "text", text }] }, { type: "tool_result", content: text }])
    expect(shows(JSON.stringify(out.content), V, W)).toBe(false)
  })

  test("a second value on the line keeps its own mark and the text between stays", () => {
    const out = redactText(nest(`Cookie: session=${V}${ESC}[2J${W} and token=${W}${V} end`, 1))
    const inside = unnest(out.text, 1)
    expect(shows(inside, V, W)).toBe(false)
    expect(inside).toMatch(/^Cookie: session=\S+ and token=\S+ end$/)
  })

  test("one mark for a secret in pieces: the pieces stay hidden and the codes stay", () => {
    // The first reading writes one mark and keeps the code between the pieces; aligned without the codes, the end of the value came back.
    const out = redactText(nest(` PASSWD=\\u001b[m${V.slice(0, 5)}\\u001b[m${W}${ESC}`, 2)).text
    expect(shows(out, W)).toBe(false)
    expect(out).not.toContain(V.slice(0, 5))
  })

  test("a text without a secret keeps its bytes", () => {
    for (const text of [`${ESC}[2Jword ${ESC}[0m[INFO] a[0] f(x)`, "C:\\\\dir\\\\u001b[0m x", "\\".repeat(40)]) {
      const line = nest(text, 2)
      expect(redactText(line)).toEqual({ text: line, hits: {} })
    }
  })
})
