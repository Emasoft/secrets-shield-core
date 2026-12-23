// KNOWN-MISSES.md and the tests that pin it name each other. WHY by exact title: a miss that is fixed turns its test red, and the reader has to find the one entry to delete.
// WHY it stands under tools/: see api-doc.test.ts.
import { expect, test } from "bun:test"
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"

const ROOT = join(import.meta.dir, "../..")
const ENTRIES = readFileSync(join(ROOT, "KNOWN-MISSES.md"), "utf8").split(/^## /m).slice(1).map((section) => {
  const lines = section.split("\n")
  const field = (name: string) => lines.find((line) => line.startsWith(`${name}: `))?.slice(name.length + 2)
  return { slug: lines[0] ?? "", missing: ["Reason", "Shape", "Hidden instead", "Card", "Test"].filter((name) => !field(name)), title: field("Test") ?? "" }
})
// The title of each test, with the escapes of its string taken off.
const TITLES = ["core/tests", "scan/tests"].flatMap((dir) => readdirSync(join(ROOT, dir)).filter((name) => name.endsWith(".test.ts")).flatMap((name) => {
  const source = readFileSync(join(ROOT, dir, name), "utf8")
  return [...source.matchAll(/^\s*test\((["\u0027`])((?:\\.|(?!\1)[^\\])*)\1/gm)].map((match) => (match[2] ?? "").replace(/\\(.)/g, "$1"))
}))

test("each entry has all lines of the format, and slugs are unique", () => {
  expect(ENTRIES.length).toBeGreaterThan(70)
  expect(ENTRIES.filter((entry) => entry.missing.length > 0).map((entry) => `${entry.slug}: ${entry.missing.join(", ")}`)).toEqual([])
  expect(new Set(ENTRIES.map((entry) => entry.slug)).size).toBe(ENTRIES.length)
})

test("each entry names a test that exists and that names its slug", () => {
  const titles = new Set(TITLES)
  expect(ENTRIES.filter((entry) => !titles.has(entry.title)).map((entry) => entry.slug)).toEqual([])
  expect(ENTRIES.filter((entry) => !entry.title.includes(`${entry.slug}:`)).map((entry) => entry.slug)).toEqual([])
})

test("each test titled KNOWN MISS or KNOWN DEFECT has its entry", () => {
  const named = new Set(ENTRIES.map((entry) => entry.title))
  expect(TITLES.filter((title) => /^KNOWN (?:MISS|DEFECT)\b/.test(title) && !named.has(title))).toEqual([])
})
