// Keys that touch a run of x, and values whose quote never closes: found by the janitor on 0.5.0-rc3 (secrets-shield-core#7).
import { describe, expect, test } from "../../test-support/testing.ts"

import { mark, redact, redactJsonLine, redactText } from "../patterns"
import { redactAnsi } from "../ansi"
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

describe("provider keys with nothing between them (TRDD-TAZDN7T1)", () => {
  const glue: Array<[string, string]> = [...keys, ["Slack app", "xa" + "pp-1-A0B1C2D3E4F-1234567890123-" + body(40).toLowerCase()]]
  test("each pair, and three of them, behind a blank, a sign and a written tab, through every entry point", { timeoutMs: 120000 }, () => {
    for (const [first, a] of glue) for (const [second, b] of glue) for (const [before, after] of [["x ", " end"], ["(", ")"], ["a;\t", "\n"]] as const) for (const text of [before + a + b + after, before + a + b + a + after]) {
      const line = JSON.stringify({ c: text })
      for (const out of [redact(text).text, redactText(line).text, redactJsonLine(line).text]) expect(`${first} ${second} ${out.includes(a.slice(-14)) || out.includes(b.slice(-14))}`).toBe(`${first} ${second} false`)
    }
  })
  test("each key has its own marker and count, and a second pass changes nothing", () => {
    const [github, npm] = ["gh" + "p_" + body(36), "np" + "m_" + body(36)]
    const once = redact(`x ${github}${npm}${github} end`)
    expect(once).toEqual({ text: `x ${mark("github-token")}${mark("npm-token")}${mark("github-token")} end`, hits: { "github-token": 2, "npm-token": 1 } })
    expect(redact(once.text)).toEqual({ text: once.text, hits: {} })
  })
  test("one key whose body holds another name stays one key, and ordinary words with such letters stay", () => {
    const inside = "sk-" + "proj-" + body(24) + "hf_" + body(20)
    expect(redact(`x ${inside} end`)).toEqual({ text: `x ${mark("openai-key")} end`, hits: { "openai-key": 1 } })
    for (const text of ["task-disk-risk-analysis-of-the-desk-lamp-and-the-task-list-of-today", "my_half_hf_shelf_hf_task_disk_and_more_words_here_hf_"]) expect(redact(text)).toEqual({ text, hits: {} })
  })
  test("with a colour code between two keys and inside each, also in place through redactAnsi", { timeoutMs: 120000 }, () => {
    const cut = (key: string): string => `${key.slice(0, 18)}\x1b[31m${key.slice(18)}`
    for (const [first, a] of glue) for (const [second, b] of glue) for (const text of [`x ${a}\x1b[31m${b} end`, `x ${cut(a)}${cut(b)} end`]) {
      for (const out of [redact(text).text, redactText(JSON.stringify({ c: text })).text, redactAnsi(text).text]) {
        const seen = out.replaceAll("\x1b[31m", "").replaceAll("\\u001b[31m", "")
        expect(`${first} ${second} ${seen.includes(a.slice(-14)) || seen.includes(b.slice(-14))}`).toBe(`${first} ${second} false`)
      }
    }
  })
  // WHY keys that all differ (the janitor on 0.5.0-rc7): a repeated key is hidden as a copy of the first one, so a test with one body cannot see that the last key was missed.
  test("two to six different keys in a row", { timeoutMs: 120000 }, () => {
    let seed = 7
    const next = (n: number): number => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) % n
    const random = (n: number): string => Array.from({ length: n }, () => "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz0123456789"[(next(59 * 64) / 64) | 0]).join("")
    const make = [() => "gh" + "p_" + random(36), () => "gh" + "s_" + random(48), () => "np" + "m_" + random(36), () => "sk-" + "ant-api03-" + random(93), () => "wh" + "sec_" + random(32), () => "S" + "G." + random(22) + "." + random(43), () => "ey" + "J" + random(33) + ".ey" + "J" + random(60) + "." + random(43)]
    for (let i = 0; i < 400; i++) {
      const row = Array.from({ length: 2 + (i % 5) }, () => make[(next(make.length * 64) / 64) | 0]!())
      const text = `a\t${row.join("")}\n`
      for (const out of [redact(text).text, redactText(JSON.stringify({ c: text })).text, redactJsonLine(JSON.stringify({ c: text })).text]) expect(row.filter(key => out.includes(key.slice(-12))).length).toBe(0)
      // The same with a colour code between the keys, and inside each.
      for (const coded of [row.join("\x1b[31m"), row.map(key => `${key.slice(0, 15)}\x1b[31m${key.slice(15)}`).join("")]) for (const out of [redact(`x ${coded} end`).text, redactText(JSON.stringify({ c: coded })).text, redactJsonLine(JSON.stringify({ c: coded })).text, redactAnsi(`x ${coded} end`).text]) {
        const seen = out.replaceAll("\x1b[31m", "").replaceAll("\\u001b[31m", "")
        expect(row.filter(key => seen.includes(key.slice(-12))).length).toBe(0)
      }
    }
  })
  test("the end of one key and the name of the next one read as a third name", () => {
    const [first, second] = ["gh" + "p_" + body(34) + "gl", "sk-" + "ant-api03-" + body(60)]
    expect(redact(`x ${first}${second} end`).text).toBe(`x ${mark("github-token")}${mark("anthropic-key")} end`)
  })
  test("more keys in one run than are read at once", () => {
    const many = Array.from({ length: 50 }, (_, i) => "gh" + "p_" + String(i).padStart(2, "0") + body(34)).join("")
    expect(redact(`x ${many} end`)).toEqual({ text: `x ${mark("github-token").repeat(50)} end`, hits: { "github-token": 50 } })
  })
  test("many names in one run take linear time", { timeoutMs: 180000 }, () => {
    for (const unit of ["sk-", "sk-1", `sk-${body(20)}`, `${("gh" + "p_" + body(36)).repeat(2)} `]) expect(measureLinear(text => redact(text).text.length, n => unit.repeat(Math.ceil(n / unit.length)), 16 * 1024, 128 * 1024).verdict).toBe("linear")
  })
})
