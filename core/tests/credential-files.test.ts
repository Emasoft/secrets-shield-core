// Values that the format of a file marks as credentials (secrets-shield-core#110, core/credential-files.ts). Every value is put together at run time.
import { describe, expect, test } from "../../test-support/testing.ts"
import { credentialSpans } from "../credential-files"
import { mark, redact, redactBlocks, redactDeep, redactJsonLine, redactText } from "../patterns"
import { measureLinear } from "./load/timing"

const V = ["Kq7", "vTz", "2mX", "w9R", "bPf"].join("")
const WEAK = ["amber", "17kite"].join("")
const PW = ["pass", "word"].join("")
const LOGIN = btoa(`bob:${V}`)
const PLAIN = btoa(V)
const M = mark("assignment")
const K = mark("private-key")

const hides = (text: string, value: string, put = M, kind = "assignment") => {
  const hidden = text.replace(value, put)
  expect(redact(text)).toEqual({ text: hidden, hits: { [kind]: 1 } })
  expect(redactText(text).text).toBe(hidden)
  expect((JSON.parse(redactJsonLine(JSON.stringify({ c: text })).text) as { c: string }).c).toBe(hidden)
}
const pg = (port: string, value = V) => `db.example.com:${port}:appdb:appuser:${value}`

describe("a line of .pgpass", () => {
  test("with the usual port", () => hides(pg("5432"), V))
  test("with a star in place of the fields", () => hides(`*:*:*:appuser:${V}`, V))
  test("with the mapped port 15432", () => hides(pg("15432"), V))
  test("with another port, only a strong password", () => {
    hides(pg("3306"), V)
    expect(redact(pg("3306", WEAK))).toEqual({ text: pg("3306", WEAK), hits: {} })
    hides(pg("5432", WEAK), WEAK)
  })
  test("in quotes", () => hides(`echo "${pg("5432")}" >> ~/.pgpass`, V))
  test("indented, behind echo, and as grep -n and cat -n print it", () => {
    for (const text of [`    ${pg("5432")}`, `echo ${pg("5432")} >> ~/.pgpass`, `/home/u/.pgpass:3:${pg("5432")}`, `     3\t${pg("5432")}`, `db_primary:5432:app:joe:${V}  `]) hides(text, V)
  })
  test("with a colon behind a backslash and with quotes in the password", () => {
    for (const value of [`${V}\\:${WEAK}`, `${V}"${WEAK}`, `${V}'${WEAK}`]) hides(pg("5432", value), value)
  })
  test("a copy of the password elsewhere is hidden too", () => expect(redact(`${pg("5432")}\nlogin with ${V} failed`).text).toBe(`${pg("5432", M)}\nlogin with ${M} failed`))
  test("the code of a colour behind it stays", () => expect(redact(`${pg("5432")}\x1b[0m`).text).not.toContain(V))
})

