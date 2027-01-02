// How often a version breaks JSON that was whole: bun brk.ts <root> <seed> <out>. Shapes only in the output, no values.
const [,, root, seed, out] = process.argv as string[]; const L = await import(root + "/core/patterns.ts") as any;
let s = Number(seed); const rnd = () => { s = (s + 0x6D2B79F5) | 0; let q = Math.imul(s ^ (s >>> 15), 1 | s); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; };
const pick = <T>(l: T[]) => l[Math.floor(rnd() * l.length)]!, mk = (n: number, a: string) => Array.from({ length: n }, () => a[Math.floor(rnd() * a.length)]).join("");
const an = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz0123456789", P = ["pass", "word"].join(""), T = ["tok", "en"].join("");
const V = () => pick([() => mk(16, an), () => mk(24, an), () => "gh" + "p_" + mk(36, an), () => mk(9, "0123456789"), () => mk(15, "0123456789"), () => ""])();
const forms: Array<[string, (v: string) => string]> = [
  ["env", v => `API_KEY=${v}`], ["env-q", v => `API_KEY="${v}"`], ["name", v => `${P}: ${v}`], ["cookie", v => `Cookie: session=${v}`], ["cookie-end", _ => "Cookie: a=1; sid="], ["curl-b", v => `curl -b ${v}`], ["curl-b-open", _ => "curl -b "], ["curl-u", v => `curl -u me:${v}`],
  ["mysql", v => `mysql -p${v}`], ["docker", v => `docker login -p ${v}`], ["docker-open", v => `docker login -p '${v}`], ["sshpass", v => `sshpass -p ${P}=${v}`], ["bearer", v => `Bearer ${v}`], ["url", v => `https://u:${v}@h/x`], ["name-end", _ => `${P}=`], ["tok-nl", v => `a\n${T}=${v}`],
  ["quote", v => `${T}='${v}`], ["dq-end", v => `x "${v}"`], ["plain", _ => pick(["hello", "ok", "", "a b"])]];
const used: string[] = []; const str = () => { const [n, f] = pick(forms); used.push(n); return f(V()); };
const val = (d: number): unknown => { const r = rnd(); if (r < 0.62) return str(); if (r < 0.74) { used.push("num"); return pick([404, 123456789, 82619374052664, -1.5, 12345.678]); } if (r < 0.78) return pick([true, null, false]);
  if (d > 1) return str(); if (r < 0.88) return Array.from({ length: 1 + Math.floor(rnd() * 3) }, () => val(d + 1)); if (r < 0.95) return Object.fromEntries(Array.from({ length: 1 + Math.floor(rnd() * 2) }, () => [pick(["a", P, T, "cmd", "API_KEY", "cookie", "n"]), val(d + 1)])); used.push("inner"); return JSON.stringify(val(d + 1)); };
const whole = (t: string) => { try { JSON.parse(t); return true; } catch { return false; } };
const inner = (a: any, b: any): number => { if (typeof a === "string") { const c = a.trimStart()[0]; if ((c !== "{" && c !== "[") || typeof b !== "string" || !whole(a)) return 0; return whole(b) ? inner(JSON.parse(a), JSON.parse(b)) : 1; } if (a === null || typeof a !== "object" || b === null || typeof b !== "object") return 0; const [x, y] = [Object.values(a), Object.values(b)]; return x.length === y.length ? x.reduce((n: number, one, i) => n + inner(one, y[i]), 0) : 0; };
const tally: Record<string, any> = {}, until = Date.now() + 50000; let n = 0;
for (; n < 6000 && Date.now() < until; n++) {
  used.length = 0; const doc = Array.from({ length: 2 + Math.floor(rnd() * 3) }, () => val(0)), line = JSON.stringify(doc), pretty = JSON.stringify(doc, null, 2);
  for (const [name, f, t] of [["redact line", L.redact, line], ["redact pretty", L.redact, pretty], ["redactText line", L.redactText, line], ["redactText pretty", L.redactText, pretty], ["redactJsonLine line", L.redactJsonLine, line], ["redactJsonLine pretty", L.redactJsonLine, pretty]] as const) {
    const at = (tally[name] ??= { broken: 0, inner: 0, threw: 0, shapes: {} }); let o: string; try { o = f(t).text; } catch { at.threw++; continue; }
    if (!whole(o)) { at.broken++; if (used.length <= 3) { const k = used.join("+"); at.shapes[k] = (at.shapes[k] ?? 0) + 1; } } else if (inner(doc, JSON.parse(o)) > 0) at.inner++; } }
await Bun.write(out, JSON.stringify({ root, n, tally }, null, 1));
for (const [k, t] of Object.entries(tally)) console.log(root.slice(-7), n, k.padEnd(22), "broken", t.broken, "inner", t.inner, "threw", t.threw);
