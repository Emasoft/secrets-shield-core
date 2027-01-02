// usage: bun glue.ts <lib root>; prints only counts and shapes, never a token
const root = process.argv[2]!;
const { redact } = await import(root + "/core/patterns.ts");
let s = 7; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const mk = (n: number, a: string) => Array.from({ length: n }, () => a[Math.floor(rnd() * a.length)]).join("");
const hex = "0123456789abcdef", an = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz0123456789";
const E = "\x1b";
const codes: Record<string, string> = { realB: E + "(B", realSgr: E + "[01;31m" + E + "[K", wU: "\\u001b[31m", wE: "\\e[m", wX: "\\x1b[0m", wO: "\\033[1;31m" };
// longest run of the secret still readable once codes are gone
const strip = (t: string) => t.replace(/\x1b\(B|\x1b\[[0-9;]*[mK]|\\(?:u001b|e|x1b|033)(?:\[[0-9;]*[mK]|\(B)/g, "");
const vis = (out: string, sec: string) => { const o = strip(out); let best = 0; for (let i = 0; i < sec.length; i++) { let l = best + 1; while (i + l <= sec.length && o.includes(sec.slice(i, i + l))) best = l++; } return best; };
const t = (r: any) => typeof r === "string" ? r : r.text ?? r.redacted ?? r.output;
let rowsA = 0, badA: string[] = [], rowsB = 0, badB: string[] = [];
for (const p1 of ["dop", "doo", "dor"]) for (const p2 of ["dop", "doo", "dor"])
  for (const [c1n, c1] of Object.entries(codes)) for (const [bn, b] of Object.entries(codes)) for (const [c2n, c2] of Object.entries(codes)) {
    const a = p1 + "_v1_" + mk(64, hex), z = p2 + "_v1_" + mk(64, hex);
    const x = `see ${a.slice(0, 30)}${c1}${a.slice(30)}${b}${z.slice(0, 25)}${c2}${z.slice(25)} end`;
    const o = t(redact(x)); rowsA++; const va = vis(o, a), vz = vis(o, z);
    if (va > 12 || vz > 12) badA.push(`${c1n}/${bn}/${c2n}:${va},${vz}`);
  }
for (const [c1n, c1] of Object.entries(codes)) for (const [c2n, c2] of Object.entries(codes)) for (const [bn, b] of [["none", ""], ...Object.entries(codes)] as [string, string][]) for (const n of [16, 20]) {
  const a = "npm_" + mk(36, an), z = mk(n, an);
  const x = `see ${a.slice(0, 15)}${c1}${a.slice(15)}${b}://admin:${z.slice(0, 7)}${c2}${z.slice(7)}@db.example.com/app end`;
  const o = t(redact(x)); rowsB++; const va = vis(o, a), vz = vis(o, z);
  if (va > 8 || vz > 4) badB.push(`${c1n}/${bn}/${c2n}/${n}:${va},${vz}`);
}
const tally = (l: string[]) => { const m = new Map<string, number>(); for (const k of l) m.set(k, (m.get(k) ?? 0) + 1); return [...m].map(([k, n]) => `${k} x${n}`).join("; "); };
console.log(`${root}\n A ${badA.length}/${rowsA}: ${tally(badA)}\n B ${badB.length}/${rowsB}: ${tally(badB)}`);
