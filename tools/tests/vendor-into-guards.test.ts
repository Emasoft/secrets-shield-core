// vendor_into.py writes into the repo named by --into. An empty value is what an unset shell variable gives, and Path("") is the current folder.
import { expect, test } from "bun:test"
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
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

// A copy without .git (a release archive) cannot read a ref, so this one needs the repository.
test.skipIf(!existsSync(join(import.meta.dir, "../../.git")))("a target with an uncommitted file is refused and the file stays as it is", () => {
  const repo = mkdtempSync(join(tmpdir(), "ssc-vendor-dirty-"))
  try {
    expect(Bun.spawnSync(["git", "init", "-q", repo]).exitCode).toBe(0)
    const own = join(repo, "vendored", "LICENSE")
    mkdirSync(join(repo, "vendored"))
    writeFileSync(own, "not committed yet")
    const done = Bun.spawnSync(["python3", "-I", TOOL, "--into", repo, "--dir", "vendored", "--ref", "HEAD"], { stdout: "pipe", stderr: "pipe" })
    expect(done.exitCode).toBe(1)
    expect(done.stderr.toString()).toMatch(/has uncommitted changes/)
    expect(readFileSync(own, "utf8")).toBe("not committed yet")
    expect(readdirSync(join(repo, "vendored"))).toEqual(["LICENSE"])
  } finally {
    rmSync(repo, { recursive: true, force: true })
  }
}, 60000)

test.skipIf(!existsSync(join(import.meta.dir, "../../.git")))("the files that are only for work on this project are not vendored", () => {
  const root = join(import.meta.dir, "../..")
  const script = "import sys; sys.dont_write_bytecode = True; sys.path.insert(0, sys.argv[1]); import vendor_into; print('\\n'.join(vendor_into.list_kept_paths('git', 'HEAD')))"
  const done = Bun.spawnSync(["python3", "-I", "-c", script, join(root, "tools")], { stdout: "pipe", stderr: "pipe" })
  expect(done.stderr.toString()).toBe("")
  const kept = done.stdout.toString().trim().split("\n")
  expect(kept).toContain("core/patterns.ts")
  expect(kept.filter(path => /^(?:tools|reports)\/|^CLAUDE\.md$/.test(path))).toEqual([])
  // Without this the check above passes on a ref that has none of them.
  const tracked = Bun.spawnSync(["git", "-C", root, "ls-tree", "-r", "--name-only", "HEAD"], { stdout: "pipe" }).stdout.toString().split("\n")
  expect(tracked).toContain("CLAUDE.md")
  expect(tracked.some(path => path.startsWith("reports/"))).toBe(true)
}, 60000)
