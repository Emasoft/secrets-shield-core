import { describe, expect, test } from "claude-code/testing"

import { redact, TOKEN_ORDER } from "../patterns"
import { jwtWide } from "../rules/key-material"

const BS = "\\"

describe("the run behind written escapes leaves non-secrets alone", () => {
  test("masked or truncated values and ordinary text stay as they are", () => {
    const plain = ["gh" + "p_" + "*".repeat(36), "gh" + "p_abcd...wxyz", "sk-ant-...-xyz", "AK" + "IA" + "*".repeat(16), "the next step, 100 percent", `C:${BS}new${BS}tools`]
    for (const rest of plain) for (const lead of [`line${BS}n`, "q=%22", `a${BS}t`]) expect(redact(lead + rest).text).toBe(lead + rest)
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
