import { describe, expect, test } from "../../test-support/testing.ts"

import { mark, redact, redactBlocks, redactDeep, redactJsonLine, redactText } from "../patterns"
import { measureLinear } from "./load/timing"

// WHY this file exists: a password given to a command-line tool, in a netrc entry, to `config set` or in a URL query has no secret name beside it, so it stayed visible (TRDD-ZY42VOQ1, core issue 7).
// Every secret is assembled at run time, so no line of this file reads as a secret.
const j = (...parts: string[]) => parts.join("")
const pw = j("Qz7Lm2Kd", "Xc9Rt4Wb")
const word = j("let", "mein")
const M = mark("assignment")

/** `build(secret)` comes back as `build` of the marker, with one hit, and a second pass changes nothing. */
const hides = (build: (secret: string) => string, secret = pw) => {
  const done = redact(build(secret))
  expect(done).toEqual({ text: build(M), hits: { assignment: 1 } })
  expect(redact(done.text)).toEqual({ text: done.text, hits: {} })
}
const stays = (text: string) => expect(redact(text)).toEqual({ text, hits: {} })

describe("a password given to a command-line tool is hidden", () => {
  test("sshpass -p, apart, glued and quoted; the command it runs keeps its own options", () => {
    hides(v => `sshpass -p ${v} ssh deploy@host.example.com`)
    hides(v => `sshpass -p${v} ssh -p 2222 deploy@host.example.com`)
    hides(v => `sshpass -p \x27${v}\x27 ssh -p 2222 deploy@host.example.com`)
    hides(v => `sshpass -v -p "${v}" scp -P 2222 a b`)
    hides(v => `cd app && /usr/bin/sshpass -p ${v} ssh host`, word)
    stays("ssh -p 2222 deploy@host.example.com")
    stays("sshpass -e ssh -p 2222 deploy@host.example.com")
    stays("sshpass -f pw.txt ssh host")
  })

  test("docker login -p and --password, not docker run -p", () => {
    hides(v => `docker login -u me -p ${v} registry.example.com`)
    hides(v => `docker login --username me --password ${v} registry.example.com`, word)
    hides(v => `docker login registry.example.com -u me -p=${v}`)
    hides(v => `docker --config /tmp/d login -u me -p ${v}`)
    stays("docker run -p 8080:80 nginx")
    stays("docker compose -p myproject1 up")
    stays("docker login -u me --password-stdin registry.example.com")
  })

  test("curl -u, --user and --proxy-user: only the part after the colon", () => {
    hides(v => `curl -u admin:${v} https://api.example.com/v1`)
    hides(v => `curl -uadmin:${v} https://api.example.com/v1`)
    hides(v => `curl -sSu "admin:${v}" https://api.example.com/v1`)
    hides(v => `curl --user=admin:${v} https://api.example.com/v1`)
    hides(v => `curl -x proxy.example.com:8080 --proxy-user bob:${v} https://example.com`)
    hides(v => `curl -s https://example.com \\\n  -H "Accept: */*" \\\n  -u admin:${v}`)
    hides(v => `curl -u "admin:${v}" https://example.com`, j("a:b", "&c#d,e(f"))
    stays("curl -u admin https://api.example.com/v1")
    stays("curl -o out.txt https://api.example.com:8443/v1")
  })

  // Found by reading the reader (TRDD-JUCQD6QL): an option without a value took the word login for its value, and curl flags that were not listed ended the search for u.
  // In 0.5.0-rc1 to rc6 the marker of the inner value kept the pass for assignments from reading the outer one, and the first secret showed; v0.4.0 hid it.
  test("a copy of a value that stands in a tool password behind a name is hidden", () => {
    const value = j("7c1e9a4f2b8d", "6035ae17c94b")
    for (const command of ["sshpass -p DB_PASSWORD=V -b session=V", "sshpass -p password=V --cookie session=V"]) {
      const text = command.replaceAll("V", value)
      for (const out of [redact(text).text, redactText(JSON.stringify({ c: text })).text]) expect([command, out.includes(value)]).toEqual([command, false])
    }
    // Numbers of a document are left to the other passes: the document stays whole, also inside a string of another one.
    for (const number of [j("-12345678", ".12345678e5"), j("8261937", "4052664"), "2.5e-7", "1234"]) {
      for (const shape of [`["sshpass -p DB_PASSWORD=",N,"y",{"lat":N}]`, `["sshpass -p DB_PASSWORD=",N,"y",N,"z"]`, `{"command":"sshpass -p DB_PASSWORD=N","lat":N}`]) {
        const text = shape.replace(/\bN\b/g, number)
        for (const [doc, inner] of [[text, false], [JSON.stringify([text]), true]] as const) for (const out of [redact(doc).text, redactText(doc).text]) {
          const read = JSON.parse(out) as string[]
          if (inner) expect(() => JSON.parse(read[0]!)).not.toThrow()
        }
      }
    }
  })
  test("a password with a sign that ends a URL parameter is hidden whole when it stands elsewhere too", () => {
    const key = ["API", "KEY"].join("_")
    for (const sign of ["&", "#", ";", ",", "|", "(", "}"]) {
      const [front, rest] = [j("Qz7", "Lm2"), j("Xc9R", "t4Wb")]
      const value = front + sign + rest
      for (const text of [`GET https://h.example/?token=${value}&b=1 then ${key}="${value}"`, `${key}="${value}" then https://h.example/?token=${value}`]) {
        for (const out of [redact(text).text, redactText(text).text, redactJsonLine(JSON.stringify({ a: text })).text, JSON.stringify(redactDeep({ a: text }).value), JSON.stringify(redactDeep([text, `see https://h.example/?token=${value} end`]).value), JSON.stringify(redactBlocks([{ type: "text", text: `see https://h.example/?token=${value} end` }, { type: "tool_result", content: text }]).content)]) {
          expect([sign, out.includes(rest), out.includes(front)]).toEqual([sign, false, false])
        }
      }
    }
  })
  // The independent read of ff887e3e: a mark was written into the mark, and all text behind the first copy was lost.
  test("the text around a password that is hidden already stays", () => {
    const value = j("7c1e9a4f2b8d", "6035ae17")
    const NAME = ["DB", "PASSWORD"].join("_")
    for (const secret of [value, `${value.slice(0, 8)}:${value.slice(8)}`]) for (const flag of ["-u", "--user", "-s -u"]) for (const [open, close] of [["", ""], ['"\x1b[0m', '"'], ['"', "'\""]]) {
      const text = `use ${secret} MIDDLE\ncurl ${flag} ${NAME}=${open}${secret}${close} h\x1b[0m\nlast`
      for (const out of [redact(text).text, redactText(text).text, (redactDeep([text]).value as string[])[0]!, (JSON.parse(redactJsonLine(JSON.stringify([text])).text) as string[])[0]!]) {
        expect([flag, close, out.includes(" MIDDLE\ncurl "), out.endsWith("\nlast")]).toEqual([flag, close, true, true])
        // A value of hex digits and a stray quote is hunted for with the quote only, as in v0.4.0; with a colon in it it is hidden without it too.
        if (close !== "'\"" || secret.includes(":")) expect([flag, close, out.includes(secret)]).toEqual([flag, close, false])
      }
    }
    const once = redact(`curl -u ${NAME}=${value} h`).text
    expect(redact(once).text).toBe(once)
  })
  test("a copy of a value with a terminal code behind it is hidden in another string", () => {
    const value = j("7c1e9a4f2b8d", "6035ae17")
    const key = ["API", "KEY"].join("_")
    for (const code of ["\x1b[0m", "\x1b[K", "\x1b(B", "\x1b]8;;http://h\x1b\\", ""]) for (const set of [`${key}=${value}${code}`, `export ${key}=${value}${code} x`, `--${["pass", "word"].join("")} ${value}${code}`]) {
      const line = JSON.stringify([set, `see ${value} end`, `"\\${value}"`])
      for (const out of [redactJsonLine(line).text, redactText(line).text, JSON.stringify(redactDeep(JSON.parse(line)).value)]) expect([code, set.length, out.includes(value)]).toEqual([code, set.length, false])
    }
  })
  test("a longer secret that holds the password of a tool is hidden whole in another string of a JSON line", { timeoutMs: 60000 }, () => {
    const [value, rest] = [j("7c1e9a4f2b8d", "6035ae17"), j("k7w2q9z4b", "Xm3Vd")]
    const [NAME, T] = [["DB", "PASSWORD"].join("_"), ["TOK", "EN"].join("")]
    for (const command of [`sshpass -p ${NAME}=${value} h`, `sshpass -p ${NAME}=\\'${value}\\' h`, `curl -u me:"${value}" h`]) {
      for (const second of [`run; ${T}="${value}${rest}"`, `x; ${T}="${rest}${value}"`, `config set password --password "${value}=${rest}" h`, `${T}="${value.slice(0, 6)}${rest}${value}"`]) {
        const line = JSON.stringify({ a: command, b: second })
        for (const out of [redactText(line).text, redactJsonLine(line).text, JSON.stringify(redactBlocks([{ type: "text", text: line }]).content)]) expect([command.length, second.length, out.includes(rest), out.includes(value)]).toEqual([command.length, second.length, false, false])
        expect(redactText(redactText(line).text).text).toBe(redactText(line).text)
      }
    }
  })
  // Emasoft/secrets-shield-core#21, #7: a tool, a netrc entry, a URL parameter and a call end their value at a quote or a written escape, and v0.4.0, which had none of these rules, found the copy whole.
  test("a copy of a longer secret with a quote or a written escape in it is hidden whole in the argument of a tool", { timeoutMs: 60000 }, () => {
    const rest = j("q7Rt2mWz9", "KbX4c")
    const P = ["pass", "word"].join("")
    for (const first of ["nW4", j("nW4", "kT8zB2")]) for (const sign of ["\\n", "\\t", "\\r", "\\x", "\\\\", "\\u0041", '"', "'", "`", "&", ";"]) {
      const value = first + sign + rest
      // A URL ends at a quote, so the value with one stands in an assignment with the other kind of quotes.
      const mark = sign === '"' ? "'" : '"'
      const home = "\"'`".includes(sign) ? `${["DB", "PASSWORD"].join("_")}=${mark}${value}${mark}\n` : `https://u:${value}@h.io `
      for (const use of [`sshpass -p ${value} h`, `mysql -p${value} h`, `curl -u me:${value} h`, `openssl -passin pass:${value} h`, `machine h login u ${P} ${value}`, `https://h/?token=${value}`, `npm config set ${P} ${value}`, `setenv("${["API", "KEY"].join("_")}", "${value}")`]) {
        const line = JSON.stringify({ x: home, y: use })
        for (const out of [redact(home + use).text, redact(`${use}\n${home}`).text, redactText(line).text, JSON.stringify(redactDeep({ x: home, y: use }).value), JSON.stringify(redactBlocks([{ type: "text", text: line }]).content)]) expect([sign, use.slice(0, 9), out.includes(rest)]).toEqual([sign, use.slice(0, 9), false])
        expect(() => JSON.parse(redactText(line).text)).not.toThrow()
      }
    }
  })
  // Emasoft/secrets-shield-core#21: a hidden number of a JSON document becomes a mark in quotes. The text did not have those quotes, so what was hidden behind it had no place, and a copy that only the second look found was dropped.
  test("beside a hidden number of a JSON list a copy is hidden whole, and a terminal code stays in its place", { timeoutMs: 60000 }, () => {
    const rest = j("q7Rt2mWz9", "KbX4c")
    const P = ["pass", "word"].join("")
    const number = j("4821", "3377")
    const list = `["${P}=",${number},"y"]`
    for (const sign of ["\\n", "&", "\\t"]) {
      const value = `nW4${sign}${rest}`
      for (const use of [`sshpass -p ${value} h`, `https://h/?token=${value}`]) {
        for (const text of [`https://u:${value}@h.io\n${list}\n${use}`, `[${JSON.stringify(`https://u:${value}@h.io`)},"${P}=",${number},"y",${JSON.stringify(use)}]`, `["${P}=",${number},"y",${JSON.stringify(use)},${JSON.stringify(`https://u:${value}@h.io`)}]`]) {
          for (const read of [redact, redactText]) {
            const out = read(text).text
            expect([read.name, sign, out.includes(rest), out.includes(number)]).toEqual([read.name, sign, false, false])
            if (text.startsWith("[")) expect(() => JSON.parse(out)).not.toThrow()
          }
        }
      }
    }
    // A bracket inside a copy passed for the one that ends the line; at the end of a line with a code the first and last digit stayed.
    const [secret, digits] = [j("Hn5bV3kT", "8yF6Q7"), j("48213377", "48213376")]
    for (const line of [`["${P}=",${digits},"see\\nDB_PASSWORD=${secret}","sshpass -p nW4kT8z]${rest} h","${P}=","nW4kT8z]${rest}"]`, `["\\u001b[0mzebra","${P}=",${digits},"x\\nDB_PASSWORD=${secret}"]`, `["${P}=",${digits},"zebra\\u001b[0m"]`]) {
      const out = redactText(line).text
      expect((JSON.parse(out) as string[]).length).toBe((JSON.parse(line) as string[]).length)
      expect([out.includes(secret), out.includes(rest), out.includes(digits.slice(0, 4))]).toEqual([false, false, false])
    }
    const NAME = ["API", "KEY"].join("_")
    const value = j("7c1e9a4f2b8d", "6035ae17")
    const text = `${list}\n${NAME}=${value.slice(0, 5)}\x1b[0m${value.slice(5)} y`
    const mark = redact(`${NAME}=${value}`).text.slice(NAME.length + 1)
    expect(redact(text).text).toBe(`["${P}=","${mark}","y"]\n${NAME}=${mark}\x1b[0m y`)
    expect(redact(text).hits).toEqual({ assignment: 2 })
  })
  // Emasoft/secrets-shield-core#21, found by an independent read of 3370bcfe.
  test("a known secret with a colon is hidden whole as user and password of curl", () => {
    const [a, b] = [j("Kd9mZq2x", "Lt4Q"), j("Wn8vBr5c", "Ys7Q")]
    const NAME = ["API", "KEY"].join("_")
    for (const [home, use] of [[`${NAME}=${a}:${b}`, `curl -u ${a}:${b} h`], [`export ${NAME}="${a}:${b}:"`, `curl --user "${a}:${b}:" h`]]) {
      const line = JSON.stringify({ a: home, b: use })
      for (const out of [redact(`${home}\n${use}`).text, redactText(line).text, redactJsonLine(line).text, JSON.stringify(redactDeep({ a: home, b: use }).value)]) expect([use!.slice(0, 9), out.includes(a), out.includes(b)]).toEqual([use!.slice(0, 9), false, false])
    }
  })
  test("the password of curl is hidden behind a user that holds a token or a mark", () => {
    const token = j("gh", "p_", "Ab3dEf5hIj7k", "Lm9nOpQr2tUv", "4xYz6bCd8FgH")
    const value = j("Hn5bV3kT", "8yF6Q7")
    for (const user of [`svc-${token}`, `ci-${token}.x`, `svc-${mark("github-token")}`, `NAME=${mark("assignment")}`]) for (const read of [redact, redactText]) {
      const out = read(`curl -u ${user}:${value} h`).text
      expect([user.slice(0, 5), out.includes(value), out.includes(token)]).toEqual([user.slice(0, 5), false, false])
      expect(read(out).text).toBe(out)
    }
  })
  test("on a line of JSON the copy of a tool password is hidden when the string is written with escapes", { timeoutMs: 60000 }, () => {
    const [value, a, b] = [j("Hn5bV3kT", "8yF6Q7"), j("Kd9mZq2x", "Lt4Q"), j("Wn8vBr5c", "Ys7Q")]
    const P = ["pass", "word"].join("")
    const NAME = ["DB", "PASSWORD"].join("_")
    const forms: Array<[unknown, string[]]> = [
      [{ a: `docker login -p \\\n${NAME}=${value}`, b: value }, [value]],
      [{ a: `sshpass -p \\\n${P}: ${value}`, b: value }, [value]],
      [{ a: value, b: `sshpass -p"${P}":"${value}` }, [value]],
      [{ a: `${NAME}="${a}&\\"${b}"`, b: `machine h login u ${P} ${a}&"${b}` }, [a, b]],
      [{ a: `${NAME}='${a}&"${b}'`, b: `machine h login u ${P} ${a}&"${b}` }, [a, b]],
      [{ a: JSON.stringify({ [P]: `${a}&token=${b}` }), b: `see ${a}&token=${b} end` }, [a, b]],
    ]
    // redactJsonLine reads the decoded strings only, where the value of the fourth form has a backslash that its copy has not; v0.4.0 shows it too.
    for (const [i, [doc, secrets]] of forms.entries()) for (const read of i === 3 ? [redactText] : [redactText, redactJsonLine]) {
      const out = read(JSON.stringify(doc)).text
      expect(() => JSON.parse(out)).not.toThrow()
      expect([i, read.name, secrets.map(each => out.includes(each))]).toEqual([i, read.name, secrets.map(() => false)])
    }
  })
  test("a value that repeats itself is hunted for in linear time", { timeoutMs: 120000 }, () => {
    const period = j("Kd9", "m")
    const make = (size: number): string => `${["API", "KEY"].join("_")}=${period.repeat(size / 12)}\nsee ${period.repeat(size / 6)} end`
    expect(redact(make(120)).text.includes(period)).toBe(false)
    expect(measureLinear(text => redact(text).text.length, make, 12 * 1024, 96 * 1024).verdict).toBe("linear")
  })
  test("the password of an option inside a tool password that holds a second assignment is hunted for on its own", () => {
    const [value, other] = [j("bV3/", "kT8yF6"), j("Qm5", "xW2nR")]
    const P = ["pass", "word"].join("")
    for (const tool of [`mysqldump --${P}=`, "docker login -p "]) for (const quote of ["'", '"', "`"]) for (const second of [`;token=${other}`, `,${P}:${other}`]) {
      const out = redact(`see ${value} and ${tool}${quote}--${P}=${value}${second}${quote} end`).text
      expect([tool, quote, out.includes(value), out.includes(other)]).toEqual([tool, quote, false, false])
    }
  })
  test("a secret with a terminal code behind it: a copy in another string is hidden, and the document stays whole", { timeoutMs: 60000 }, () => {
    const NAME = ["API", "KEY"].join("_")
    const value = j("7c1e9a4f2b8d", "6035ae17")
    for (const code of ["\x1b[0m", "\x1b[K", "\x1b(B", "\\x1b[0m"]) for (const behind of ["", "h", "h\\", "2", '"', "'"]) {
      for (const line of [JSON.stringify({ a: `${NAME}=${value}${code}${behind}`, b: `see ${value} end` }), JSON.stringify([`${NAME}=${value}${code}${behind}`, `\\${value}\\`]), JSON.stringify({ a: JSON.stringify({ q: `${NAME}=${value}${code}${behind}` }), b: value })]) {
        for (const read of [redactText, redactJsonLine]) {
          const out = read(line).text
          expect(() => JSON.parse(out)).not.toThrow()
          // In a document inside a string the copy is not hunted for in every form, as in v0.4.0.
          if (!line.includes('\\"q')) expect([read.name, code, behind, out.includes(value)]).toEqual([read.name, code, behind, false])
        }
      }
    }
    // A list of numbers behind a code is hidden, and the list of the document stays.
    const list = j("4718,2093,", "6052,8841")
    const line = `[[${list}],["--token \\\\x1b[0m\\"${list}\\""]]`
    expect(JSON.parse(redactText(line).text)[0]).toEqual(JSON.parse(`[${list}]`))
  })
  test("a number given to a tool leaves the numbers of a line of JSON alone, so its other secrets are read", () => {
    const [number, value] = [j("-0.77152", "03012345", "678"), j("7c1e9a4f2b8d", "6035ae17")]
    for (const command of [`curl -u :${number}`, `mysql -p${number}`, `docker login -p ${number}`]) {
      const out = redactText(`{"a":"${command}","n":${number},"b":"${["tok", "en"].join("")}=\\"${value}\\""}`).text
      expect([command, (JSON.parse(out) as { n: number }).n, out.includes(value)]).toEqual([command, Number(number), false])
    }
  })
  test("a password that is JSON itself leaves the names of another document alone", () => {
    const value = j("7c1e9a4f2b8d", "6035ae17")
    const NAME = ["DB", "PASSWORD"].join("_")
    const doc = `{"id":"${value}","n":1}`
    for (const secret of [`{"id":"${value}"}`, `k":"${value}`]) for (const out of [redact(`sshpass -p ${NAME}='${secret}' h\n${doc}`).text.split("\n")[1]!, (JSON.parse(redactText(JSON.stringify({ a: `sshpass -p ${NAME}='${secret}' h`, b: doc })).text) as { b: string }).b]) {
      expect(Object.keys(JSON.parse(out) as object)).toEqual(["id", "n"])
    }
  })
  test("the copy of such a value is hunted for without the signs of the command beside it", () => {
    const value = j("7c1e9a4f2b8d", "6035ae17c94b")
    const NAME = ["DB", "PASSWORD"].join("_")
    const json = (text: string): string[] => Object.values(JSON.parse(text) as Record<string, string>)
    // A document in a string of the same line: the recorded value took the backslash of the document with it, and the inner document was broken in 0.5.0-rc9.
    for (const quote of ["\\'", "\\`", '\\"']) for (const tool of ["sshpass -p ", "docker login -p "]) {
      const line = JSON.stringify({ a: `${tool}${NAME}=${quote}${value}${quote} h`, b: JSON.stringify({ q: `say "${value}"` }) })
      for (const [name, out] of [["redact", redact(line).text], ["redactText", redactText(line).text]] as const) {
        expect([name, tool, quote, out.includes(value)]).toEqual([name, tool, quote, false])
        expect([name, tool, quote, JSON.parse(json(out)[1]!)]).toEqual([name, tool, quote, { q: 'say "[JANITOR-REDACTED:assignment]"' }])
      }
    }
    // A quote at an end of the value, and what stands outside it.
    for (const [text, row] of [[`'V"'`, '["V"]'], [`'"V'`, '["V"]'], [`'V"}'`, '{"id":"V"}'], [`'V"],'`, '[["V"],1]']] as const) {
      const out = redact(`sshpass -p ${NAME}=${text} h\n${row}`.replaceAll("V", value)).text
      expect([text, out.split("\n")[1]]).toEqual([text, row.replace("V", "[JANITOR-REDACTED:assignment]")])
    }
    // Hidden in v0.4.0, so hidden here: the copy of a value that is too weak without the quote behind it, and of a list of numbers.
    const list = [j("4718", "2093"), j("6052", "8841")].join(",")
    for (const [text, copy] of [[`'${j("k7W2q", "9Z4b")}"'`, `${j("k7W2q", "9Z4b")}"`], [`'${j("GhTrWqPl", "MzNbVkXs")}"'`, `${j("GhTrWqPl", "MzNbVkXs")}"`], [`"${list}"`, list]] as const) {
      expect([copy.length, redact(`sshpass -p ${NAME}=${text} h\nsee ${copy} end`).text.split("\n")[1]]).toEqual([copy.length, "see [JANITOR-REDACTED:assignment] end"])
      // On a line of JSON the quote is written with a backslash. In 0.5.0-rc10 the copy showed there.
      const line = JSON.stringify({ a: `sshpass -p ${NAME}=${text} h`, b: `see ${copy} end` })
      for (const out of [redact(line).text, redactText(line).text, redactJsonLine(line).text]) expect([copy.length, (JSON.parse(out) as { b: string }).b]).toEqual([copy.length, "see [JANITOR-REDACTED:assignment] end"])
    }
    // Numbers that are left when a code is cut off are not hunted for: the document with the same numbers stays whole.
    const row = `{"l":[${list}]}`
    expect(redact(`sshpass -p "${NAME}=${list}\x1b[0m" h\n${row}`).text.split("\n")[1]).toBe(row)
    // A terminal code behind the value is no part of it.
    for (const code of ["\x1b[0m", "\x1b[K", "\x1b(B"]) {
      const line = JSON.stringify({ c: `sshpass -p "${NAME}=${value}${code}" h`, o: `use ${value} end` })
      for (const out of [redactJsonLine(line).text, redactText(line).text]) expect([code, out.includes(value)]).toEqual([code, false])
    }
    // A sign at an end with no quote between it and the value is a part of it: a colon does not end a value in quotes.
    expect(redact(`sshpass -p '${NAME}="${value}:"' h\nx ${value}: y`).text.endsWith("x [JANITOR-REDACTED:assignment] y")).toBe(true)
  })
  test("an assignment or a flag whose value holds a URL query or a tool password is hidden whole", { timeoutMs: 60000 }, () => {
    const [one, two] = [j("Qz7Lm2KdXc9", "Rt4WbHn"), j("Hq2Lw7Ec4Ju", "9Fx3Pa6Dv")]
    const url = `https://h.example/x?token=${two}`
    for (const name of ["token=", "password=", "x api_key=", "--password ", "--password=", "x token: "]) for (const between of [":", "-"]) {
      expect(redact(`${name}${one}${between}${url} end`)).toEqual({ text: `${name}[JANITOR-REDACTED:assignment] end`, hits: { assignment: 1 } })
    }
    // The value of the netrc entry takes the name of the assignment behind it.
    for (const between of ["", ";", ","]) for (const quote of ["", "\""]) {
      const text = `machine h login ann password ${one}${between}password: ${quote}${two}${quote} end`
      for (const out of [redact(text).text, redactText(JSON.stringify({ c: text })).text]) expect([out.includes(one), out.includes(two)]).toEqual([false, false])
    }
    // The same in the raw text of a JSON string, where the quotes are written with a backslash: redactText reads that text first.
    const inQuotes = ["token=", "x api_key: ", "--password=", "x --password "].flatMap(name => [`${name}"${one}:${url}" end`, `${name}\x27${one}&token="${two}"\x27 end`, `${name}\x60${one}&token="${two}"\x60 end`])
    // A tool password takes the word Bearer of the token behind it.
    const bearers = ["curl -u a:", "docker login -u me -p ", "sshpass -p ", "machine h login u password ", "npm config set token "].flatMap(name => ["\"", "\x27"].map(quote => `${name}${one}:Bearer ${quote}${two}${quote} end`))
    for (const text of [...inQuotes, ...bearers]) {
      const line = JSON.stringify({ c: text })
      for (const out of [redact(text).text, redactText(line).text, redactJsonLine(line).text]) expect([text, out.includes(one), out.includes(two)]).toEqual([text, false, false])
    }
    // Found by the janitor in rc3, rc5 and rc6: the quote that ends a pair can open the next key.
    const pair = (name: string, value: string): string => `"${name}": "${value}"`
    for (const first of [`sshpass -p ${one}`, one, "plain words"]) for (const code of ["", "\x1b[31m", "\x1b[0m", "\x1b[K", "\x1b(B", "\\u001b[31m"]) {
      const text = pair("api_key", first + code).slice(0, -1) + pair("password", two)
      const line = JSON.stringify({ password: text, n: 1 })
      for (const out of [redact(text).text, redact(line).text, redactText(line).text, redactJsonLine(line).text]) expect([text, out.includes(one), out.includes(two)]).toEqual([text, false, false])
    }
    // What stands glued before the word Bearer takes it in the raw text of a JSON line, where a code between the two, or inside the first secret, is written.
    // Not a code inside the first secret with nothing before the word: there it reads as a part of the secret, in v0.4.0 too.
    for (const name of ["token=", "--password ", "password: ", "sshpass -p ", "curl -u a:", "npm config set token ", "Bearer "]) for (const code of ["\x1b[31m", "\x1b[K", "\x1b(B", "\x1b]8;;http://h\x07", "\\u001b[31m"]) for (const [first, glue] of [[one + code, ""], [one + code, ":"], [one.slice(0, 9) + code + one.slice(9), ":"]] as const) {
      const line = JSON.stringify({ c: `${name}${first}${glue}Bearer "${two}" end` })
      for (const out of [redactText(line).text, redactJsonLine(line).text]) expect([line, out.includes(one), out.includes(one.slice(9)), out.includes(two)]).toEqual([line, false, false, false])
    }
    // The quote that ends one value and opens the next key can also open a pair that has the next key as its value.
    for (const code of ["", "\x1b[31m"]) {
      const text = `"note": "${pair(one, "token")}: "${two.slice(0, 9)}${code}${two.slice(9)}" end`.replace(`"${one}": `, `"${one}":`)
      for (const out of [redact(text).text, redactText(JSON.stringify({ c: text })).text, redactJsonLine(JSON.stringify({ c: text })).text]) expect([text, out.includes(two.slice(9))]).toEqual([text, false])
    }
    // An unquoted value takes the name glued to it; the quoted value behind that name is judged by it.
    for (const code of ["", "\x1b[31m", "\x1b[K", "\x1b(B", "\x1b]8;;http://h\x07", "\\u001b[31m"]) for (const name of ["-token", "_authToken"]) for (const quote of ["\"", "\x27"]) {
      const text = `x token=${one}${code}${name}=${quote}${two}${quote} end`
      for (const out of [redact(text).text, redactText(JSON.stringify({ c: text })).text, redactJsonLine(JSON.stringify({ c: text })).text]) expect([text, out.includes(one), out.includes(two)]).toEqual([text, false, false])
    }
    // Not behind a name that is no secret, and not a value that is a reference.
    expect(redact(`x token=${one}-label="plain words" end`).text).toBe("x token=[JANITOR-REDACTED:assignment]\"plain words\" end")
    // The word right behind a written escape, which ends in a letter or a digit.
    for (const escape of ["\\n", "\\t", "\\u0007"]) expect(redact(`a${escape}Bearer \\"${two}\\" b`).text).toBe(`a${escape}Bearer \\"${mark("bearer-token")}\\" b`)
    // A quoted token away from the password keeps its own kind.
    expect(redact(`sshpass -p ${one} ssh h; echo Bearer "${two}"`).hits).toEqual({ assignment: 1, "bearer-token": 1 })
    // Only the lines that hold such a value are read again, each at its own offset: text before, between and behind them, and several of them.
    for (const eol of ["\n", "\r\n"]) {
      const lines = ["first line", `x token=${one}:${url} end`, "", "between", `machine h login ann password ${one}password: ${two} end`, `sshpass -p ${one}:Bearer "${two}" end`, "last"]
      const hiddenLines = ["first line", `x token=${M} end`, "", "between", `machine h login ann password ${M} ${M} end`, `sshpass -p ${M} "${M}" end`, "last"]
      expect(redact(lines.join(eol)).text.split(eol)).toEqual(hiddenLines)
    }
    // Two values that do not share a place keep a marker each.
    expect(redact(`x token=${one} ${url} end`).text).toBe("x token=[JANITOR-REDACTED:assignment] https://h.example/x?token=[JANITOR-REDACTED:assignment] end")
  })

  test("docker options before login, with and without a value, and every curl short flag without a value before u", () => {
    for (const options of ["-D", "--debug", "--tls", "--tlsverify", "-D --tls", "--config /tmp/d", "-c ctx", "--context ctx", "-H tcp://h:2376", "--host tcp://h:2376", "-l debug", "--log-level debug", "--log-level=debug", "--tlscacert /tmp/ca --tlscert /tmp/c --tlskey /tmp/k", "-D --config /tmp/d", "-DH tcp://h:2376"]) hides(v => `docker ${options} login -u me -p ${v} registry.example.com`, word)
    for (const flag of "01234 6aBfgGiIjJklLMnNOpqRsSvVZ#".replace(/\s/g, "")) hides(v => `curl -${flag}u admin:${v} https://example.com`, word)
    hides(v => `curl -nsSfLu admin:${v} https://example.com`)
    // These flags take the rest of the word as their value: a file named u, a header, a request method.
    for (const flag of "AbcdeHmoTXx") stays(`curl -${flag}u admin:${word} https://example.com`)
    stays("docker -D run -p 8080:80 nginx")
    stays("docker --debug compose -p myproject1 up")
  })

  test("a user name hidden first does not take the colon of its marker", () => {
    const token = j("gh", "p_", "aB3dE5gH7j".repeat(4).slice(0, 36))
    const done = redact(`curl -u ${token}:${pw} https://api.example.com`)
    expect(done.text).toBe(`curl -u ${mark("github-token")}:${M} https://api.example.com`)
    stays(`curl -u ${mark("github-token")}: https://api.example.com`)
  })

  test("openssl -k and -K of a cipher command, -pass with pass:", () => {
    hides(v => `openssl enc -aes-256-cbc -k ${v} -in a.txt -out a.enc`)
    hides(v => `openssl aes-256-cbc -d -K ${v} -in a.enc`)
    hides(v => `openssl enc -aes-256-cbc -pass pass:${v} -in a.txt`)
    hides(v => `openssl rsa -in k.pem -passin "pass:${v}" -out k2.pem`)
    stays("openssl enc -aes-256-cbc -pass env:ENC_PASS1 -in a.txt")
    stays("openssl enc -aes-256-cbc -pass file:/etc/pass1.txt -in a.txt")
    stays("openssl req -k something1 -x509")
  })

  test("the glued mysql -p, not the database after a bare -p", () => {
    hides(v => `mysql -u root -p${v} app`)
    hides(v => `mysqldump -h db -uroot -p\x27${v}\x27 app > dump.sql`)
    hides(v => `docker exec db1 mysql -uroot -p${v} app`)
    hides(v => `mysqladmin --password=${v} status`, word)
    stays("mysql -u root -p app_production1")
    stays("mysql -u root -port 3307 app")
    stays("mysql -h db -P3306 app")
  })

  test("a URL, a file or an image that ends in a tool name does not end the command it stands in", () => {
    hides(v => `curl -s https://example.com/docker -u admin:${v}`)
    hides(v => `curl -o /tmp/mysql -u admin:${v} https://example.com`)
    hides(v => `docker login registry.example.com/mysql -u me -p ${v}`)
    hides(v => `mysql -h db mysql -uroot -p${v}`)
    hides(v => `X=/usr/bin/docker curl -u admin:${v} https://example.com`)
    hides(v => `docker exec -it db1 /usr/bin/mysql -uroot -p${v} app`)
    hides(v => `sshpass -f pw.txt ssh host mysql -uroot -p${v}`)
    // The name of one tool as a user, a host, a file or a password of another command.
    for (const before of ["sudo -u mysql", "ssh mysql", "sudo -u docker", "ssh -i /k/openssl", "MYSQL=/usr/bin/mysql", "time /opt/sshpass"]) {
      hides(v => `${before} curl -u admin:${v} https://example.com`)
      hides(v => `${before} docker login -u me -p ${v} registry.example.com`)
      hides(v => `${before} openssl enc -aes-256-cbc -k ${v} -in a.txt`)
      hides(v => `${before} sshpass -p ${v} ssh host`)
    }
    hides(v => `docker login registry.example.com/docker -u me -p ${v}`)
    hides(v => `sshpass -p ${v} ssh host`, "docker")
    stays("sudo -u mysql docker run -p8080:80 nginx")
    stays("docker run -d mysql -p3306:3306")
  })

  test("shell constructs between the tool and its password do not end the reading", () => {
    for (const middle of ["https://h.example/$(id)", "$(cat a | tr -d x; echo b)", "$(a $(b) c)", "<(echo a)", "`id`", "${HOST}", "$((1 + 2))", "2>&1", "&>out.txt", ">out.txt 2>/dev/null", "a\\;b", "a\\ b", "\x22a;b\x22", "\x27a|b\x27", "\\\n ", "{a,b}", "[a-z]*", "a=(1)"]) {
      hides(v => `curl -s ${middle} -u admin:${v} https://h.example`)
    }
    for (const url of ["https://h.example/a?x=1&y=2", "https://h.example/a;b=1", "https://h.example/x_(y)", "https://h.example/$(echo \x22$x\x22 | sed \x27s/(//\x27)", "https://h.example/$(open", "a|b", ":(", "http://[::1]/a"]) {
      hides(v => `curl ${url} -u admin:${v}`)
      hides(v => `curl ${url} -s; sshpass -p ${v} ssh host`)
    }
    for (const join of [";", "&&", "||", "|", "&", " ; ", " && "]) hides(v => `curl -s https://h.example${join}docker login -u me -p ${v}`)
    hides(v => `ssh curl mysql -h db -uroot -p${v}`)
    // A password that starts with a hyphen, and a quote that never closes or closes on another line.
    hides(v => `sshpass -p ${v} ssh host`, j("-", pw))
    hides(v => `docker login -u me -p ${v} registry.example.com`, j("-", pw))
    hides(v => `curl -H "Accept: x -u admin:${v} https://h.example`)
    hides(v => `curl -H "Accept: x -u admin:${v} https://h.example\nsay "hello" again`)
    hides(v => `it\x27s curl \x27x -u admin:${v} and that\x27s all`)
    // A quoted path, and the same quote inside a quoted command.
    for (const tool of ["\x22/usr/bin/curl\x22", "\x27/usr/bin/curl\x27", "\x22C:\\tools\\curl.exe\x22", "\x22curl\x22", "& \x22C:\\Program Files\\curl.exe\x22", "C:\\tools\\curl.exe"]) hides(v => `${tool} -u admin:${v} https://h.example`)
    hides(v => `run "curl -H "Accept: x" -u admin:${v} https://h.example"`)
    hides(v => `echo \x27curl -H \x27Accept: x\x27 -u admin:${v} https://h.example\x27`)
    hides(v => JSON.stringify({ a: `"/usr/bin/curl" -u admin:${v} https://h.example` }))
    stays("run(\x22mysql -uroot -p\x22+password1+\x22 app\x22)")
    stays("exec(\x22sshpass -p \x22.$password1.\x22 ssh host\x22)")
    stays("fires on docker login -p with a literal credential")
    hides(v => `sshpass -p ${v} ssh host`, "with")
  })

  test("a quote in the user name, a quoted option, a piece that starts with a sign and a password between dots", () => {
    hides(v => `curl -u "o\x27brien:${v}" https://h.example`)
    hides(v => `curl "-u" admin:${v} https://h.example`)
    hides(v => `sshpass -p ${v} ssh host`, j(".", pw, "."))
    expect(redact("sshpass -p secret\x27(9)\x27tail ssh host").text).toBe(`sshpass -p ${M} ssh host`)
  })

  test("a password quoted on its own, after the user or in pieces", () => {
    for (const q of ["\x27", "\x22"]) {
      hides(v => `curl -u admin:${q}${v}${q} https://h.example`)
      hides(v => `curl -u ${q}admin${q}:${q}${v}${q} https://h.example`)
      hides(v => `curl --user=admin:${q}${v}${q} https://h.example`)
      hides(v => `openssl rsa -in k.pem -passin pass:${q}${v}${q}`)
      hides(v => `mysql -uroot --password=${q}${v}${q} app`)
      hides(v => `docker login -u me --password=${q}${v}${q} h.example`)
    }
    for (const command of ["curl -u admin:pa\x27ss\x27word9 https://h.example", "sshpass -p pa\x27ss\x27word9 ssh host", "sshpass -p \x27pass\x27word9 ssh host", "curl -u \x22admin:pass\x22word9 https://h.example", "mysql -uroot -ppa\x22ss\x22word9 app"]) {
      const out = redact(command).text
      expect(out).toContain(M)
      expect(/pa|ss\x27|ss\x22|word9/.test(out.replace(M, "").replace("sshpass", ""))).toBe(false)
    }
  })

  test("the string around the command is not part of the password: serialized JSON stays valid", () => {
    for (const command of [`cd a && sshpass -p ${pw} ssh h`, `cd a && sshpass -p ${pw}`, `x; curl -u admin:${pw}`, `x; curl -u \x27admin\x27:\x27${pw}\x27`, `x; curl -u admin`, `x; docker login -u me -p "${pw}"`]) {
      for (const value of [{ c: command, d: "x:y", e: ["z"] }, [command, "k:v"], { a: { c: command }, b: 1 }]) {
        const line = JSON.stringify(value)
        for (const out of [redact(line).text, redactJsonLine(line).text]) {
          expect(out).not.toContain(pw)
          expect(JSON.stringify(JSON.parse(out)).replaceAll(M, pw)).toBe(line)
        }
      }
    }
    stays("run(\x27curl -u admin\x27, {a: \x27b\x27})")
    stays("docker login quay.io with a literal --password argument (not an environment variable)")
    hides(v => `docker login -u me -p "${v}" registry.example.com`, "with")
    hides(v => `x=$(curl -u admin:${v} https://h.example)`)
    hides(v => `curl -d $(sshpass -p ${v} ssh host cat a) https://h.example`)
    hides(v => `(sshpass -p ${v} ssh host)`)
  })

  test("in quotes, in serialized JSON and in every entry point", () => {
    hides(v => `sh -c "sshpass -p \x27${v}\x27 ssh host"`)
    hides(v => `ssh host "mysql -uroot -p${v} app" > out.txt`)
    const command = (v: string) => `sshpass -p "${v}" ssh host`
    hides(v => JSON.stringify({ command: command(v) }))
    expect(redactDeep({ command: command(pw) }).value).toEqual({ command: command(M) })
    expect(redactJsonLine(JSON.stringify({ command: command(pw) })).text).toBe(JSON.stringify({ command: command(M) }))
  })

  test("a reference, a placeholder and code between two quoted pieces stay", () => {
    stays("sshpass -p $SSH_PASS1 ssh host")
    stays("sshpass -p \x22${SSH_PASS1}\x22 ssh host")
    stays("curl -u user:password https://example.com")
    stays("curl -u <user>:<your-password> https://example.com")
    stays("curl -u admin:****** https://example.com")
    stays("run(\x22mysql -uroot -p\x22 + pw1 + \x22 app\x22)")
    stays("run(\x22sudo mysql -uroot -p\x22 + pw1 + \x22 app\x22)")
  })
})

describe("the bounds named in KNOWN-MISSES tool-argument-list", () => {
  test("a glued port after a command that names mysql is hidden, unless ssh or a tool like it stands between them", () => {
    hides(v => `ssh mysql other -p${v} host`, "2222")
    stays("ssh mysql ssh -p2222 host")
    stays("docker exec mysql ssh -p2222 host")
    stays("the mysql host: ssh -p2222 host")
    stays("ssh gateway ssh -p2222 host")
    // Only a port: a password of the same form after ssh stays hidden, and so does one after a second mysql or after `-h ssh`.
    hides(v => `ssh mysql ssh host mysql -p${v}`, "2222")
    hides(v => `mysql -h ssh -p${v}`, "2222")
    hides(v => `ssh mysql ssh -p${v} host`)
  })

  test("an option after the password option, and an option of find, are no password", () => {
    stays("docker login -u me -p --password-stdin reg.example")
    stays("sshpass -p --verbose ssh host")
    for (const option of ["-print", "-print0", "-perm 600", "-path x"]) stays(`find /var/lib/mysql ${option}`)
    hides(v => `sshpass -p ${v} ssh host`, `--${pw}`)
  })

  test("a line end closes the command, real or written in a string, and a password never goes on over lines", () => {
    for (const text of ["mysql started\nssh -p2222 host", "curl x\nps -u root:adm\nfoo", "curl https://h.example/\nps -u root:adm"]) {
      const line = JSON.stringify({ t: text })
      expect(redactJsonLine(line)).toEqual({ text: line, hits: {} })
      stays(line)
    }
    expect(redact(`docker login -p \x27${pw}\nline two stays\nit\x27s fine`).text).toBe(`docker login -p \x27${M}\nline two stays\nit\x27s fine`)
    // In a Windows path the same two characters are no line end.
    for (const file of ["C:\\new\\a.txt", ".\\new\\a.txt", "..\\new", "%TEMP%\\new", "$env:TEMP\\new", "\\\\host\\new\\a", "out\\new\\a.txt", "out\\notes.txt", "\\new\\a.txt"]) hides(v => `run("curl -o ${file} -u admin:${v}")`)
    // Every way to write the option, with every form of a path. The folder is only `new`, or two folders that start with n, so nothing after it helps.
    for (const option of ["-o ", "-o", "-o=", "--output ", "--output=", "-F file=@", "-sSo", "-so"]) {
      for (const path of ["C:", ".", "..", "..\\..", "~", "%TEMP%", "$env:TEMP", "$HOME", "\\\\host", "C:\\dir"]) for (const folder of ["new", "nab\\nab"]) hides(v => `run("curl ${option}${path}\\${folder} -u admin:${v}")`)
      for (const quote of ["\x27", "\\\x22"]) hides(v => `run("curl ${option}${quote}C:\\my dir\\new${quote} -u admin:${v}")`)
      hides(v => `run("curl ${option}\x27C:\\my dir\\new\\\x27 -u admin:${v}")`)
    }
  })

  test("inside a string, a password after a folder that starts with n stays visible only when the word before it is plain", () => {
    // Every printable sign between two letters: the visible ones are the plain signs named in KNOWN-MISSES, and no other.
    let visible = ""
    for (let code = 33; code < 127; code++) {
      const sign = String.fromCharCode(code)
      if (!/[A-Za-z0-9]/.test(sign) && redact(`run("curl -o ab${sign}cd\\new -u admin:${pw}")`).text.includes(pw)) visible += sign
    }
    expect(visible).toBe("!\x22\x27(),-.:;?_\x60")
    stays(`run("curl -o out\\new -u admin:${pw}")`)
    stays(`run("curl -o C:\\Program Files\\new -u admin:${pw}")`)
    for (const path of ["build/out", "./out", "/tmp/out", "C://dir", "file:///C:", "!TEMP!", "{0}"]) hides(v => `run("curl -o ${path}\\new -u admin:${v}")`)
    // The path in quotes of its own, and the folder behind them.
    for (const quote of ["\x27", "\\\x22"]) for (const path of ["C:\\my dir", "%TEMP%", "my files/out", "."]) hides(v => `run("curl -o ${quote}${path}${quote}\\new -u admin:${v}")`)
  })

  test("a written line end after a quoted header, quoted plain text or JSON data ends the command, also when a slash stands in it", () => {
    for (const header of ["Accept: x", "Accept: application/json"]) stays(JSON.stringify({ command: `curl -H "${header}"\nmytool -u admin:adm1` }))
    stays(JSON.stringify({ command: "curl --data \x22two words\x22\nmytool -u admin:adm1" }))
    stays(JSON.stringify({ command: "curl done >/dev/null\nmytool -u admin:adm1" }))
    stays(JSON.stringify({ command: `curl --json \x27${JSON.stringify({ "a/b": 1 })}\x27\nmytool -u admin:adm1` }))
  })

  test("a written line end after a word with a sign that a path can hold does not end the command, so a value on the next line is hidden too", () => {
    const commands = ["curl --data \x22a=1&b=2\x22", "curl --form \x22file=@x\x22", "curl \x22$URL\x22", "curl --data \x22{}\x22", "curl me@h.example", "curl /etc/hosts"]
    for (const command of commands) expect(redact(JSON.stringify({ command: `${command}\nmytool -u admin:adm1` })).hits).toEqual({ assignment: 1 })
    expect(redact(JSON.stringify({ command: "curl done\nrun.sh -u admin:adm1" })).hits).toEqual({ assignment: 1 })
  })

  test("a line continued with a caret or a backtick is one command, and a backtick behind a word is not", () => {
    for (const sign of ["^", "\x60"]) for (const end of ["\n", "\r\n"]) {
      hides(v => `sshpass ${sign}${end}  -p ${v} ssh host`)
      hides(v => `curl https://h.example ${sign}${end}  -u admin:${v}`)
    }
    stays("Use \x60curl https://h.example\x60\nmytool -u admin:adm1")
  })

  test("in a JSON line the closing quote and brace do not hide an option of find or a port mapping", () => {
    for (const command of ["find /var/lib/mysql -print", "find /var/lib/mysql -path", "docker exec mysql ssh -p2222", "docker run mysql -p8080:80", "sshpass -p --verbose"]) {
      const line = JSON.stringify({ command })
      expect(redactJsonLine(line)).toEqual({ text: line, hits: {} })
      stays(line)
    }
  })

  test("a password between exclamation marks is hidden, although a variable of cmd.exe is written that way", () => {
    for (const value of ["!Summer24!", "!letmein!", "!Mq9VDq9L!", "!SSH_PASS1!"]) {
      hides(v => `sshpass -p ${v} ssh host`, value)
      hides(v => `curl --user "admin:${v}" https://h.example`, value)
    }
  })

  test("a Windows line end, a tab or a colour code before the line end changes nothing", () => {
    for (const end of ["\r\n", "\t\n", "\x1b[0m\n", "\x1b[0m\r\n"]) for (const word of ["done", "2>&1", "https://h.example/a"]) {
      stays(JSON.stringify({ command: `curl -s ${word}${end}mytool -u admin:adm1` }))
      hides(v => JSON.stringify({ command: `curl -s ${word}${end}curl -u admin:${v}` }))
    }
    for (const path of ["C:\\r", ".\\t", "build/out\\r"]) hides(v => `run("curl -o ${path}\\new -u admin:${v}")`)
  })

  test("a written line end after a URL, a redirection or a plain word ends the command", () => {
    const user = "admin"
    for (const word of ["https://h.example/a?b=1", "2>&1", "done", "it\x27s", "wait..."]) stays(`run("curl -s ${word}\\nmytool -u ${user}:adm1")`)
  })

  test("a quote that opens the password and never closes hides the rest of the line, up to the end of the string around it", () => {
    expect(redact(`sshpass -p "one ${pw} two\nnext`).text).toBe(`sshpass -p "${M}\nnext`)
    const line = JSON.stringify({ a: `sshpass -p \x27one ${pw}`, b: "x:y" })
    expect(redactJsonLine(line).text).toBe(JSON.stringify({ a: `sshpass -p \x27${M}`, b: "x:y" }))
  })

  test("a password after a group of more than 512 characters that holds a separator stays visible", () => {
    const group = (n: number) => `curl $(cat ${"a".repeat(n)} | tr x y) -u admin:${pw}`
    expect(redact(group(400)).text).not.toContain(pw)
    expect(redact(group(600)).text).toContain(pw)
  })
})

describe("a password in a netrc entry, a config set or a URL query is hidden", () => {
  test("netrc, on one line, on several and written to a file", () => {
    hides(v => `machine api.example.com login me password ${v}`)
    hides(v => `machine api.example.com\n  login me\n  password ${v}\n`, word)
    hides(v => `default login anonymous password ${v}`)
    hides(v => `echo "machine api.example.com login me password ${v}" >> ~/.netrc`)
    hides(v => JSON.stringify({ text: `machine a.example.com\nlogin me\npassword ${v}\nmachine b.example.com` }))
    hides(v => `machine api.example.com login me password "${v}"`)
    hides(v => `machine api.example.com login me password "${v}`)
    stays("the machine learning password reset page")
    stays("the default password is written on the box")
  })

  test("config set of a secret name", () => {
    hides(v => `aws configure set aws_secret_access_key ${v}`)
    hides(v => `aws configure set --profile dev aws_secret_access_key "${v}"`)
    hides(v => `npm config set //registry.example.com/:_authToken ${v}`)
    hides(v => `yarn config set npmAuthToken=${v}`)
    stays("aws configure set region eu-west-1")
    stays("aws configure set aws_access_key_id my-profile-id1")
    stays("git config set user.name bob1234567")
    hides(v => `npm config set password "${v}`)
  })

  test("a URL query parameter with a secret name, up to the next parameter", () => {
    hides(v => `curl "https://api.example.com/v1/items?api_key=${v}"`)
    hides(v => `https://api.example.com/cb?access_token=${v}&state=1`)
    hides(v => `https://collect.example.net/log?user=admin&db_password=${v}#top`)
    hides(v => `[link](https://api.example.com/cb?token=${v}), then text`)
    stays("https://api.example.com/items?page_token=abc123def456&cursor=xyz98765")
    stays("https://api.example.com/items?token=${TOKEN1}&max_tokens=4096")
    stays("https://api.example.com/items?token_type=bearer123")
    hides(v => `https://h.example/a?token="${v}"&b=1`)
    stays("const url = \x22/a?token=\x22+tok12345+\x22&b=\x22+b")
  })
})

describe("the tool-context pass is linear", () => {
  const shapes: Array<[string, string]> = [
    ["mysql words", "mysql -px "],
    ["open quotes", "curl \x27a -u \x22b "],
    ["escaped quotes", "curl \\\x22a \\\\\x22b \x27c\n"],
    ["query pairs", "?token=a&b="],
    ["netrc words", "machine a login b password c "],
    ["config set", "config set -x "],
    ["backslashes", "curl \\\\\\\\"],
    ["open groups", "curl a$(b "],
    ["nested groups", "$(curl $(a) "],
    ["pieces of one password", "\x27b\x27\x22c\x22"],
    ["escaped blanks", "a\\ b"],
    ["written line ends in a path", "C:\\nb"],
    ["quotes that open a password", "\x22a -p \x27b "],
    // One run that no quote ends, and written quotes behind a hidden password.
    ["one run of backslashes", "\\"],
    ["written quotes, single", "xw7Kp a=\\\x27"],
    ["written quotes, backtick of an option", "xw7Kp --a \\\x60"],
  ]
  for (const [name, unit] of shapes) {
    test(`${name} repeated`, { timeoutMs: 60000 }, () => {
      const make = (n: number): string => ("sshpass -p " + unit.repeat(Math.ceil(n / unit.length))).slice(0, n)
      // The passes for the text around a password run only when one is hidden.
      if (name.startsWith("written quotes")) expect(redact(make(200)).hits.assignment).toBeGreaterThan(0)
      expect(measureLinear(text => redact(text).text.length, make, 4 * 1024, 32 * 1024).verdict).toBe("linear")
    })
  }
  // One run of backslashes, in the places where a quote with its backslashes is searched for.
  for (const [head, tail] of [["sshpass -p \x22", ""], ["curl -u ", "a:Qz7Lm2Kd"], ["curl -b \x22session=", ""]] as const) {
    test(`a run of backslashes behind ${head}`, { timeoutMs: 60000 }, () => {
      const make = (n: number): string => head + "\\".repeat(n) + tail
      expect(measureLinear(text => redact(text).text.length, make, 4 * 1024, 32 * 1024).verdict).toBe("linear")
    })
  }
})

describe("the signature of a presigned URL (secrets-shield-core#35)", () => {
  const hex = "0a1b2c3d".repeat(8)
  const base64 = j("Zq7Lm4Rt9Wx2", "kVb8Hd5Tz6Wv", "1Kc9Bn4%2BJq8%3D")
  test("it is hidden in each form, and the rest of the URL stays", () => {
    const forms: Array<(v: string) => string> = [
      v => `https://b.s3.example/o?X-Amz-Expires=60&X-Amz-Signature=${v}`,
      v => `https://b.s3.example/o?X-Amz-Signature=${v}&X-Amz-Expires=60 next`,
      v => `https://g.example/o?X-Goog-Signature=${v}#top`,
      v => `<a href="https://a.example/c?sv=2024&amp;sig=${v}&amp;se=1">`,
      v => `{"u":"https://a.example/c?sv=2024\\u0026sig=${v}\\u0026se=1"}`,
      v => `curl "https://c.example/f?Expires=1&Signature=${v}"`,
      v => `https://login.example/r?next=https%3A%2F%2Fa.example%2Fc%3Fsv%3D2024%26sig%3D${v}%26se%3D1&x=1`,
    ]
    for (const form of forms) for (const v of [hex, base64]) expect([form(""), redact(form(v))]).toEqual([form(""), { text: form(mark("assignment")), hits: { assignment: 1 } }])
    for (const form of forms) {
      expect([form(""), redactText(form(hex)).text]).toEqual([form(""), form(mark("assignment"))])
      expect([form(""), redactDeep({ output: [form(hex)] }).value]).toEqual([form(""), { output: [form(mark("assignment"))] }])
    }
    const line = JSON.stringify({ url: forms[0]!(hex) })
    expect(redactJsonLine(line).text).toBe(JSON.stringify({ url: forms[0]!(mark("assignment")) }))
  })
  test("a short value, one with no digit, a checksum and a signature outside a query stay", () => {
    for (const text of ["https://h/?sig=abc123", "https://h/?signature=none_given_by_the_caller", `https://h/?sha256=${hex}`, `signature: ${hex}`, `design=${hex}`, `https://h/?design=${hex}`, "https://h/?sig=${SIGNATURE_1_OF_THE_URL}"]) expect(redact(text)).toEqual({ text, hits: {} })
  })
})
