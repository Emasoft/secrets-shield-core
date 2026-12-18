// The version scan.ts reports for a copy of the sources that has no plugin manifest. This repository has none, so it is such a copy.
import { describe, expect, test } from "bun:test"
import { spawnSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { VERSION } from "../version.ts"

const ROOT = resolve(import.meta.dir, "..", "..")

describe("the bundled version", () => {
  test("is the version in package.json", () => {
    expect(VERSION).toBe(JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).version)
  })
  test("a scan with no manifest and no environment variable reports it", () => {
    const work = mkdtempSync(join(tmpdir(), "scan-version-"))
    const target = mkdtempSync(join(tmpdir(), "scan-version-target-"))
    try {
      const env = { ...process.env }
      delete env.SHIELD_SCAN_VERSION
      const run = spawnSync(process.execPath, [join(ROOT, "scan", "scan.ts"), "--out", join(work, "findings.jsonl"), target], { env, encoding: "utf8" })
      expect(run.status).toBe(0)
      expect(run.stdout).toContain(`"plugin_version":"${VERSION}"`)
    } finally {
      rmSync(work, { recursive: true, force: true })
      rmSync(target, { recursive: true, force: true })
    }
  }, 60000)
})
