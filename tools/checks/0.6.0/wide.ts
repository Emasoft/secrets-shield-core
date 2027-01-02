const [,, root, seed, out] = process.argv as string[]; const L = await import(root + "/core/patterns.ts") as any;
let s = Number(seed); const rnd = () => { s = (s + 0x6D2B79F5) | 0; let q = Math.imul(s ^ (s >>> 15), 1 | s); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; };
const mk = (n: number, a: string) => Array.from({ length: n }, () => a[Math.floor(rnd() * a.length)]).join(""), pick = <T>(l: T[]) => l[Math.floor(rnd() * l.length)]!;
const hex = "0123456789abcdef", an = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz0123456789", up = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567", E = "\x1b";
const codes = [E + "(B", E + "[01;31m" + E + "[K", E + "[m", "\\u001b[31m", "\\e[m", "\\x1b[0m", "\\033[1;31m", "\\033(B", E + "]8;;http://a.b/c" + E + "\\"];
const kinds: Array<() => [string, string, string]> = [
  () => ["", pick(["dop", "doo", "dor"]) + "_v1_" + mk(64, hex), ""], () => ["", "npm_" + mk(36, an), ""], () => ["", "gh" + pick([..."pousr"]) + "_" + mk(36, an), ""], () => ["", "AKIA" + mk(16, up), ""],
  () => ["", "hf_" + mk(34, an), ""], () => ["", "sk-" + "proj-" + mk(48, an), ""], () => ["", "glpat-" + mk(20, an), ""], () => ["://admin:", mk(pick([12, 16, 20]), an), "@db.example.com/app"],
  () => ["postgres://u:", mk(16, an), "@h/db"], () => ["password=", mk(16, an), ""], () => ["Bearer ", mk(40, an), ""], () => ["Cookie: session=", mk(32, hex), ""]];
const strip = (t: string) => t.replaceAll("\\\\", "\\").replace(/(?:\x1b|\\(?:u001b|e|x1b|033))(?:\[[0-9;]*[mK]|\(B|\]8;;[^\x1b\\]*(?:\x1b|\\u001b)\\)/g, "");
const vis = (o: string, z: string) => { let b = 0; for (let i = 0; i < z.length; i++) while (i + b + 1 <= z.length && o.includes(z.slice(i, i + b + 1))) b++; return b; };
const cut = (z: string) => { let o = z; for (let n = pick([0, 1, 1, 2]); n > 0; n--) { const i = 1 + Math.floor(rnd() * (o.length - 1)); o = o.slice(0, i) + pick(codes) + o.slice(i); } return o; };
const res: unknown[] = [], until = Date.now() + 55000;
for (let n = 0; n < 4000; n++) {
  const [a, b] = [pick(kinds)(), pick(kinds)()], mid = pick(["", "", pick(codes), pick(codes), " ", "\n"]);
  const x = `see ${a[0]}${cut(a[1])}${a[2]}${mid}${b[0]}${cut(b[1])}${b[2]} end`, j = JSON.stringify({ type: "user", message: { content: [{ content: x }] } });
  const row: any = [];
  for (const [i, f, t] of [[0, L.redact, x], [1, L.redactText, x], [2, L.redactText, j], [3, L.redactJsonLine, j]] as any) { let o: string; try { o = f(t).text; } catch { row.push([0, 0, "T"]); continue; } let ok = "-"; if (i > 1) { ok = "J"; try { JSON.parse(o); } catch { ok = "B"; } } const c = strip(o); row.push([vis(c, a[1]), vis(c, b[1]), ok]); }
  res.push([x.replace(/[A-Za-z0-9]{6,}/g, w => `{${w.length}}`).replaceAll(E, "^"), row]);
}
await Bun.write(out, JSON.stringify(res));
