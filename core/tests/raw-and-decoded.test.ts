import { describe, expect, test } from "../../test-support/testing.ts"
import { endOfCodes, isOnlyCodes, stripTerminalCodes } from "../escape"
import { redact, redactBlocks, redactDeep, redactJsonLine, redactText } from "../patterns"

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

  // Reported by a consumer on 0.5.0-rc7: the code was taken for the password of sshpass, looked for everywhere else, and its marker cut the second value in pieces.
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
    for (const code of [`${ESC}[2J`, `${ESC}[?25h`, `${ESC}[1C`, `${ESC}[3;1H`, `${ESC}(0`, "^[[2J", "^[[0m", "^[(0"]) {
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
    for (const text of [`token=item${V}[0]`, `token=item${V}(x)`, `token=item${V}${ESC}[33m(x)`, `token=item${V}^[[33m(x)`, `token=item${V}${ESC}[2J[0]`]) expect(redact(text).text).toBe(text)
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

// The pair check of a consumer on 0.5.0-rc7: 1,446 rows where v0.4.0 hid a value and rc7 showed it.
describe("a token, a code and the name of a secret in one run", () => {
  const TOKENS = [["AK", "IA", "4P6KYAJ5LFN4LWST"].join(""), ["gl", "pat-", "np4rgnecT38Tc6O49CDW"].join("")]
  const VALUE = ["gkZ", "TbWR5", "TrwAW", "vvjoCOj"].join("")
  const CODES = [`${ESC}[0m`, `${ESC}(B`, `${ESC}[K`, "\\u001b(B", "\\e[m", "\\033[0m", "\\x1b[K"]
  const pieces = (text: string): string => CODES.reduce((rest, code) => rest.replaceAll(JSON.stringify(code).slice(1, -1), "").replaceAll(code, ""), text)

  test("the token and the value are hidden, wherever the codes stand", { timeoutMs: 120000 }, () => {
    for (const token of TOKENS) for (const [i, inToken] of ["", ...CODES].entries()) for (const [k, between] of CODES.entries()) {
      // Each code stands in each place, and each pair of the first two places is tried; the third place and the name go round.
      const inValue = ["", ...CODES][(i + 3 * k) % 8]!
      const name = ["password=", "--password=", "password: "][(i + k) % 3]!
      const text = `see ${token.slice(0, 9)}${inToken}${token.slice(9)}${between}${name}${VALUE.slice(0, 8)}${inValue}${VALUE.slice(8)} end`
      for (const [reader, out] of Object.entries({ redact: redact(text), redactText: redactText(text), redactJsonLine: redactJsonLine(nest(text, 1)), nested: redactText(nest(text, 1)) })) {
        const left = pieces(out.text)
        expect([reader, text, shows(left, token, VALUE)]).toEqual([reader, text, false])
        expect(left).toMatch(/see .* end/)
      }
    }
  })

  test("a name behind one dash and a written character set is hidden, as v0.4.0 did", () => {
    for (const text of [`see ${TOKENS[0]}\\u001b(B-password=${VALUE}${ESC}[0m end`, `7\\u001b(B-password=${ESC}[m${VALUE}`]) for (const read of [redact, redactText]) expect(shows(read(text).text, VALUE)).toBe(false)
    expect(shows(redact(nest(`\n${ESC}(B-password=${ESC}[m${VALUE}`, 1)).text, VALUE)).toBe(false)
    expect(shows(redactJsonLine(nest(`see ${TOKENS[1]}\\e[m-password=${VALUE}${ESC}[0m end`, 1)).text, VALUE)).toBe(false)
  })

  test("a code inside the name of a secret does not part it", () => {
    for (const code of CODES) for (const name of [`db_pass${code}word=`, `API${code}_KEY=`, `aws_secret${code}_token=`]) expect([name, shows(redact(`x ${name}${VALUE} y`).text, VALUE)]).toEqual([name, false])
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

  test("a value that is nothing but a written code keeps the line JSON, with a member behind it", () => {
    for (const code of ["\\u001b[m", "\\033[0m", "\\x1b[K", "\\u001b(B", `${ESC}[0m`]) for (const text of [code, `x ${code}`, `${code}${code}`, `sshpass -p${code}`]) {
      for (const name of ["password", "api_key", "note"]) {
        const line = JSON.stringify({ [name]: text, n: 1, inner: JSON.stringify({ [name]: text, token: V }) })
        for (const read of [redactText, redactJsonLine]) {
          const out = JSON.parse(read(line).text) as { n: number; inner: string }
          expect(out.n).toBe(1)
          expect(shows((JSON.parse(out.inner) as { token: string }).token, V)).toBe(false)
        }
      }
    }
  })

  // An ordinary command: the password is asked for. Standing in both documents, it lost the rest of the inner one in 0.5.0-rc7.
  test("an unfinished command in a document and in the one it carries takes nothing behind its string", () => {
    for (const command of ["mysql -u root -p", "sshpass -p", "docker login -u me -p", "curl -u me:", "curl -u", "--password=", "npm config set token"]) for (const depth of [1, 2, 3]) {
      const members = { cwd: "/tmp", token: V, n: 1 }
      let line = JSON.stringify({ command, ...members })
      for (let i = 0; i < depth; i++) line = JSON.stringify({ command, k: 1, inner: line })
      for (const [name, read] of Object.entries(readers)) {
        const out = read(line).text
        expect([name, command, depth, shows(out, V)]).toEqual([name, command, depth, false])
        let doc = JSON.parse(out) as Record<string, unknown>
        for (let i = 0; i < depth; i++) doc = JSON.parse(doc.inner as string) as Record<string, unknown>
        expect([name, depth, { ...doc, token: "" } as Record<string, unknown>]).toEqual([name, depth, { command, ...members, token: "" }])
      }
    }
  })

  test("a password in the inner document is hidden to its end and no further", () => {
    const line = JSON.stringify({ command: "mysql -u root -p", inner: JSON.stringify({ command: `mysql -u root -p${V}`, n: 1 }) })
    for (const read of Object.values(readers)) expect(JSON.parse((JSON.parse(read(line).text) as { inner: string }).inner)).toEqual({ command: "mysql -u root -p[JANITOR-REDACTED:assignment]", n: 1 })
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

// Found by the review of 0.5.0-rc8 before it was built.
describe("places where two codes, or a code and a quote, stand near a name", () => {
  const [A, B] = [["AK", "IA", "4P6KYAJ5"].join(""), "7N4LWSTQ"]
  const CODES = [`${ESC}[0m`, `${ESC}[K`, `${ESC}(B`, "\\u001b[0m"]
  test("a token cut by a code is hidden, with a name behind it that a code cuts too", () => {
    for (const code of CODES) for (const prefix of ["", "db_", "my", "app-", "x_"]) for (const [name, read] of Object.entries(readers)) {
      const out = read(`see ${A}${code}${B}${code}${prefix}${code}password=${V} end`).text
      expect([name, code, prefix, out.includes(A), out.includes(B), shows(out, V)]).toEqual([name, code, prefix, false, false, false])
    }
  })
  test("a name that a code cuts before its dash is one name", () => {
    for (const code of CODES) for (const text of [`9${code}access${code}-token=${V}`, `x:9${code}db${code}-password=${V}`, `a/b${code}db${code}-password=${V}`]) expect([text, shows(redact(text).text, V)]).toEqual([text, false])
  })
  test("a quoted value behind a code stays in its document, and the line stays JSON", () => {
    for (const key of ["password", "credentials", "note"]) for (const code of CODES) for (const depth of [1, 2, 3]) for (const read of [redactText, redactJsonLine]) {
      const out = read(nest(`token=${code}"${V}" end`, depth, key)).text
      expect([key, code, depth, shows(out, V)]).toEqual([key, code, depth, false])
      JSON.parse(out)
    }
  })
  test("a user and a password given to curl as JSON", () => {
    for (const text of [`curl -u '{"admin":"${V}"}' https://h.example`, `curl -u {"admin":"${V}"} https://h.example`]) for (const read of [redact, redactText]) expect(shows(read(text).text, V)).toBe(false)
  })
  test("redactBlocks hides what redactText hides behind a tool option and a code", () => {
    const text = nest(`docker login -p ${ESC}[Ktoken: ${V}`, 1)
    expect(shows(JSON.stringify(redactBlocks([{ type: "text", text }]).content), V)).toBe(false)
  })
})

describe("a line of JSON stays one, whatever stands behind a code", () => {
  const LINK = `${ESC}]8;;https://h.example/r${ESC}\\`, CLOSE = `${ESC}]8;;${ESC}\\`
  test("a link end before an escape, and two codes before the closing quote", () => {
    for (const behind of ["\nDone in 3 s", "\tnext", '" tail', "\\ x", ""]) for (const code of [CLOSE, `\\u001b[0m${ESC}[0m`, "\\u001b[0m", `${"\\".repeat(8)}${ESC}[0m`]) for (const name of ["out", "password"]) for (const depth of [0, 1]) {
      const inner = JSON.stringify({ [name]: `password=${LINK}${V}${code}${behind}`, log: `x\nAPI_KEY=${W}`, n: 1 })
      for (const read of [redactText, redactJsonLine]) {
        const out = read(nest(inner, depth)).text
        expect([behind, code, name, depth, shows(out, W)]).toEqual([behind, code, name, depth, false])
        const doc = JSON.parse(unnest(out, depth)) as { out: string; n: number }
        expect(doc.n).toBe(1)
        if (name === "out" && behind.startsWith("\n")) expect(doc.out.endsWith(behind)).toBe(true)
      }
    }
    const empty = JSON.stringify({ password: `\\u001b[0m${ESC}[0m`, n: 1 })
    expect((JSON.parse(redactText(empty).text) as { n: number }).n).toBe(1)
  })
  test("a member that is called __proto__ is kept", () => {
    const out = redactDeep(JSON.parse(`{"__proto__":"hello","a":"password=${V}"}`)).value
    expect(JSON.stringify(out)).toBe('{"__proto__":"hello","a":"password=[JANITOR-REDACTED:assignment]"}')
  })
})

describe("the raw reading of redactJsonLine", () => {
  const GL = ["gl", "pat-", "np4rgnecT38Tc6O49CDW"].join("")
  const M = "[JANITOR-REDACTED:assignment]"
  test("is joined string by string: exact text and counts, also beside an old mark or an unusual escape", () => {
    for (const [before, tail] of [["", "end"], ['"a":"[JANITOR-REDACTED:jwt]",', "end"], ["", "a\\/b"], ["", "caf\\u00e9"]]) for (const esc of ["\\u001b", "\\u001B"]) {
      const out = redactJsonLine(`{${before}"note":"see ${GL}\\\\e[m-password=${V}${esc}[0m ${tail}"}`)
      expect(shows(out.text, V)).toBe(false)
      expect(out.hits).toEqual({ "gitlab-pat": 1, assignment: 1 })
      expect((JSON.parse(out.text) as { note: string }).note).toMatch(/^see \[JANITOR-REDACTED:gitlab-pat\]\\e\[m[^ ]*\[JANITOR-REDACTED:assignment\]\x1b\[0m /)
    }
  })
  test("never throws and never breaks the line", () => {
    const [begin, end] = [["-----BEGIN", "PRIVATE KEY-----"].join(" "), ["-----END", "PRIVATE KEY-----"].join(" ")]
    const body = V.repeat(4)
    expect(JSON.parse(redactJsonLine(JSON.stringify({ a: `${begin}\n${body}${ESC}[0m`, b: "x" })).text)).toHaveProperty("b")
    expect(shows(redactText(JSON.stringify([begin, `${ESC}[0m${body}`, end, "x"])).text, V)).toBe(false)
    redactText(`{"u":"a\\nhttps://bob:${V.slice(0, 5)}${ESC}[0m${V.slice(5)}@h.example/x"}`)
  })
  test("redactBlocks: a short password behind a written line end", () => {
    const text = '{"out":"x\\npassword=' + V.slice(0, 7) + '"}'
    expect(redactBlocks([{ type: "text", text }])).toEqual({ content: [{ type: "text", text: `{"out":"x\\npassword=${M}"}` }], hits: { assignment: 1 } })
  })
})

describe("what is a code and what is a password", () => {
  test("the code behind the option stays, the password is hidden: exact output", () => {
    for (const code of [`${ESC}[0m`, `${ESC}]8;;u\x07`, "\\u001b[0m"]) expect(redact(`sshpass -p${code} ${V} x`).text).toBe(`sshpass -p${code} [JANITOR-REDACTED:assignment] x`)
    // Codes that no reading removes: the gap terminal-code-gaps of KNOWN-MISSES. The code is no password all the same, so no mark takes its place.
    for (const code of [`${ESC}+0`, `${ESC}[38;5`, ESC.repeat(10), "\\U0000001b[0m"]) expect(redact(`sshpass -p${code} word x`).text).toBe(`sshpass -p${code} word x`)
    expect(redact(`api_key="${ESC}[0m${ESC}[1;31m" then ${ESC}[0m${ESC}[1;31mword`).text).toContain(`then ${ESC}[0m${ESC}[1;31mword`)
  })
  test("a password that starts like a link or a title is a password", () => {
    for (const start of ["\\e]", "^[]", `${ESC}]0;`]) expect([start, shows(redact(`sshpass -p${start}${V} ssh h`).text, V)]).toEqual([start, false])
    for (const text of [`${ESC}]0;${V}`, `${ESC}]8;;h\x9c${V}`, "\\e]x"]) expect(isOnlyCodes(text)).toBe(false)
    for (const text of ["\\u001b]8;;https://h.example/r\\u0007", "^[]8;;h^G", `${ESC}M`, `${ESC}D`, `${"\\".repeat(16)}u001b[0m`]) expect([text, isOnlyCodes(text)]).toEqual([text, true])
  })
  test("many open links on one line take linear time", { timeoutMs: 120000 }, () => {
    const cpu = (n: number): number => {
      const text = "a=b^[[J^[] ".repeat(n)
      const from = process.cpuUsage()
      redact(text)
      const { user, system } = process.cpuUsage(from)
      return (user + system) / 1000
    }
    cpu(2000)
    expect(cpu(40000)).toBeLessThan(5000)
  })
  test("coloured source with an index far behind the code is left", () => {
    const text = `token=item2Token${ESC}[33m[0]`
    expect(redact(text).text).toBe(text)
  })
  test("a password behind escapes in an inner document, and a document with a line end before it", () => {
    const command = `\u00e9\u00e9\u00e9\u00e9 mysql -u root -p${V}`
    expect(shows(redact(`{"a":"mysql -u root -p","b":${JSON.stringify(`{"c":"${"\\u00e9".repeat(4)} mysql -u root -p${V}"}`)}}`).text, V)).toBe(false)
    expect(shows(redactText(nest(command, 3)).text, V)).toBe(false)
    const inner = '\n{"command":"mysql -u root -p","n":1}'
    const line = JSON.stringify({ command: "mysql -u root -p", inner })
    expect(redactText(line)).toEqual({ text: line, hits: {} })
  })
})

// From the review for false hits and the review of the newest changes, both on 0.5.0-rc8 before it was built.
describe("coloured source is source", () => {
  const same = (text: string): void => {
    for (const [name, read] of Object.entries(readers)) expect([name, read(text)]).toEqual([name, { text, hits: {} }])
  }
  test("an identifier before a code as cat -v prints it, with a member, a call or a template behind it", () => {
    same("login(token=cache2^[[90m.^[[39mget(key), user=me)")
    same("login(password=self.settings.auth.^[[01;31m^[[Kpassword^[[m^[[K)")
    same("`access_token=ya29.$^[[33m{first}^[[39m.${segment}`")
    for (const behind of ["", " done", ")", ",", ";"]) expect(shows(redact(`password=${V}^[[0m${behind}`).text, V)).toBe(false)
  })
  test("a coloured bracket before a list of names in quotes is no call", () => {
    same(JSON.stringify({ stdout: `    ${ESC}[1m[${ESC}(B${ESC}[m'gitlab-scim-token', 'gitlab-scim-token', j('gl', 'soat-'), slice(20, 18)],` }))
  })
  test("a command between two links, before a line end", () => {
    const link = (text: string): string => `${ESC}]8;;https://docs.example/a${ESC}\\${text}${ESC}]8;;${ESC}\\`
    for (const depth of [1, 2, 3, 4]) {
      const line = nest(`run ${link("mysql -u root -p")}${ESC}[0m to log in\ntoken=${W}\n`, depth)
      const out = redactText(line).text
      expect(unnest(out, depth)).toBe(`run ${link("mysql -u root -p")}${ESC}[0m to log in\ntoken=[JANITOR-REDACTED:assignment]\n`)
      const plain = nest(`${link("Password:")}\nlogin2 failed\n`, depth)
      expect(redactText(plain)).toEqual({ text: plain, hits: {} })
    }
  })
})

describe("the second value of a string", () => {
  test("behind a hidden one, a code and a name that the code glues to it", () => {
    for (const between of ["", `${ESC}[K`]) {
      const text = JSON.stringify({ a: `api_key=${V}${ESC}[Kaccess-token: ${between}"${W}" end` })
      for (const out of [redactText(text).text, redactJsonLine(text).text, JSON.stringify(redactBlocks([{ type: "text", text }]).content)]) expect(shows(out, V, W)).toBe(false)
    }
  })
  test("a copy that starts inside an escape takes the escape with it, any other backslash stays", () => {
    for (const [first, escape] of [["b", "\\u001"], ["n", "\\"], ["7", "\\u000"]]) {
      const value = `${first}Kd8f-Qz3xLm92`
      const out = redactText(`{"a":"password=${value}","b":"x${escape}${value} y"}`).text
      expect([first, shows(out, value.slice(1))]).toEqual([first, false])
      expect((JSON.parse(out) as { b: string }).b).toBe("x[JANITOR-REDACTED:assignment] y")
    }
    expect(redact(`password=${V}-x9\nC:\\${V}-x9`).text).toBe("password=[JANITOR-REDACTED:assignment]\nC:\\[JANITOR-REDACTED:assignment]")
  })
})

// Each of these fails when one condition of the code is taken out (mutations of 2026-12-24).
describe("conditions that no other test needs", () => {
  test("a value that ends in a dot or a dollar before a code written ^[ is a part of a name", () => {
    for (const text of ["login(password=self.settings2.auth.^[[01;31m^[[K)", "token=ya29.$^[[33m ", "token=item2.^[[0m x"]) expect(redact(text)).toEqual({ text, hits: {} })
  })
  test("redactBlocks hides a value of plain text that a code cuts", () => {
    const out = redactBlocks([{ type: "text", text: `x token=${ESC}[32m${V.slice(0, 7)}${ESC}[0m${V.slice(7)}` }])
    expect(shows(JSON.stringify(out.content), V)).toBe(false)
    expect(out.hits).toEqual({ assignment: 1 })
  })
  test("the end of a link in a document three or four deep", () => {
    for (const depth of [1, 2, 3, 4]) for (const text of [`password=${ESC}]8;;u\x07${V}`, `password=\\u001b]8;;u\\u0007${V}`]) expect([depth, text, shows(redact(nest(text, depth)).text, V)]).toEqual([depth, text, false])
  })
  test("a key block over three members does not make redactText throw", () => {
    const [begin, end] = [["-----BEGIN", "PRIVATE KEY-----"].join(" "), ["-----END", "PRIVATE KEY-----"].join(" ")]
    const text = JSON.stringify({ a: begin, b: `${ESC}[0m${V.repeat(4)}`, c: end, d: `password=${W}${ESC}[0m x` })
    for (const out of [redactText(text).text, JSON.stringify(redactBlocks([{ type: "text", text }])), JSON.stringify(redactDeep([text]))]) expect(shows(out, V, W)).toBe(false)
  })
  test("letters written as \\u00e9 in an inner document do not move the end of a string", () => {
    // redact reads the raw line only, so no reading of the decoded string makes up for a wrong bound.
    const line = JSON.stringify({ a: "x", b: JSON.stringify({ c: "\u00e9".repeat(9), d: `curl -u me:${V}`, n: 1 }) }).replaceAll("\u00e9", "\\u00e9")
    const out = JSON.parse(redact(line).text) as { b: string }
    expect(JSON.parse(out.b)).toEqual({ c: "\u00e9".repeat(9), d: "curl -u me:[JANITOR-REDACTED:assignment]", n: 1 })
  })
  test("a line of JSON is not read for tool passwords as one text", () => {
    const line = JSON.stringify({ password: "password=", b: `${V}curl -u me:${ESC}[31mcurl -u me:${ESC}(Bpassword=`, e: " x  " })
    expect((JSON.parse(redactText(line).text) as { b: string }).b).toContain(`curl -u me:${ESC}(B`)
  })
  const AWS = ["AK", "IA", "WMQMNDK3TQN6TR7K"].join("")
  test("a stretch that starts inside a longer one does not end it", () => {
    const line = JSON.stringify({ note: "\\u001b(B", b: JSON.stringify({ c: `curl -u me:-${AWS}\u00e9\\u001b(B${V}`, d: "x" }) })
    for (const read of [redactText, redactJsonLine]) expect(shows(read(line).text, V, AWS)).toBe(false)
  })
  test("a character that goes from the middle of a piece does not drop the second reading", () => {
    const text = `sshpass -pEY${ESC}];;\x07, ${ESC}(BCookie:session=${V}${ESC}[J${W}`
    for (const depth of [1, 2, 3]) for (const read of [redactText, redactJsonLine]) {
      const out = read(nest(text, depth)).text
      expect([depth, shows(out, V, W)]).toEqual([depth, false])
      expect(unnest(out, depth)).toContain("Cookie:session=[JANITOR-REDACTED:assignment]")
    }
  })
  test("also in a string of 200,000 characters, and many times in one, with the text between kept", { timeoutMs: 120000 }, () => {
    const one = `sshpass -pEY${ESC}];;\x07, ${ESC}(BCookie:session=${V}${ESC}[J${W}`
    for (const text of [`${"word ".repeat(40000)}${one}`, `${one}${" word".repeat(40000)}`, `${one}\nmiddle\n`.repeat(12)]) {
      const out = unnest(redactText(nest(text, 1)).text, 1)
      expect(shows(out, V, W)).toBe(false)
      expect(out.split("word").length).toBe(text.split("word").length)
      expect(out.split("middle").length).toBe(text.split("middle").length)
    }
  })
  test("a thousand such places in one string, in linear time, with every line between them kept", { timeoutMs: 120000 }, () => {
    const make = (n: number): string => Array.from({ length: n }, (_, i) => `line <${i}> of the log\nsshpass -pEY${i}${ESC}];;\x07, ${ESC}(BCookie:session=${V}${i}${ESC}[J${W}${i}x`).join("\n")
    const cpu = (n: number): number => {
      const line = nest(make(n), 1)
      const from = process.cpuUsage()
      const out = unnest(redactText(line).text, 1)
      const { user, system } = process.cpuUsage(from)
      expect([n, shows(out, V, W)]).toEqual([n, false])
      expect(Array.from({ length: n }, (_, i) => i).filter(i => !out.includes(`line <${i}> of the log`))).toEqual([])
      return (user + system) / 1000
    }
    cpu(50)
    expect(cpu(1000) / cpu(250)).toBeLessThan(12)
  })
  test("a piece that lost a character and stands whole further on does not end the joining", () => {
    const one = (i: number): string => `sshpass -pEY${ESC}]8;;\x07, ${ESC}(BCookie:session=${V}${i}${ESC}[J${W}${i}x\nline <${i}>`
    for (const late of [`see ${ESC}]8;;\x07 done`, `${ESC}]8;;http://h.example/x\x07docs${ESC}]8;;\x07 for more`, "if [ 1 ];;\x07 x"]) for (const n of [1, 20]) {
      const text = [...Array.from({ length: n }, (_, i) => one(i)), late].join("\n")
      const out = unnest(redactText(nest(text, 1)).text, 1)
      expect([late, n, shows(out, V, W)]).toEqual([late, n, false])
      for (let i = 0; i < n; i++) expect(out).toContain(`line <${i}>`)
      expect(shows(JSON.stringify(redactDeep({ note: text }).value), V, W)).toBe(false)
    }
  })
  test("a written code right behind the end of a link, real or written, in a value that never closes", () => {
    for (const text of [`token="${V}${ESC}]8;;http://h/a${ESC}\\\\u001b[0m${W}`, `token="${V}${ESC}]8;;http://h/a${ESC}\\\\u001b[0m`, ` --password EY${ESC}]8;;http://h/a${ESC}\\\\u001b[0m${W}' x`,
      // v0.4.0 did not know the charset switch, so only the new reading hides this one.
      `token="${V}${ESC}]8;;http://h/a${ESC}\\\\u001b(B${W}`,
      `token="${V}\\u001b]8;;http://h/a\\u001b\\\\\\u001b[0m${W}`]) {
      expect([text, shows(redact(text).text, V, W)]).toEqual([text, false])
      for (const depth of [1, 2, 3]) for (const read of [redactText, redactJsonLine]) expect([depth, shows(read(nest(text, depth)).text, V, W)]).toEqual([depth, false])
    }
  })
  test("a mark from an earlier redaction, anywhere in the string, does not end the joining", () => {
    const old = ["[JANITOR-REDACTED:", "jwt]"].join("")
    const one = `${ESC}(BCookie:session=${V}${ESC}[J${W}`
    for (const text of [`${old} ${one}`, `${one}\n${old}`, `mysql -pEY${ESC}]8;;\x07 --password EY${ESC}]8;;http://h/a${ESC}\\${W} ${old}`]) for (const read of [redactText, redactJsonLine]) {
      const out = unnest(read(nest(text, 1)).text, 1)
      expect([text, shows(out, V, W), out.split(old).length]).toEqual([text, false, 2])
    }
  })
  test("a mark that the text had is not counted as a find, a new secret of its kind is", () => {
    for (const kind of ["slack-token", "assignment"]) {
      const old = ["[JANITOR-REDACTED:", kind, "]"].join("")
      expect([kind, redactJsonLine(nest(`password=${V}${ESC}[0m${old}`, 1)).hits]).toEqual([kind, { assignment: 1 }])
      const one = `${old} sshpass -pEY${ESC}]8;;\x07, ${ESC}(BCookie:session=${V}${ESC}[J${W}`
      expect([kind, redactText(nest(one, 1)).hits]).toEqual([kind, redactText(nest(one.slice(old.length), 1)).hits])
    }
  })
  test("a secret that only the readings without codes find is hidden when one of them adds a space inside it", () => {
    for (const [first, code] of [[`${ESC}[0m`, `${ESC}[0m`], [`${ESC}]8;;h\x07`, `${ESC}]8;;http://h/a${ESC}\\${ESC}[0m`], ["\\e[1m", "\\u001b[0m"]] as const) for (const quote of ["'", '"']) {
      const text = `${first}sshpass -p${quote}x${code}Cookie:session=${W}`
      for (const out of [redact(text).text, ...[1, 2].flatMap(depth => [redact, redactText, redactJsonLine].map(read => read(nest(text, depth)).text))]) expect([text, shows(out, W)]).toEqual([text, false])
    }
  })
  test("a document in a string stays whole when a secret in it holds a quote and a bracket", () => {
    for (const text of [`sshpass -p'${ESC}(B"}Cookie:session=${W}`, `sshpass -p'${ESC}[0m{"a":"b"} Cookie:session=${W}`]) for (const depth of [2, 3]) for (const read of [redactText, redactJsonLine]) {
      const out = unnest(read(nest(text, depth)).text, depth)
      expect([text, shows(out, W)]).toEqual([text, false])
    }
  })
  test("what is hidden in a text without its codes is hidden with them", { timeoutMs: 120000 }, () => {
    let state = 7
    const pick = <T,>(list: readonly T[]): T => list[(state = (state * 48271) % 2147483647) % list.length]!
    const code = (): string => pick(["", `${ESC}[0m`, `${ESC}(B`, `${ESC}[K`, `${ESC}]8;;h\x07`, `${ESC}]8;;http://h/a${ESC}\\`, "\\u001b[0m", "\\e[1m"])
    const heads = ["sshpass -p'", 'sshpass -p"', "mysql -p", "curl -u me:", "password=", 'token="', "Cookie:session=", "Bearer ", "https://u:"]
    for (let i = 0; i < 1500; i++) {
      const part = (value: string): string => pick(["", " ", "\n", "x"]) + code() + pick(heads) + code() + value + code() + pick(["", "'", '"', "@h/p", " ssh h", ", "])
      const text = part(V) + part(W)
      const plain = redact(stripTerminalCodes(text).clean).text
      const out = stripTerminalCodes(redact(text).text).clean
      for (const value of [V, W]) if (!plain.includes(value)) expect([text, out.includes(value)]).toEqual([text, false])
    }
  })
  test("a link code behind a hidden value stays whole", () => {
    for (const link of [`${ESC}]8;;\x07`, `${ESC}];;\x07`, `${ESC}]8;;https://h.example/a${ESC}\\`]) for (const [text, left] of [
      [`(password=${V}${link}) ok`, `(password=[JANITOR-REDACTED:assignment]${link}) ok`],
      [`${ESC}[1msee token=${V}${link}${ESC}[0m) ok`, `${ESC}[1msee token=[JANITOR-REDACTED:assignment]${link}${ESC}[0m) ok`],
    ] as const) expect(unnest(redactText(nest(text, 1)).text, 1)).toBe(left)
  })
  test("a token keeps the kind of its own rule when both readings hide it", () => {
    const line = JSON.stringify({ password: `${AWS}${ESC}[0m`, b: "x" })
    expect(redactText(line).hits).toEqual({ "aws-access-key": 1 })
  })
  test("a token cut by a code before a name that a code cuts too, where the rest of the name says nothing", () => {
    const gl = ["gl", "pat-", "np4rgnecT38Tc6O49CDW"].join("")
    expect(shows(redact(`${gl.slice(0, 12)}${ESC}[0m${gl.slice(12)}${ESC}[0mdb_pass${ESC}[0mword=${V}`).text, V, gl)).toBe(false)
  })
})
