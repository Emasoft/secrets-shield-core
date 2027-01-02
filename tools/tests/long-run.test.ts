// A run of some millions of letters, as the base64 of a file has it, under node: its engine gives up on a pattern that takes the whole run, and then nothing of the text is hidden.
import { expect, test } from "bun:test"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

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
