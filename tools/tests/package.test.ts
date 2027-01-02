// The package as another project gets it (TRDD-HRAM63SV): built, packed and installed into an empty folder, then loaded under bun and under node, by its name, by the path of a module, and as the one file of a release.
import { afterAll, beforeAll, expect, test } from "bun:test"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { buildRelease } from "../build_release.ts"
import * as library from "../../core/index.ts"

const ROOT = resolve(import.meta.dir, "../..")
const VERSION: string = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).version
const FAKE = '["gh", "p_", "A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8"].join("")'
const work = mkdtempSync(join(tmpdir(), "ssc-package-"))
const release = join(work, "release"), consumer = join(work, "consumer")
const nodes = ["node", ...(process.env.SSC_OLD_NODE ? [process.env.SSC_OLD_NODE] : [])]
const hidden = { text: `see ${library.mark("github-token")}`, hits: { "github-token": 1 } }

const run = (command: string[], cwd = consumer): { code: number; out: string } => {
  const done = Bun.spawnSync(command, { cwd, stdout: "pipe", stderr: "pipe" })
  return { code: done.exitCode, out: done.stdout.toString() + done.stderr.toString() }
}

beforeAll(() => {
  buildRelease(release)
  mkdirSync(consumer)
  writeFileSync(join(consumer, "package.json"), '{"name":"consumer","private":true,"type":"module"}\n')
  expect(run(["bun", "add", join(release, `secrets-shield-core-${VERSION}.tgz`)]).code).toBe(0)
  writeFileSync(join(consumer, "use.mjs"), `const all = await import(process.argv[2])\nconsole.log(JSON.stringify([all.redact("see " + ${FAKE}), Object.keys(all).sort()]))\n`)
}, 120_000)
afterAll(() => rmSync(work, { recursive: true, force: true }))

for (const runtime of ["bun", ...nodes]) {
  // WHY the single file is run and not only built: with a "sideEffects" list in package.json, bun 1.3.14 wrote it with the exports and without the code behind them, and reported no error.
  test(`${runtime} loads the installed package and the single file, with every name`, () => {
    for (const from of ["secrets-shield-core", join(release, "secrets-shield-core.mjs")]) {
      const done = run([runtime, "use.mjs", from])
      expect(done.code, done.out).toBe(0)
      expect(JSON.parse(done.out)).toEqual([hidden, Object.keys(library).sort()])
    }
  }, 60_000)
  test(`${runtime} loads a module of the installed package by its path`, () => {
    for (const from of ["secrets-shield-core/core/patterns.ts", "secrets-shield-core/core/patterns"]) {
      const done = run([runtime, "use.mjs", from])
      expect(done.code, done.out).toBe(0)
      expect(JSON.parse(done.out)[0]).toEqual(hidden)
    }
  }, 60_000)
}

test("a bundle that a consumer makes of the package holds the code", () => {
  writeFileSync(join(consumer, "main.ts"), `import { redact } from "secrets-shield-core"\nconsole.log(JSON.stringify(redact("see " + ${FAKE})))\n`)
  writeFileSync(join(consumer, "again.ts"), 'export { redact } from "secrets-shield-core"\n')
  for (const target of ["node", "bun"]) {
    for (const entry of ["main", "again"]) expect(run(["bun", "build", `${entry}.ts`, `--target=${target}`, "--outfile", `${entry}-${target}.mjs`]).code).toBe(0)
    expect(JSON.parse(run([target, `main-${target}.mjs`]).out)).toEqual(hidden)
    expect(JSON.parse(run([target, "use.mjs", `./again-${target}.mjs`]).out)[0]).toEqual(hidden)
  }
}, 60_000)

test("the types of the package and of the single file are read", () => {
  const use = (from: string): string => `import { redact, redactAll, type Hits, type Pass } from "${from}"
const done: { text: string; hits: Hits } = redact("x")
const which: Pass = "cards"
redactAll(done.text, [], new Set([which]))
// @ts-expect-error a number is not a text
redact(5)
`
  writeFileSync(join(consumer, "package-types.ts"), `${use("secrets-shield-core")}import { redactJsonLine } from "secrets-shield-core/core/patterns.ts"\n// @ts-expect-error a number is not a line\nredactJsonLine(5)\n`)
  for (const name of ["secrets-shield-core.mjs", "secrets-shield-core.d.mts"]) writeFileSync(join(consumer, name), readFileSync(join(release, name)))
  writeFileSync(join(consumer, "single-types.ts"), use("./secrets-shield-core.mjs"))
  const compiler = join(ROOT, "node_modules/typescript/bin/tsc")
  for (const [module, resolution] of [["nodenext", "nodenext"], ["esnext", "bundler"]] as const) {
    const done = run(["node", compiler, "--noEmit", "--strict", "--target", "es2023", "--types", "", "--module", module, "--moduleResolution", resolution, "package-types.ts", "single-types.ts"])
    expect(done.code, done.out).toBe(0)
  }
}, 120_000)

test("the scanner runs from the installed package", () => {
  const tree = join(work, "tree")
  mkdirSync(tree)
  writeFileSync(join(tree, "a.txt"), `${hidden.text.slice(0, 4)}${["gh", "p_", "A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8"].join("")}\n`)
  const done = run(["bun", "node_modules/secrets-shield-core/scan/scan.ts", "--out", join(work, "found.jsonl"), tree])
  expect(done.code, done.out).toBe(1)
  expect(JSON.parse(done.out.split("\n")[0]!)).toMatchObject({ version: VERSION, findings: 1, complete: true })
}, 60_000)

test("the package has no dependency and no install script", () => {
  const manifest = JSON.parse(readFileSync(join(consumer, "node_modules/secrets-shield-core/package.json"), "utf8"))
  expect(manifest.dependencies).toBeUndefined()
  expect(["preinstall", "install", "postinstall", "prepare"].filter((name) => name in manifest.scripts)).toEqual([])
})

test("each checksum file names its file and its bytes", () => {
  for (const name of [`secrets-shield-core-${VERSION}.tgz`, "secrets-shield-core.mjs", "secrets-shield-core.d.mts", "redact_bridge.mjs"]) {
    const sum = new Bun.CryptoHasher("sha256").update(readFileSync(join(release, name))).digest("hex")
    expect(readFileSync(join(release, `${name}.sha256`), "utf8")).toBe(`${sum}  ${name}\n`)
  }
})

test("the entry point exports the names that the README lists, no more and no less", () => {
  const readme = readFileSync(join(ROOT, "README.md"), "utf8")
  const rows = [...readme.matchAll(/^\| `(core\/[a-z-]+\.ts)` \| (.*) \|$/gm)]
  const listed = rows.flatMap(([, , names]) => [...names!.matchAll(/`(\w+)`/g)].map(([, name]) => name!))
  const index = readFileSync(join(ROOT, "core/index.ts"), "utf8")
  const exported = [...index.matchAll(/^export \{ (.*) \} from/gm)].flatMap(([, names]) => names!.split(", ").map((name) => name.replace("type ", "")))
  expect(listed.length).toBeGreaterThan(30)
  expect(listed.sort()).toEqual(exported.sort())
})