describe('the "auth" of a Docker config.json', () => {
  const docker = (auth: string) => ({ auths: { "registry.example.com": { auth } } })
  test("on one line", () => hides(JSON.stringify(docker(LOGIN)), LOGIN))
  test("printed over lines", () => {
    const text = JSON.stringify(docker(LOGIN), null, 2)
    const hidden = JSON.stringify(docker(M), null, 2)
    expect(redact(text)).toEqual({ text: hidden, hits: { assignment: 1 } })
    expect(redactText(text).text).toBe(hidden)
    expect(redactJsonLine(text).text).toBe(hidden)
  })
  test("with a line end, a letter outside ASCII, a user with a blank, and as a pull secret of Kubernetes", () => {
    for (const login of [btoa(`bob:${V}\n`), btoa(String.fromCharCode(...new TextEncoder().encode(`bob:\u00fc${V}`))), btoa(`bob m:${V}`)]) hides(JSON.stringify(docker(login)), login)
    const config = btoa(JSON.stringify(docker(LOGIN)))
    hides(`  .dockerconfigjson: ${config}`, config)
  })
  test("a login glued to a command elsewhere does not change how that command is read", () => {
    // Its copies are not hunted for: a mark in front of `mysql` made it the start of a command, which took the next one with it, and the password of curl showed.
    const other = ["Zr2", "mXc", "6Lp", "9wB"].join("")
    const short = ["hunt", "42Kd"].join("")
    const login = btoa(`bob:${short}`)
    const out = redactText(JSON.stringify({ a: `https://u:${other}@h/ _auth=${login}mysql -p${other}curl -u a:${short}`, auth: login })).text
    expect(out).not.toContain(short)
    expect(out).not.toContain(other)
  })
  test("in redactDeep", () => expect(redactDeep(docker(LOGIN))).toEqual({ value: docker(M), hits: { assignment: 1 } }))
  test("identitytoken and registrytoken", () => {
    for (const name of [["identity", "token"].join(""), ["registry", "token"].join("")]) {
      hides(JSON.stringify({ [name]: V }), V)
      expect(redactDeep({ [name]: V }).value).toEqual({ [name]: M })
    }
  })
  test("a token glued to a command elsewhere does not change how that command is read", () => {
    const other = ["Zr2", "mXc", "6Lp", "9wB"].join("")
    const short = ["hunt", "42Kd"].join("")
    const glued = btoa(`bob:${short}`)
    for (const name of [["identity", "token"].join(""), ["registry", "token"].join("")]) {
      const out = redactText(JSON.stringify({ a: `https://u:${other}@h/ _auth=${glued}mysql -p${other}curl -u a:${short}`, [name]: glued })).text
      expect(out).not.toContain(short)
      expect(out).not.toContain(other)
    }
  })
  test("a login with a command glued behind it does not take the command along", () => {
    const value = ["G5xDE", "c9m7Q"].join("")
    for (const glued of [btoa(`u:${value}`), btoa(`u:${value}`).replace(/=+$/, "")]) {
      expect(redactText(JSON.stringify({ a: `NPM_CONFIG__AUTH=${glued}curl -u a:${value}`, [PW]: glued })).text).not.toContain(value)
    }
  })
  test("a colour inside a name, in front of it or between the fields", () => {
    for (const [text, value] of [[`"\x1b[36mauth\x1b[0m": "${LOGIN}"`, LOGIN], [`"au\x1b[31mth": "${LOGIN}"`, LOGIN], [`set \x1b[31m_auth\x1b[0m=${LOGIN}`, LOGIN], [`db.example.com\x1b[36m:\x1b[0m5432:app:joe:${V}`, V]] as const) {
      expect(redact(text).text).not.toContain(value)
    }
  })
  test("an ordinary word under these names stays", () => {
    for (const text of ['{"identitytoken":"required"}', '{"registrytoken": ""}', '{"identitytoken": null}']) expect(redact(text)).toEqual({ text, hits: {} })
  })
})

describe("the login of an .npmrc", () => {
  test("_auth without a registry", () => hides(`_auth=${LOGIN}`, LOGIN))
  test("_auth with a registry", () => hides(`//registry.npmjs.org/:_auth=${LOGIN}`, LOGIN))
  // Without quotes: the same in quotes was hidden before this pass.
  test("_password with a registry", () => hides(`//registry.example.com/:_${PW}=${PLAIN}`, PLAIN))
  test("npm config set _password", () => hides(`npm config set //registry.example.com/:_${PW} ${PLAIN}`, PLAIN))
  test("NPM_CONFIG__AUTH, --_auth and npmAuthIdent", () => {
    for (const text of [`NPM_CONFIG__AUTH=${LOGIN}`, `export npm_config__auth=${LOGIN}`, `npm publish --_auth=${LOGIN}`, `npmAuthIdent: "${LOGIN}"`]) hides(text, LOGIN)
    hides(`npmAuthIdent: bob:${V}`, `bob:${V}`)
  })
  test("as the text of a file in a JSON string", () => {
    for (const end of ["\n", "\r\n", "\t", "\u2028"]) {
      const line = JSON.stringify({ text: `registry=https://r.example.com/${end}_auth=${LOGIN}${end}x=1` }).replace("\u2028", "\\u2028")
      for (const text of [line, JSON.stringify({ line })]) {
        expect(redactText(text).text).not.toContain(LOGIN)
        expect(redactJsonLine(text).text).not.toContain(LOGIN)
        expect(JSON.stringify(redactBlocks([{ type: "text", text }]).content)).not.toContain(LOGIN)
      }
    }
  })
  test("npm config set _auth", () => {
    hides(`npm config set _auth ${LOGIN}`, LOGIN)
    hides(`npm config set //registry.example.com/:_auth "${LOGIN}"`, LOGIN)
  })
})

