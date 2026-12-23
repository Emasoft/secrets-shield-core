// docs/API.md names every export of core/ and scan/, and no export that is gone (TRDD-NVBYKV9I).
// WHY it stands under tools/: tools/ is the one folder that vendor_into.py leaves out, and a consumer that vendors only core/ has no docs/API.md to read.
import { expect, test } from "bun:test"
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"

const ROOT = join(import.meta.dir, "../..")
const DOC = readFileSync(join(ROOT, "docs/API.md"), "utf8")
const FILES = ["core", "core/rules", "scan"].flatMap((dir) => readdirSync(join(ROOT, dir)).filter((name) => name.endsWith(".ts")).map((name) => `${dir}/${name}`))

function exportsOf(file: string): string[] {
  const source = readFileSync(join(ROOT, file), "utf8")
  const names = [...source.matchAll(/^export (?:async )?(?:function\*? ?|const |let |class |type |interface )(\w+)/gm)].map((match) => match[1]!)
  for (const list of source.matchAll(/^export (?:type )?\{([^}]*)\}/gm)) names.push(...list[1]!.split(",").map((item) => item.trim().replace(/^type /, "").split(" as ").pop()!).filter(Boolean))
  return names
}

// A name counts only where an entry stands: at the start of a list item, or in the first cell of a table row. The same word in a signature or in the prose is no entry.
const NAMED = new Set([...DOC.matchAll(/^(?:- (`[^`]+`)|\| ([^|]*)\|)/gm)].flatMap((match) => [...(match[1] ?? match[2]!).matchAll(/`([^`]+)`/g)].flatMap((quoted) => quoted[1]!.match(/\w+/g) ?? [])))
// The names that start a list or table entry, without the command lines (`bun scan/...`).
const ENTRIES = [...DOC.matchAll(/^(?:- |\| )`(\w+)(?=[`(])/gm)].map((match) => match[1]!)

for (const file of FILES) {
  test(`every export of ${file} is in docs/API.md`, () => {
    expect(exportsOf(file).filter((name) => !NAMED.has(name))).toEqual([])
  })
}

test("every entry of docs/API.md is still exported", () => {
  const exported = new Set(FILES.flatMap(exportsOf))
  expect(exported.size).toBeGreaterThan(200)
  expect(ENTRIES.length).toBeGreaterThan(150)
  expect(ENTRIES.filter((name) => !exported.has(name))).toEqual([])
})
