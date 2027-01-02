// secrets-shield-core#28: the pattern for assignment lines took seconds on a quote with a long run of blanks behind it. replaceAssignments reads the line once and must give what the pattern gave.
import { describe, expect, test } from "../../test-support/testing.ts"
import { mark, redact, redactJsonLine, replaceAssignments } from "../patterns"
import { measureLinear } from "./load/timing"

// The pattern of v0.4.0, kept here for the comparison only.
const PATTERN =
  /^([ \t]*(?:export[ \t]+)?(?:(?:const|let|var|readonly|final|static|private|public)[ \t]+)*["']?)([A-Za-z_][A-Za-z0-9_.-]*)(["']?[ \t]*(?::[ \t]*[A-Za-z<>[\]|]+[ \t]*)?[=:][ \t]*)(["'`]?)([^\n\r]*?)\4([,;]?(?:[ \t]+(?:#|\/\/).*)?[ \t]*)$/gm

const parts = (_match: string, ...groups: string[]): string => `<${groups.slice(0, 6).map(group => JSON.stringify(group)).join("|")}>`
const same = (text: string): void => {
  const now = replaceAssignments(text, parts)
  const before = text.replace(PATTERN, parts)
  if (now !== before) expect([text, now]).toEqual([text, before])
}

describe("assignment lines (secrets-shield-core#28)", () => {
  test("every value of up to 5 signs is parted as the pattern parted it", { timeoutMs: 120000 }, () => {
    const signs = ["'", '"', " ", "#", "/", ",", ";", "z", "\u2028", "\n", "="]
    const go = (text: string, left: number): void => {
      same(`a=${text}`)
      if (left > 0) for (const sign of signs) go(text + sign, left - 1)
    }
    go("", 5)
  })
  test("longer texts of several lines too", { timeoutMs: 120000 }, () => {
    const pieces = ["'", '"', "`", " ", "\t", "#", "//", " # ", ",", ";", "z", "\u2029", "\n", "\r\n", "\\", "=", ": ", "b: string = ", "export K='", '\nx-y: "', "const q="]
    let state = 5
    const next = (n: number): number => (state = (state * 48271) % 2147483647) % n
    for (let i = 0; i < 40000; i++) same(Array.from({ length: 1 + next(24) }, () => pieces[next(pieces.length)]!).join(""))
  })
  test("several assignments with two kinds of quotes, joined by U+2028", { timeoutMs: 120000 }, () => {
    const heads = ["a=", "b: '", 'c="', "d='x' ", 'e="y" # ']
    const values = ["", "z", "'", '"', "z' ", 'z";', "' x", '" // x']
    const lines = heads.flatMap(head => values.map(value => head + value))
    for (const first of lines) for (const second of lines) for (const third of [...heads, ...values]) same([first, second, third].join("\u2028"))
  })
  test("the time grows with the length", { timeoutMs: 120000 }, () => {
    for (const [head, fill] of [["a='", " "], ["password='", " "], ['token: "', "\t"], ["a='", "' "], ["a=", ", "], ["", "a='z\u2028"], ["", "a='z' b\u2028"]] as const) {
      const make = (n: number): string => head + fill.repeat(n / fill.length) + "z"
      expect([head, fill, measureLinear(text => replaceAssignments(text, match => match).length, make, 16 * 1024, 128 * 1024).verdict]).toEqual([head, fill, "linear"])
    }
  })
  test("a password behind a long run of blanks is hidden or left as before", () => {
    const value = ["Zq7Lm4", "Rt9Wx2kVb8"].join("")
    const lines = [`password='${value}'${" ".repeat(5000)}# note`, `password=${value}${" ".repeat(5000)}`]
    for (const line of lines) for (const out of [redact(line).text, redactJsonLine(JSON.stringify({ a: line })).text]) expect(out).not.toContain(value)
  })
  // The end of a line was looked for with a pattern that tried a run of blanks inside the line again from each of them: 32,000 blanks beside one hidden value took over a second.
  test("a long run of blanks on the line of a hidden value costs time in step with its length", { timeoutMs: 120000 }, () => {
    const value = ["Zq7Lm4", "Rt9Wx2kVb8"].join("")
    for (const [head, tail] of [[`x password='${value}' y='`, "'"], [`x password='${value}' `, "y"], [`{"a":"password='${value}' `, 'y"}']] as const) {
      const make = (n: number): string => head + " ".repeat(n) + tail
      expect(redact(make(5000)).text).not.toContain(value)
      expect([head.slice(0, 3), tail, measureLinear(text => redact(text).text.length, make, 16 * 1024, 128 * 1024).verdict]).toEqual([head.slice(0, 3), tail, "linear"])
    }
  })
  // `docker inspect` prints a list this way, one item on each line. The closing quote of an item goes with its value, so the document is broken, as in v0.4.0. Two repairs that kept the quote showed the secrets below: a weak value that
  // stands again in the list, and the argument of a command on the next line, which was read as text with one quote more.
  test("in JSON printed over several lines nothing shows behind an item that is an assignment", () => {
    const [weak, strong, hex] = [["zq8k", "w41xy"].join(""), ["Zq7Lm4", "Rt9Wx2kVb8"].join(""), ["9f3a7c1e5b2d8f60", "a4c7e913d6b8f205"].join("")]
    for (const text of [`[\n  "DB_PASSWORD=${weak}",\n  "run --db ${weak}"\n]`, `[\n  "${weak}",\n  "DB_PASSWORD=${weak}"\n]`, `[\n  '${weak}',\n  'secret: ${weak}'\n]`]) expect(redact(text).text).not.toContain(weak)
    const cipher = ["openssl enc", " -k "]
    for (const quote of ['"', "'"]) for (const comma of [",", ""]) for (const [command, flag] of [...["-b session=", "-u me:"].map(rest => ["curl ", ` ${rest}`]), ["mysql", " -p"], cipher]) {
      const out = redact(`${command} \\\n${quote}API_KEY=${strong}${quote}${comma}\n${quote}${flag}${hex}${quote}`).text
      expect([command, out.includes(strong), out.includes(hex)]).toEqual([command, false, false])
    }
    const line = JSON.stringify({ a: `curl x\n'API_KEY=${strong}'\n' -b session=${hex}'` })
    expect(redactJsonLine(line).text).not.toContain(hex)
  })
  // secrets-shield-core#34, and a key of a JSON line whose blanks were tried again from each place.
  test("a text that holds every character from the private-use area up keeps each of them", () => {
    let area = ""
    for (let code = 0xe000; code < 0x10000; code++) area += String.fromCharCode(code)
    let every = ""
    for (let code = 0; code < 0x10000; code++) every += String.fromCharCode(code)
    for (const text of [every, every.replace("a", ""), every.replace("a", "").replace("b", "")]) expect(redact(text).text === text).toBe(true)
    const cut = `${area}\\n${["gh", "p_", "aB3dE5fG7hJ9"].join("")}\uffff${"aB3dE5fG7hJ9".repeat(2)}`
    expect(redact(cut).text === cut).toBe(true)
  })
  test("a text that holds every character, and a JSON key with a long run of blanks, are read in step with their length", { timeoutMs: 120000 }, () => {
    const token = ["gh", "p_", "aB3dE5fG7hJ9".repeat(3)].join("")
    let every = ""
    for (let code = 0; code < 0x10000; code++) every += String.fromCharCode(code)
    for (const text of [`${every}\\n${token} end`, `${every.slice(0xe000, 0xffff)}\\n${token} end`]) {
      const out = redact(text).text
      expect(out.includes(token)).toBe(false)
      expect(out.replace(mark("github-token"), token).replaceAll("\uffff", "") === text.replaceAll("\uffff", "")).toBe(true)
    }
    for (const sign of ["a=", "password:"]) expect([sign, measureLinear(text => redactJsonLine(text).text.length, n => `{"${sign}${" ".repeat(n)}x":"y"}`, 4 * 1024, 32 * 1024).verdict]).toEqual([sign, "linear"])
  })
})
