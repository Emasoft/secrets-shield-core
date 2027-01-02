// The built bridge under an older node (secrets-shield-core#41). Shown as skipped when SSC_OLD_NODE, the path of that node, is not set: a release needs this run.
import { expect, test } from "bun:test"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

const BRIDGE = join(import.meta.dir, "../../core/redact_bridge.ts")
const token = ["gh", "p_", "A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8"].join("")
const oldNode = process.env.SSC_OLD_NODE

test.skipIf(!oldNode)("the built bridge gives the same bytes under an older node", () => {
  const folder = mkdtempSync(join(tmpdir(), "ssc-old-node-"))
  try {
    const built = join(folder, "bridge.mjs")
    expect(Bun.spawnSync(["bun", "build", BRIDGE, "--target=node", "--format=esm", "--outfile", built]).exitCode).toBe(0)
    const text = `see ${token} and \u001b[31m${token}\u001b[0m`
    const input = [{ t: text }, { op: "all", t: text, homes: [] }, { op: "ansi", t: text }, { op: "jsonl", t: JSON.stringify({ a: text }), homes: [] }].map(x => JSON.stringify(x) + "\n").join("")
    const run = (command: string[]) => { const done = Bun.spawnSync(command, { stdin: Buffer.from(input) }); return { code: done.exitCode, out: done.stdout.toString() } }
    const viaOld = run([oldNode!, built])
    expect(viaOld).toEqual(run(["bun", BRIDGE]))
    expect(viaOld.code).toBe(0)
    expect(viaOld.out.trimEnd().split("\n").length).toBe(4)
    expect(viaOld.out).not.toContain(token)
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
}, 60000)
