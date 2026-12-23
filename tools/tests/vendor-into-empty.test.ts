// vendor_into.py writes into the repo named by --into. An empty value is what an unset shell variable gives, and Path("") is the current folder.
import { expect, test } from "bun:test"
import { mkdtempSync, readdirSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

const TOOL = join(import.meta.dir, "../vendor_into.py")

for (const [name, into, dir] of [["--into", "", "core"], ["--dir", ".", ""]] as const) {
  test(`an empty ${name} is refused and nothing is written`, () => {
    const repo = mkdtempSync(join(tmpdir(), "ssc-vendor-empty-"))
    try {
      expect(Bun.spawnSync(["git", "init", "-q", repo]).exitCode).toBe(0)
      const done = Bun.spawnSync(["python3", "-I", TOOL, "--into", into, "--dir", dir, "--ref", "HEAD"], { cwd: repo, stdout: "pipe", stderr: "pipe" })
      expect(done.exitCode).toBe(1)
      expect(done.stderr.toString()).toMatch(name === "--into" ? /--into is empty/ : /not strictly inside/)
      expect(readdirSync(repo)).toEqual([".git"])
    } finally {
      rmSync(repo, { recursive: true, force: true })
    }
  }, 60000)
}
