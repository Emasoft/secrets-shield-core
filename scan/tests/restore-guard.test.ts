// restore.ts writes secrets back into files, so with the default vault it runs only for a person at a terminal (docs/API.md, scan/restore.ts).
import { expect, test } from "bun:test"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { restoreAllowed } from "../restore.ts"

test("restore is allowed at a terminal or with the test vault, and not otherwise", () => {
  expect([restoreAllowed(false, false), restoreAllowed(false, true), restoreAllowed(true, false), restoreAllowed(true, true)]).toEqual([false, true, true, true])
})

test("restore.ts refuses with exit 2 when stdin is no terminal, before it reads anything", async () => {
  const base = mkdtempSync(join(tmpdir(), "ssc-restore-guard-"))
  try {
    const file = join(base, "a.txt")
    writeFileSync(file, "x\n")
    // HOME is the temp folder and the vault variable is not set: this is the default vault case.
    const child = Bun.spawn(["bun", join(import.meta.dir, "../restore.ts"), base], { cwd: base, env: { PATH: process.env.PATH, TMPDIR: process.env.TMPDIR, HOME: base }, stdin: "ignore", stdout: "pipe", stderr: "pipe" })
    const [out, err, code] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited])
    expect({ code, out, refused: err.includes("stdin is not a terminal") }).toEqual({ code: 2, out: "", refused: true })
    expect(readFileSync(file, "utf8")).toBe("x\n")
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
}, 60000)
