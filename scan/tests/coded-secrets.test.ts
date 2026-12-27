// A secret that a terminal code cuts, or that a code and a word follow (Emasoft/secrets-shield-core#21): the core hides both sides of the code behind one marker, and the scanner has to find the place of each.
// WHY pinned: a file with one text that could not be lined up was left as it was, with every other secret in it. In 0.5.0-rc8 to rc10 a provider token with a colour code and a word behind it did that, in v0.4.0 only a cut secret.
import { expect, test } from "bun:test"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import type { Pass } from "../../core/pipeline.ts"
import { planJsonl } from "../jsonl.ts"
import { alignStretches, finalText, planRedaction, restoreCheck, sweepPlan, vaultEntries, type Plan } from "../redact.ts"

const j = (...parts: string[]): string => parts.join("")
const ESC = "\x1b"
const token = j("sk-", "ant-", "api03-", "Zr8kQ2".repeat(6), "AA")
const value = j("zkP4", "mW7q", "Lt2x", "Qn8s")
const NAME = j("API", "_KEY")
const SECRETS: ReadonlySet<Pass> = new Set<Pass>(["secrets"])

/** The new text of a plan; it fails when the vault values would not put `text` back. */
function written(text: string, plan: Plan | null): string {
  if (plan === null) throw new Error("the text has no plan")
  const swept = sweepPlan(plan)
  const { entries, slot } = vaultEntries(swept)
  const ids = entries.map((_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`)
  const uuids = slot.map(i => ids[i]!)
  const final = finalText(swept, uuids)
  expect(restoreCheck(swept, final, uuids, id => entries[ids.indexOf(id)]?.value ?? null, text)).toBe(true)
  return final
}

const forms = (code: string): string[] => [
  `a ${token}${code}-session=${value} b`,
  `a ${token}${code}word b`,
  `a ${token.slice(0, 20)}${code}${token.slice(20)} b`,
  `a ${token.slice(0, 20)}${code}${token.slice(20, 30)}${code}${token.slice(30)}${code} b`,
  `${NAME}=${value.slice(0, 6)}${code}${value.slice(6)} b`,
  `${NAME}=${value}${code}word\n${NAME}=${value}${code}word\nend`,
]

test("a file with a secret on both sides of a terminal code has a plan, hides it, and can be restored", () => {
  for (const code of [`${ESC}[0m`, `${ESC}[01;31m${ESC}[K`, `${ESC}(B`, "\\x1b[31m", "\\e[m"]) for (const form of forms(code)) {
    const text = `first ${NAME}=${j("Hn5bV3", "kT8yF6")}\n${form}\nlast`
    const plain = written(text, planRedaction(text, [], SECRETS).plan)
    const line = `${JSON.stringify({ a: text, b: "ok" })}\n`
    const jsonl = written(line, planJsonl(line, [], SECRETS, "nonce1").plan)
    expect(() => JSON.parse(jsonl)).not.toThrow()
    for (const out of [plain, jsonl]) {
      // The core leaves what stands behind `session=`, a name that is not always a secret.
      const pieces = [token.slice(6, 20), token.slice(30), j("Hn5bV3", "kT8yF6"), ...(form.includes("-session=") ? [] : [value.slice(0, 6), value.slice(6)])]
      for (const piece of pieces) expect([code, form.length, out.includes(piece)]).toEqual([code, form.length, false])
      expect(out.includes("last")).toBe(true)
    }
  }
}, 60000)

test("a code with nothing hidden behind it stays in the text", () => {
  const text = `x ${ESC}[01;31m${ESC}[K${token}${ESC}[m${ESC}[K end\n${token}${ESC}[0mword end`
  const out = written(text, planRedaction(text, [], SECRETS).plan)
  expect(out.startsWith(`x ${ESC}[01;31m${ESC}[K[`)).toBe(true)
  expect(out.includes(`]${ESC}[m${ESC}[K end\n[`)).toBe(true)
  // The first walk still decides when it can.
  expect(alignStretches("a b c", "a [JANITOR-REDACTED:assignment] c")).toEqual([{ lit: "a " }, { value: "b", kind: "assignment" }, { lit: " c" }])
  expect(alignStretches("a b c", "x [JANITOR-REDACTED:assignment] c")).toBe(null)
})

test("the scanner writes a file with such a secret", async () => {
  const base = mkdtempSync(join(tmpdir(), "ssc-coded-"))
  try {
    const [root, vault, out] = [join(base, "root"), join(base, "vault"), join(base, "findings.jsonl")]
    for (const each of [root, vault]) mkdirSync(each)
    const other = j("Hn5bV3", "kT8yF6")
    const text = `${NAME}=${other}\na ${token}${ESC}[0mword b\n`
    const files = [join(root, "a.log"), join(root, "b.jsonl")]
    writeFileSync(files[0]!, text)
    writeFileSync(files[1]!, `${JSON.stringify({ a: text })}\n`)
    const child = Bun.spawn(["bun", join(import.meta.dir, "../scan.ts"), "--jobs", "1", "--out", out, "--redact", "--min-age-minutes", "0", root], { cwd: base, env: { PATH: process.env.PATH, TMPDIR: process.env.TMPDIR, HOME: process.env.HOME, SECRETS_SHIELD_VAULT_DIR: vault }, stdout: "ignore", stderr: "ignore" })
    expect(await child.exited).toBe(0)
    for (const file of files) {
      const now = readFileSync(file, "utf8")
      expect([file.slice(root.length), now.includes(other), now.includes(token.slice(6)), now.includes("[REDACTED-BY-SECRET-SHIELD")]).toEqual([file.slice(root.length), false, false, true])
    }
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
}, 60000)
