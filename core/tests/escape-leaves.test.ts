import { describe, expect, test } from "../../test-support/testing.ts"

import { redact, TOKEN_ORDER } from "../patterns"
import { jwtWide } from "../rules/key-material"

const BS = "\\"

describe("the run behind written escapes leaves non-secrets alone", () => {
  test("masked or truncated values and ordinary text stay as they are", () => {
    const plain = ["gh" + "p_" + "*".repeat(36), "gh" + "p_abcd...wxyz", "sk-ant-...-xyz", "AK" + "IA" + "*".repeat(16), "the next step, 100 percent", `C:${BS}new${BS}tools`, `C:${BS}bin${BS}files${BS}x86${BS}0012`]
    const escapes = [`line${BS}n`, "q=%22", `a${BS}t`, `a${BS}f`, `a${BS}u0022`, `a${BS}x3d`, `a${BS}012`, `${BS}033[2J`, "^[[31m", "\x1b[2J", "\x1b[?25h", "\x1b7", "\x1b(0"]
    for (const rest of plain) for (const lead of escapes) expect(redact(lead + rest).text).toBe(lead + rest)
  })

  // WHY: applyAfterEscapes relies on it: a match of these rules cannot contain the private-use marker.
  test("no rule of that run has a negated class, a wide shorthand or a bare dot", () => {
    const sources = [...TOKEN_ORDER.map(([, source]) => source), jwtWide.pattern.source].filter((source) => /^(\\b|\(\?<[!=])/.test(source))
    expect(sources.length).toBe(23)
    for (const source of sources) {
      expect(source.includes("[^")).toBe(false)
      expect(/\\[SWD]/.test(source)).toBe(false)
      expect(/(^|[^\\])\./.test(source.split(/\[(?:\\.|[^\]\\])*\]/).join(" "))).toBe(false)
    }
  })
})

// WHY: a truncated token that still matches a rule on its own is hidden after an escape as well. This is a visible change there, which a consumer must be told.
describe("a truncated token a rule already hides", () => {
  test("is hidden alone and after a written newline", () => {
    const cut = ["gh", "p_", "Kq8Rz2Wm5Xc9Vb4Nt7Lj3Hg6", "..."].join("")
    const body = cut.slice(0, -3)
    expect(redact(`see ${cut}`).text.includes(body)).toBe(false)
    expect(redact(`line${BS}n${cut}`).text.includes(body)).toBe(false)
  })
})

describe("a value truncated too short for its rule", () => {
  test("stays visible alone and after a written escape", () => {
    const cut = ["gh", "p_", "Kq8Rz2Wm5Xc9Vb4", "..."].join("")
    for (const text of [`see ${cut}`, `line${BS}n${cut}`, `q=%22${cut}%22`]) expect(redact(text).text).toBe(text)
  })
})
