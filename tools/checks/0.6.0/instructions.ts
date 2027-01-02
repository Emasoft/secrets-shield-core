// How many processor instructions redact takes on the files of a folder, in two versions (macOS): OLD=<folder of the older version> bun tools/checks/0.6.0/instructions.ts <folder>
// WHY not the CPU time: on a busy machine it swings by 5 to 8%, and the limit of #110 was 5%. Two runs of the same version differ by 0.1% here.
import { readdirSync, readFileSync, statSync } from "node:fs"
import { resolve } from "node:path"
const [folder, root, rounds] = process.argv.slice(2) as [string, string?, string?]
if (root === undefined) {
  const count = (of: string, n: number): number => {
    const done = Bun.spawnSync(["/usr/bin/time", "-l", process.execPath, import.meta.path, folder, of, String(n)])
    return Number(/(\d+)\s+instructions retired/.exec(done.stderr.toString())?.[1])
  }
  const here = resolve(import.meta.dirname, "../../.."), old = process.env.OLD!
  const start = count(old, 0), before = count(old, 6) - start, again = count(old, 6) - start, now = count(here, 6) - start
  console.log(JSON.stringify({ folder: folder.split("/").slice(-2).join("/"), "old twice": Number((again / before).toFixed(3)), "now against old": Number((now / before).toFixed(3)) }))
} else {
  const { redact } = await import(`${root}/core/patterns.ts`)
  const texts: string[] = [], folders = [folder]
  for (let size = 0; folders.length > 0 && size < 1_500_000; ) {
    const at = folders.shift()!
    for (const entry of readdirSync(at, { withFileTypes: true })) {
      const file = `${at}/${entry.name}`
      if (entry.isSymbolicLink() || entry.name.startsWith(".")) continue
      if (entry.isDirectory()) { folders.push(file); continue }
      if (size > 1_500_000 || !/\.(ya?ml|json|toml|ts|js|mjs|py|rb|go|rs|md|sh|c|h)$/.test(entry.name) || statSync(file).size > 300_000) continue
      texts.push(readFileSync(file, "utf8"))
      size += texts.at(-1)!.length
    }
  }
  for (let i = 0; i < Number(rounds); i++) for (const text of texts) redact(text)
}
