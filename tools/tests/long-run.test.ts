// A run of some millions of letters, as the base64 of a file has it, under node: its engine gives up on a pattern that takes the whole run, and then nothing of the text is hidden.
import { expect, test } from "bun:test"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { mark } from "../../core/patterns.ts"

const PATTERNS = join(import.meta.dir, "../../core/patterns.ts")

test("a secret beside 8 million letters is hidden under node", () => {
  const folder = mkdtempSync(join(tmpdir(), "ssc-long-run-"))
  try {
    const built = join(folder, "patterns.mjs")
    expect(Bun.spawnSync(["bun", "build", PATTERNS, "--target=node", "--format=esm", "--outfile", built]).exitCode).toBe(0)
    const script = `
      const { redact } = await import(${JSON.stringify(built)})
      const key = ["gh", "p_", "A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8"].join(""), run = "a".repeat(8_000_000)
      const head = Buffer.from(["-----BEGIN ", "PRIVATE", " KEY-----\\n"].join("")).toString("base64")
      for (const text of [key + "\\n" + run, key + "\\n.dockerconfigjson: " + run, key + "\\n" + head.slice(0, 36) + run]) {
        const out = redact(text).text
        console.log(out.includes(key) ? "shown" : "hidden", out.length < 1000 ? "run hidden" : "run left")
      }`
    for (const node of ["node", process.env.SSC_OLD_NODE ?? "node"]) {
      const done = Bun.spawnSync([node, "--input-type=module", "-e", script])
      expect(done.stderr.toString().split("\n").find(line => line.includes("Error")) ?? "").toBe("")
      expect(done.stdout.toString().trim().split("\n")).toEqual(["hidden run left", "hidden run hidden", "hidden run hidden"])
    }
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
}, 300_000)

// secrets-shield-core#111: behind the name of a secret, or as the rest of a key, such a run made every entry point throw.
test("every entry point reads a text with a secret and 8 million letters under node", () => {
  const folder = mkdtempSync(join(tmpdir(), "ssc-long-run-"))
  try {
    const built = join(folder, "index.mjs")
    expect(Bun.spawnSync(["bun", "build", join(import.meta.dir, "../../core/index.ts"), "--target=node", "--format=esm", "--outfile", built]).exitCode).toBe(0)
    for (const node of ["node", process.env.SSC_OLD_NODE ?? "node"]) {
      const done = Bun.spawnSync([node, join(import.meta.dir, "long-run-entries.mjs"), built])
      expect(done.stderr.toString().split("\n").find(line => line.includes("Error")) ?? "").toBe("")
      const { plain, escaped, redactUnlabeled, repeating, ...entries } = JSON.parse(done.stdout.toString())
      // Two marks: the key at the cut is hidden together with a part of what stands for the middle, and the run is left in two halves.
      const good = { shown: [], keepsEnd: true, unread: 2 }
      expect(entries).toEqual({ redact: good, redactText: good, redactAll: good, redactAnsi: good, redactJsonLine: good, redactDeep: good, redactBlocks: good })
      expect(redactUnlabeled.text).toBe(`a ${mark("unlabeled-token")} b`)
      const header = ["Authoriz", "ation: Basic "].join("")
      expect(plain).toEqual({ text: `${header}${mark("bearer-token")}\nfile=${mark("unread-run")}\nlast line`, hits: { "bearer-token": 1, "unread-run": 1 } })
      expect(escaped).toBe(`x\n${mark("unread-run")}`)
      expect(repeating.end).toBe(`\n${["pass", "word="].join("")}${mark("assignment")}\nthe end`)
      // Time of the processor, so that a busy machine does not fail it. It took about 1 s when this was written.
      expect(repeating.seconds).toBeLessThan(30)
    }
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
}, 600_000)
