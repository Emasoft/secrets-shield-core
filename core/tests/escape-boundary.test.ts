import { describe, expect, test } from "../../test-support/testing.ts"

import { redact, redactDeep, redactJsonLine } from "../patterns"

// WHY: applyAfterEscapes reads a copy with a marker behind each written escape. These cases pin what the marker must not leak or change.
const BS = "\\"
const token = ["gh", "p_", "Kq8Rz2Wm5Xc9Vb4Nt7Lj3Hg6Fd1Sa0PoIuYt"].join("")

describe("a token right after a written escape", () => {
  test("is hidden, and so is a copy of it glued to a letter elsewhere in the text", () => {
    const done = redact(`line${BS}n${token} and again x${token}`)
    expect(done.text.includes(token)).toBe(false)
  })

  test("redacting twice changes nothing", () => {
    const once = redact(`a${BS}t${token} q=%22${token}%22`)
    const twice = redact(once.text)
    expect(twice.text).toBe(once.text)
    expect(twice.hits).toEqual({})
  })

  test("no marker character stays in the output, and a private-use character of the input is kept", () => {
    const own = String.fromCharCode(0xe000)
    const done = redact(`${own}${BS}n${token}`)
    expect(done.text).toBe(`${own}${BS}n[JANITOR-REDACTED:github-token]`)
  })

  test("is hidden by redactDeep and by redactJsonLine on a line with text before the JSON", () => {
    const line = JSON.stringify({ msg: JSON.stringify({ out: `x\n${token}` }) })
    expect(JSON.stringify(redactDeep({ out: line }).value).includes(token)).toBe(false)
    expect(redactJsonLine(`12: ${line}`).text.includes(token)).toBe(false)
  })
})
