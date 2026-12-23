// restore.ts writes secrets back into files, so with the default vault it runs only for a person at a terminal (docs/API.md, scan/restore.ts).
import { expect, test } from "bun:test"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { restoreAllowed } from "../restore.ts"

test("restore is allowed at a terminal or with the test vault, and not otherwise", () => {
  expect([restoreAllowed(false, false), restoreAllowed(false, true), restoreAllowed(true, false), restoreAllowed(true, true)]).toEqual([false, true, true, true])
})

test("restore.ts refuses with exit 2 when stdin is no terminal", async () => {
  const base = mkdtempSync(join(tmpdir(), "ssc-restore-guard-"))
  try {
    // The vault variable is not set, so this is the default vault case. WHY an empty folder: the default vault is the real one of the account (HOME does not move it), so if the guard were gone, there must be nothing to restore.
    const child = Bun.spawn(["bun", join(import.meta.dir, "../restore.ts"), base], { cwd: base, env: { PATH: process.env.PATH, TMPDIR: process.env.TMPDIR }, stdin: "ignore", stdout: "pipe", stderr: "pipe" })
    const [out, err, code] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited])
    expect({ code, out, refused: err.includes("stdin is not a terminal") }).toEqual({ code: 2, out: "", refused: true })
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
}, 60000)
