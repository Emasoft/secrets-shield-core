// The scanner side of KNOWN-MISSES.md json-string-not-decoded (TRDD-OCJGTOZM): only .jsonl and .ndjson are read as JSON, so an assignment inside a JSON string of any other file is missed and the run looks clean.
// WHY pinned: exit 0 with a secret left is the worst answer of a scanner. When the defect is fixed this test turns red: turn it into a positive one and delete the entry.
import { expect, test } from "bun:test"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

const SCAN = join(import.meta.dir, "../scan.ts")
const value = ["Tz4mWq8R", "bK2vNx6D"].join("")
const texts = [`x\n${["pass", "word="].join("")}${value}`, `${["export TOK", "EN="].join("")}"${value}"`]

async function scan(name: string, indent: number, redact: boolean): Promise<{ code: number; found: number; left: number }> {
  const base = mkdtempSync(join(tmpdir(), "ssc-json-plain-"))
  try {
    const root = join(base, "root")
    const vault = join(base, "vault")
    const out = join(base, "findings.jsonl")
    mkdirSync(root)
    mkdirSync(vault)
    const paths = texts.map((text, at) => {
      const path = join(root, `${at}.${name}`)
      writeFileSync(path, `${JSON.stringify({ a: "m", out: text }, null, indent)}\n`)
      return path
    })
    const args = ["bun", SCAN, "--jobs", "1", "--out", out, ...(redact ? ["--redact", "--min-age-minutes", "0"] : []), root]
    const child = Bun.spawn(args, { cwd: base, env: { PATH: process.env.PATH, TMPDIR: process.env.TMPDIR, HOME: process.env.HOME, SECRETS_SHIELD_VAULT_DIR: vault }, stdout: "ignore", stderr: "ignore" })
    const code = await child.exited
    const summary = JSON.parse(readFileSync(out, "utf8").trim().split("\n").at(-1) ?? "{}") as { files_with_findings: number }
    return { code, found: summary.files_with_findings, left: paths.filter((path) => readFileSync(path, "utf8").includes(value)).length }
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
}

test("json-string-not-decoded: JSON in a .log or .json file is missed with exit 0, the same lines in .jsonl and .ndjson are found and redacted", async () => {
  const missed: [string, number][] = [["log", 0], ["json", 0], ["json", 2]]
  for (const [name, indent] of missed) for (const redact of [false, true]) expect({ name, indent, redact, ...(await scan(name, indent, redact)) }).toEqual({ name, indent, redact, code: 0, found: 0, left: 2 })
  for (const name of ["jsonl", "ndjson"]) {
    expect({ name, ...(await scan(name, 0, false)) }).toEqual({ name, code: 1, found: 2, left: 2 })
    expect({ name, ...(await scan(name, 0, true)) }).toEqual({ name, code: 0, found: 2, left: 0 })
  }
}, 120000)
