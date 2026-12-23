// An empty path argument is what an unset shell variable gives (`scan.ts --redact "$DIR"`). resolve("") is the current folder, so the tools would rewrite files in a folder nobody named.
import { expect, test } from "bun:test"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

const value = ["Tz4mWq8R", "bK2vNx6D"].join("")
const text = `${["pass", "word="].join("")}${value}\n`

for (const [name, args] of [
  ["scan.ts --redact", ["scan.ts", "--redact", "--min-age-minutes", "0", "--out", "OUT", ""]],
  ["scan.ts --out", ["scan.ts", "--out", "", "ROOT"]],
  ["restore.ts", ["restore.ts", ""]],
] as [string, string[]][]) {
  test(`${name} refuses an empty path with exit 2 and leaves the current folder alone`, async () => {
    const base = mkdtempSync(join(tmpdir(), "ssc-empty-path-"))
    try {
      const root = join(base, "root")
      const vault = join(base, "vault")
      mkdirSync(root)
      mkdirSync(vault)
      // restore.ts stops earlier without a vault, so there is one.
      const env = { PATH: process.env.PATH, TMPDIR: process.env.TMPDIR, HOME: base, SECRETS_SHIELD_VAULT_DIR: vault }
      const start = (words: string[]) => Bun.spawn(["bun", ...words], { cwd: root, env, stdin: "ignore", stdout: "ignore", stderr: "pipe" })
      const seed = join(base, "seed")
      mkdirSync(seed)
      writeFileSync(join(seed, "s.txt"), text)
      expect(await start([join(import.meta.dir, "../scan.ts"), "--redact", "--min-age-minutes", "0", "--out", join(base, "seed.jsonl"), seed]).exited).toBe(0)
      writeFileSync(join(root, "a.txt"), text)
      const words = args.map((word) => (word === "OUT" ? join(base, "f.jsonl") : word === "ROOT" ? root : word))
      const child = start([join(import.meta.dir, "..", words[0]!), ...words.slice(1)])
      expect(await child.exited).toBe(2)
      expect(await new Response(child.stderr).text()).toMatch(/empty|usage/)
      expect(readFileSync(join(root, "a.txt"), "utf8")).toBe(text)
    } finally {
      rmSync(base, { recursive: true, force: true })
    }
  }, 120000)
}
