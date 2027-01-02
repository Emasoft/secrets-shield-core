const V = process.argv[2]!, doc = await Bun.file(V + "/docs/API.md").text(), src = (await Promise.all(["core", "scan"].flatMap(d => [...new Bun.Glob("*.ts").scanSync(V + "/" + d)].map(f => Bun.file(V + "/" + d + "/" + f).text())))).join("\n"); if (src.length < 100000) throw "no source read"
const norm = (s: string) => s.replaceAll("\\|", "|").replace(/=>/g, ":").replace(/\/\*.*?\*\//g, "").replace(/\s+|;|,(?=\s*[)}])/g, "").replace(/readonly/g, "").replace(/\x27/g, "\"")
let ok = 0; for (const m of doc.matchAll(/^\| `(\w+)` \| `(\((?:[^`])*)` \|/gm)) { const [, name, sig] = m as unknown as [string, string, string]
  const at = src.search(new RegExp("^export (?:async )?(?:function " + name + "\\b|const " + name + "\\b)", "m")); if (at < 0) { console.log("NO SOURCE", name); continue }
  const code = norm(src.slice(at, at + 700)).replace(/^export(?:async)?(?:function|const)/, "").slice(name.length).replace(/^=/, ""), want = norm(sig)
  if (code.startsWith(want)) ok++; else console.log("DIFFERS", name, "\n  doc ", want, "\n  code", code.slice(0, want.length + 60)) }
console.log("signatures equal:", ok)
