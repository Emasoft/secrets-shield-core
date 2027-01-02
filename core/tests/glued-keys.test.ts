// Keys that touch a run of x, and values whose quote never closes: found by a consumer on 0.5.0-rc3 (secrets-shield-core#7).
import { describe, expect, test } from "../../test-support/testing.ts"

import { mark, redact } from "../patterns"
import { measureLinear } from "./load/timing"

// Every fake is assembled at run time, so no line of this file reads as a secret.
const body = (n: number): string => "aB3dE5fG7hJ9kL1mN3pQ5rS7tU9vW2yZ4".repeat(4).slice(0, n)
const upper = "QZ7LM2KDWC9RT4PB"
const keys: Array<[string, string]> = [
  ["AWS", "AK" + "IA" + upper], ["Google", "AI" + "za" + body(35)], ["npm", "np" + "m_" + body(36)], ["GitHub", "gh" + "p_" + body(36)], ["Slack", "xo" + "xb-1234567890-1234567890-" + body(24)],
  ["SendGrid", "S" + "G." + body(22) + "." + body(43)], ["JWT", "ey" + "J" + body(30) + ".ey" + "J" + body(30) + "." + body(40)],
]

describe("a provider key that touches a run of x is hidden", () => {
  test("before it, after it and on both sides, without a name", () => {
    for (const [name, key] of keys) {
      for (const run of ["xxx", "xxxxxxxxxx", "XXXXXXXXXXXX"]) {
        for (const text of [`see ${run}${key} end`, `see ${key}${run} end`, `see ${run}${key}${run} end`]) expect(`${name} ${redact(text).text.includes(key)}`).toBe(`${name} false`)
      }
    }
  })

  test("a run that touches the name of an AWS secret, and keys far from each other in one text", () => {
    const secret = body(40)
    for (const join of [" = ", "=", ": \x27", "\x22: \x22"]) expect(redact(`XXXXaws_secret_access_key${join}${secret} end`).text).not.toContain(secret)
    const basic = "dXNlcjpw" + "YXNzd29yZDEy"
    for (const name of ["Authorization", "Proxy-Authorization"]) for (const scheme of ["Basic", "Bearer", "token"]) expect(redact(`xxxx${name}: ${scheme} ${basic} end`).text).not.toContain(basic)
    const google = "AI" + "za" + body(35)
    const text = `xxx ${"word ".repeat(200)}xxxxxxxx${google} ${"word ".repeat(200)}${google}XXXX maxxximum`
    expect(redact(text).text).not.toContain(google)
    expect(redact(text).text.length).toBe(text.length - 2 * google.length + 2 * mark("google-api-key").length)
  })

  test("a key of a fixed length that ends in x of its own", () => {
    for (const end of ["x", "xx", "xxx"]) {
      const fixed = [["AWS", "AK" + "IA" + upper.slice(end.length) + end.toUpperCase()], ["Google", "AI" + "za" + body(35 - end.length) + end], ["npm", "np" + "m_" + body(36 - end.length) + end], ["SendGrid", "S" + "G." + body(22) + "." + body(43 - end.length) + end]] as const
      for (const [name, key] of fixed) for (const run of ["xxx", "XXXXXXXX"]) {
        for (const text of [`see ${key}${run} end`, `see ${run}${key} end`, `see ${run}${key}${run} end`]) expect(`${name} ${end} ${redact(text).text.includes(key)}`).toBe(`${name} ${end} false`)
      }
    }
  })

  test("a run of x alone, and a word that holds one, stay", () => {
    for (const text of ["xxxxxxxxxxxx", "see XXXX-XXXX and xxx.example", "np" + "m_xxxxxxxx", "np" + "m_" + "X".repeat(40), "AI" + "za" + "x".repeat(60), "maxxxximum"]) expect(redact(text)).toEqual({ text, hits: {} })
  })
})

describe("the search beside runs of x is linear", () => {
  for (const [name, unit] of [["one run", "x"], ["many short runs", "xxxa"], ["prefixes before runs", "np" + "m_xxxx "], ["many long words with a run", "placeholder_xxxx_value\n"], ["names with a run and a value", "xxxx_long_setting_name = some_value "]] as const) {
    test(name, { timeoutMs: 120000 }, () => {
      const make = (n: number): string => unit.repeat(Math.ceil(n / unit.length)).slice(0, n)
      expect(measureLinear((text) => redact(text).text.length, make, 16 * 1024, 128 * 1024).verdict).toBe("linear")
    })
  }
})

describe("the quote of a value that never closes stays in the text", () => {
  test("plain, single, and escaped in serialized text", () => {
    for (const quote of ["\x22", "\x27", "\\\x22"]) expect(redact(`password=${quote}${body(12)} `).text).toBe(`password=${quote}${mark("assignment")} `)
  })
  test("a value with a second quote in it is still hidden whole", () => {
    expect(redact(`password=\x22${body(8)}\x22${body(8)}`).text).toBe(`password=${mark("assignment")}`)
  })
})
