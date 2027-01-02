import { readdirSync } from "node:fs"
const V = process.argv[2]!, doc = await Bun.file(V + "/docs/API.md").text(), tr = new Bun.Transpiler({ loader: "ts" })
const files = ["core", "core/rules", "scan"].flatMap(d => readdirSync(V + "/" + d).filter(f => f.endsWith(".ts")).map(f => d + "/" + f))
const all = new Set<string>(); let n = 0
for (const f of files) { const src = await Bun.file(V + "/" + f).text(), out = new Set<string>(tr.scan(src).exports)
  for (const m of src.matchAll(/^export (?:declare )?(?:type|interface) (\w+)/gm)) out.add(m[1]!)
  for (const m of src.matchAll(/^export (?:type )?\{([^}]*)\}/gm)) for (const x of m[1]!.split(",")) { const y = x.trim().replace(/^type /, "").split(" as ").pop()!.trim(); if (y) out.add(y) }
  n += out.size; out.forEach(x => all.add(x)); const missing = [...out].filter(x => !new RegExp("`[^`]*\\b" + x.replace("$", "\\$") + "\\b[^`]*`").test(doc)); console.log(f, out.size, missing.length ? "NOT IN DOC: " + missing.join(", ") : "ok") }
console.log("exports", n); const first = [...doc.matchAll(/^(?:- |\| )`([A-Za-z_$][\w$]*)/gm)].map(m => m[1]!); console.log("entry in the document, not exported:", first.filter(x => !all.has(x)).join(", "))
