import { describe, expect, test } from "../../test-support/testing.ts"

import { shieldMarker } from "../marker"
import { mark, redact } from "../patterns"
import { redactAll, type Pass } from "../pipeline"
import { looksUnlabeledSecret, redactUnlabeled, UNLABELED_KIND } from "../unlabeled"
import { measureLinear } from "./load/timing"

// WHY this file exists: the opt-in rule set for long tokens with no name (TRDD-J6ONINF8, core issue 7 request 4). It must hide the shapes of the issue when asked, and change nothing when not asked.
// Every token is repeated from a short piece at run time, so no line of this file reads as a secret.
const hex = "7c1e9a4f".repeat(4)
const base = "Qz7Lm2Kd".repeat(6).slice(0, 43)
const low = "k3v9x2".repeat(6)
const M = mark(UNLABELED_KIND)
const shapes: Array<[string, string]> = [["32 hex", hex], ["64 hex", hex.repeat(2)], ["44 base64", base + "="], ["36 lowercase letters and digits", low]]
const ON = { secrets: { unlabeled: true } }

describe("unlabeled long tokens, opt-in", () => {
  for (const [name, token] of shapes) {
    test(`${name}: hidden when asked, untouched by default`, () => {
      const text = `deploy-tool ${token} now`
      expect(redact(text)).toEqual({ text, hits: {} })
      expect(redactAll(text, [])).toEqual({ text, hits: {} })
      expect(redactAll(text, [], undefined, {})).toEqual({ text, hits: {} })
      const done = redactAll(text, [], undefined, ON)
      expect(done.text).not.toContain(token.replace("=", ""))
      expect(done.hits).toEqual({ [UNLABELED_KIND]: 1 })
      expect(redactAll(done.text, [], undefined, ON)).toEqual({ text: done.text, hits: {} })
    })
  }

  test("the value of a neutral name is hidden and the text around it stays", () => {
    expect(redactUnlabeled(`X=${base} ./run.sh`).text).toBe(`X=${M} ./run.sh`)
    expect(redactUnlabeled(`{"a":"${base}","b":1}`).text).toBe(`{"a":"${M}","b":1}`)
  })

  test("ordinary long words, paths and a 31-digit hex run stay", () => {
    for (const word of ["internationalizationconfiguration", "src/components/UserProfileCard2/index", "/usr/local/lib/python3/SitePackages9", "ThisIsALongCamelCaseIdentifierName", hex.slice(0, 31)]) {
      expect(looksUnlabeledSecret(word)).toBe(false)
      expect(redactUnlabeled(word)).toEqual({ text: word, hits: {} })
    }
  })

  test("markers are kept whole, and a named rule keeps its kind", () => {
    const vault = shieldMarker("aB3dE5".repeat(5), ["0b1e2c3d-4e5f-", "4a6b-8c7d-9e0f1a2b3c4d"].join(""))
    expect(redactUnlabeled(`${vault} ${mark("jwt")} ${hex}`).text).toBe(`${vault} ${mark("jwt")} ${M}`)
    expect(redactAll(`API_TOKEN=${hex}`, [], undefined, ON).hits).toEqual({ assignment: 1 })
  })

  test("the option belongs to the secrets pass", () => {
    expect(redactAll(`x ${hex}`, [], new Set<Pass>(["home"]), ON).text).toBe(`x ${hex}`)
  })

  test("the pass is linear", { timeoutMs: 60000 }, () => {
    const make = (n: number): string => "aB3/".repeat(Math.ceil(n / 4)).slice(0, n)
    // WHY 128 KB to 1 MB: at 32 KB the pass takes a fraction of a millisecond, too fast to time.
    expect(measureLinear(text => redactUnlabeled(text).text.length, make, 128 * 1024, 1024 * 1024).verdict).toBe("linear")
  })
})

describe("unlabeled in the bridge", () => {
  const ask = async (request: Record<string, unknown>): Promise<{ code: number; out: { t?: string; error?: string } }> => {
    const child = Bun.spawn(["bun", import.meta.dir + "/../redact_bridge.ts"], { stdin: new Blob([JSON.stringify(request)]), stdout: "pipe", stderr: "pipe", env: { PATH: process.env.PATH } })
    const out = await new Response(child.stdout).text()
    return { code: await child.exited, out: JSON.parse(out) }
  }

  test("off unless asked, on for no op, both, all and jsonl, whose line stays JSON", { timeoutMs: 60000 }, async () => {
    const line = JSON.stringify({ a: `x ${hex}\n` })
    expect((await ask({ t: hex })).out.t).toBe(hex)
    expect((await ask({ t: hex, unlabeled: false })).out.t).toBe(hex)
    expect((await ask({ t: hex, unlabeled: true })).out.t).toBe(M)
    expect((await ask({ op: "both", t: hex, homes: [], unlabeled: true })).out.t).toBe(M)
    expect((await ask({ op: "all", t: hex, homes: [], passes: ["home"], unlabeled: true })).out.t).toBe(M)
    expect((await ask({ op: "jsonl", t: line, homes: [] })).out.t).toBe(line)
    expect((await ask({ op: "jsonl", t: line, homes: [], unlabeled: true })).out.t).toBe(JSON.stringify({ a: `x ${M}\n` }))
  })

  test("a wrong value and an op that cannot do it are refused", async () => {
    expect(await ask({ t: hex, unlabeled: "yes" })).toEqual({ code: 2, out: { error: "unlabeled is not a boolean" } })
    expect(await ask({ op: "ansi", t: hex, unlabeled: true })).toEqual({ code: 2, out: { error: "unlabeled is not supported by this op" } })
    expect(await ask({ op: "home", t: hex, homes: [], unlabeled: true })).toEqual({ code: 2, out: { error: "unlabeled is not supported by this op" } })
  })
})