const head = (kind: string) => ["-----BEGIN ", kind, "-----"].join("")
const pem = (kind: string) => btoa(`${head(kind)}\n${["MIIEvQIBADANBgkq", "hkiG9w0BAQEFAASC"].join("").repeat(4)}\n${head(kind).replace("BEGIN", "END")}\n`)
const wrap = (value: string, width: number, indent: string) => value.match(new RegExp(`.{1,${width}}`, "g"))!.join(`\n${indent}`)

describe("a private key in base64", () => {
  for (const kind of ["PRIVATE KEY", "RSA PRIVATE KEY", "EC PRIVATE KEY", "DSA PRIVATE KEY", "OPENSSH PRIVATE KEY", "ENCRYPTED PRIVATE KEY", "PGP PRIVATE KEY BLOCK"]) {
    test(`${kind} on one line`, () => hides(`client-key-data: ${pem(kind)}`, pem(kind), K, "private-key"))
    test(`${kind} wrapped over lines`, () => {
      for (const width of [40, 48, 64, 76]) {
        const lines = wrap(pem(kind), width, "    ")
        hides(`data:\n  tls.key: |\n    ${lines}\nkind: Secret\n`, lines, K, "private-key")
      }
    })
  }
})

describe("a YAML block scalar under a secret name", () => {
  test("with |", () => hides(`${PW}: |\n  ${V}\n`, V))
  test("with >-", () => hides(`${PW}: >-\n  ${V}\n`, V))
  test("with an empty line before it, inside another block, with a comment, a tag and a domain in the name", () => {
    for (const text of [`${PW}: |\n\n  ${V}\n`, `data: |\n  ${PW}: |\n    ${V}\n`, `${PW}: |- # prod\n    ${V}\n  # note\nb: 1\n`, `${PW}: !!str |\n  ${V}\n`, `app.example.com/${PW}: |\n  ${V}`]) hides(text, V)
  })
  test("with |-", () => hides(`stringData:\n  db_${PW}: |-\n    ${V}\nkind: Secret\n`, V))
})

describe("ordinary text", () => {
  test("stays", () => {
    for (const text of [
      `{"auth": "required"}`,
      'npmAuthIdent: "${NPM_USER}:${NPM_PASS}"',
      `client-certificate-data: ${pem("CERTIFICATE")}`,
      "file.ts:12:a:b:c",
      "file.ts:12:col:name:value42x",
      `self._${PW} = value`,
      `${PW}: |\n  ${V}\n  ${WEAK}\n`,
      `notes: |\n  ${V}\n`,
      `${PW}s: |\n  id=npmrc,src=.npmrc\n`,
      `${PW}: |\n  /run/app/db_file\n`,
      `${PW}: |\n  Required.\n`,
      "config.py:6432:class:Meta:abstract=True",
      "db:5432:LOG:statement:checkpoint_completed",
      "user:1001:profile:cache:V2hashAbCdEf",
      `{"auth": "${btoa("http://registry.example.com")}"}`,
      `grep -q '^${pem("PRIVATE KEY").slice(0, 40)}' f`,
    ]) {
      expect(redact(text)).toEqual({ text, hits: {} })
      expect(redactText(text).text).toBe(text)
    }
  })
})

test("a JSON line with a .pgpass line before an escaped quote still parses", () => {
  const line = JSON.stringify({ c: `echo "${pg("5432")}" >> ~/.pgpass` })
  const hidden = JSON.stringify({ c: `echo "${pg("5432", M)}" >> ~/.pgpass` })
  expect(redactJsonLine(line).text).toBe(hidden)
  expect(redactText(line).text).toBe(hidden)
  // redact reads the line as text, where the quote behind the password is an escaped one: the line stays whole.
  expect(() => JSON.parse(redact(line).text)).not.toThrow()
})

test("the time grows with the length", { timeoutMs: 120_000 }, () => {
  const all = () => true
  const line = `${pem("PRIVATE KEY").slice(0, 64)}\n`
  for (const make of [(n: number) => `auth${"\\\\".repeat(n)}`, (n: number) => `"auth":"${"\\\\".repeat(n)}`, (n: number) => `"auth":"ab${"\\\\".repeat(n)}`, (n: number) => line.repeat(Math.ceil(n / line.length)), (n: number) => `${PW}: |\n`.repeat(Math.ceil(n / 12))]) {
    expect(measureLinear((text: string) => credentialSpans(text, all, all).length, make, 32_768, 262_144).verdict).toBe("linear")
  }
})
