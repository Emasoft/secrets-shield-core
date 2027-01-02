// Builds the files of a release into a folder: bun tools/build_release.ts <folder>
//   secrets-shield-core-<version>.tgz   the package, for `bun add` and `npm install`
//   secrets-shield-core.mjs, .d.mts     the whole library in one file and its types, for a project that can only import files of its own folder
//   redact_bridge.mjs                   the bridge for callers in other languages, for plain node
// and for each of them a file .sha256 in the form that `shasum -a 256 -c` reads.
// WHY the version of bun is fixed: another one can write other bytes for the same sources, and then a file built from the tag no longer has the published checksum.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"

const ROOT = resolve(import.meta.dir, "..")
const BUN = "1.3.14"

function run(...command: string[]): void {
  const done = Bun.spawnSync(command, { cwd: ROOT, stdout: "ignore", stderr: "pipe" })
  if (done.exitCode !== 0) throw new Error(`${command.join(" ")} failed: ${done.stderr.toString()}`)
}

/** The type files of the modules that core/index.ts reads, as one file. A name that two modules declare differently would be ambiguous in it, so that stops the build. */
export function joinTypes(read: (module: string) => string): string {
  const order: string[] = [], seen = new Set<string>()
  const visit = (module: string): void => {
    if (seen.has(module)) return
    seen.add(module)
    for (const [, next] of read(module).matchAll(/^(?:import|export) .* from ['"]\.\/(.+?)\.ts['"];?$/gm)) visit(next!)
    if (module !== "index") order.push(module)
  }
  visit("index")
  const declared = new Map<string, string>(), parts: string[] = []
  for (const module of order) {
    const body = read(module).replace(/^import .*\n/gm, "").replace(/^export \{\};?\n?/gm, "").replace(/^export /gm, "")
    // A declaration starts at the beginning of a line and goes on to the next one, with its comment in front.
    for (const part of body.split(/^(?=\/\*\*|(?:declare |type |interface ))/m).reduce<string[]>((all, each) => {
      if (all.at(-1)?.trimEnd().endsWith("*/")) all.push(all.pop()! + each)
      else all.push(each)
      return all
    }, [])) {
      const name = /^(?:declare (?:abstract )?(?:const|function|class|let)|type|interface) (\w+)/m.exec(part)?.[1]
      if (name === undefined) { if (part.trim() !== "") throw new Error(`no name in a declaration of ${module}`); continue }
      const code = part.replace(/\/\*\*[\s\S]*?\*\//g, "").trim()
      const before = declared.get(name)
      if (before === undefined) { declared.set(name, code); parts.push(part.trimEnd()) }
      else if (before !== code && !part.includes(`function ${name}`)) throw new Error(`two different declarations of ${name}, the second one in ${module}`)
      else if (before !== code) parts.push(part.trimEnd())
    }
  }
  const names = [...read("index").matchAll(/^export \{ (.*) \} from/gm)].map(([, list]) => list!)
  return `${parts.join("\n")}\nexport { ${names.join(", ")} };\n`
}

export function buildRelease(folder: string): string[] {
  const out = resolve(folder)
  mkdirSync(out, { recursive: true })
  if (readdirSync(out).length > 0) throw new Error("the folder is not empty")
  run("bun", "run", "build")
  // WHY: tsc writes into dist/ and clears nothing there, so the file of a module that was removed or renamed would be packed as if it still existed.
  const stale = [...new Bun.Glob("**/*").scanSync(join(ROOT, "dist"))].filter((file) => !existsSync(join(ROOT, file.replace(/(\.d\.ts|\.js)$/, ".ts"))))
  if (stale.length > 0) throw new Error(`dist/ holds files without a source, empty it first: ${stale.join(", ")}`)
  run("bun", "pm", "pack", "--ignore-scripts", "--destination", out)
  for (const [entry, name] of [["index", "secrets-shield-core"], ["redact_bridge", "redact_bridge"]] as const) run("bun", "build", `core/${entry}.ts`, "--target=node", "--format=esm", "--outfile", join(out, `${name}.mjs`))
  writeFileSync(join(out, "secrets-shield-core.d.mts"), joinTypes((module) => readFileSync(join(ROOT, "dist/core", `${module}.d.ts`), "utf8")))
  const files = readdirSync(out).sort()
  for (const name of files) writeFileSync(join(out, `${name}.sha256`), `${new Bun.CryptoHasher("sha256").update(readFileSync(join(out, name))).digest("hex")}  ${name}\n`)
  return files
}

if (import.meta.main) {
  const folder = process.argv[2]
  if (!folder) throw new Error("usage: bun tools/build_release.ts <folder>")
  if (Bun.version !== BUN) throw new Error(`a release is built with bun ${BUN}, this is ${Bun.version}`)
  console.log(buildRelease(folder).join("\n"))
}
