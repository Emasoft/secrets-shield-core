// Reruns a seed of fuzz3 and prints every find against v0.4.0, short ones first
const out: string[] = []; for (const f of process.argv.slice(2)) { const t = await Bun.file(f).text(); for (const p of t.split("\n# ").slice(1)) if (/V040|second/.test(p.split("\n")[0]!)) out.push(f + " " + p.split("\nTALLY")[0]!.trim()); }
out.sort((a, b) => a.length - b.length); console.log(out.length); for (const o of out) console.log(o.slice(0, 1100) + "\n");
