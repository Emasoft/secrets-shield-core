// The file redactor reads the text between its markers again (scan/redact.ts, residualHits). Reported by the janitor on 0.5.0-rc3: a value with a word and a key in one pair of quotes lost its first quote in that second round.
import { expect, test } from "../../test-support/testing.ts"
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { VAULT_DIR_ENV } from "../vault.ts"

test("a word and a key in one pair of quotes keep both quotes; the word is hidden in the second round", { timeoutMs: 60000 }, async () => {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "shield-rounds-test-")))
  try {
    const root = join(base, "project")
    mkdirSync(root)
    const key = "gh" + "p_" + "aB3dE5".repeat(6)
    const quotes = ["\x22", "\x27"]
    quotes.forEach((quote, i) => writeFileSync(join(root, `${i}.txt`), `password=${quote}abcdefghijklmnopq ${key}${quote}\n`))
    const child = Bun.spawn(["bun", join(import.meta.dir, "../scan.ts"), "--redact", "--min-age-minutes", "0", "--jobs", "1", "--out", join(base, "findings.jsonl"), root], { cwd: base, env: { PATH: process.env.PATH, TMPDIR: process.env.TMPDIR, HOME: base, [VAULT_DIR_ENV]: join(base, "vault") }, stdout: "pipe", stderr: "pipe" })
    const summary = JSON.parse((await new Response(child.stdout).text()).split("\n")[0]!) as Record<string, unknown>
    expect(await child.exited).toBe(0)
    expect(summary).toMatchObject({ rounds_used_max: 2, residual: 0 })
    quotes.forEach((quote, i) => {
      const text = readFileSync(join(root, `${i}.txt`), "utf8").replace(/\[REDACTED-BY-SECRET-SHIELD\. Type: ([a-z-]+)\. ID: [0-9a-f-]+\]/g, "[$1]")
      expect(text).toBe(`password=${quote}[assignment] [github-token]${quote}\n`)
    })
  } finally {
    // The scratch folder made above, under the system temp folder.
    rmSync(base, { recursive: true, force: true })
  }
})
