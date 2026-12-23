// restore.ts writes secrets back into files, so with the default vault it runs only for a person at a terminal (docs/API.md, scan/restore.ts).
// WHY only the rule and the place of its call are tested, and restore.ts is not started: without the test vault it would open the real vault of the account if the guard were ever gone.
import { expect, test } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { restoreAllowed } from "../restore.ts"

test("restore is allowed at a terminal or with the test vault, and not otherwise", () => {
  expect([restoreAllowed(false, false), restoreAllowed(false, true), restoreAllowed(true, false), restoreAllowed(true, true)]).toEqual([false, true, true, true])
})

test("main asks the guard before it runs anything", () => {
  const source = readFileSync(join(import.meta.dir, "../restore.ts"), "utf8")
  const main = source.slice(source.indexOf("\nfunction main("))
  const guard = main.indexOf("if (!restoreAllowed(process.env[VAULT_DIR_ENV] !== undefined, process.stdin.isTTY === true)) fatal(GUARD_TEXT)")
  const start = main.indexOf("run(parseArgs(argv))")
  expect({ guard: guard > 0, start: start > guard, once: source.split("run(parseArgs(").length }).toEqual({ guard: true, start: true, once: 2 })
})
