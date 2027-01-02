import { ROOTS } from "../recheck/versions.ts"
const N = await import(`${ROOTS.NEW}/core/patterns.ts`)
const O = await import(`${ROOTS.V050}/core/patterns.ts`)
const V = ["Zq7Lm4", "Rt9Wx2kV"].join(""), sp = (n: number) => " ".repeat(n)
const ms = (f: () => unknown) => { const c = process.cpuUsage(); f(); const d = process.cpuUsage(c); return Math.round((d.user + d.system) / 1000) }
for (const [k, mk] of Object.entries({
  "V no blank, then run": (n: number) => `x password='${V}' y='${sp(n)}'`, "one blank V, then run": (n: number) => `x password=' ${V}' y='${sp(n)}'`, "run V, no run after": (n: number) => `x password='${sp(n)}${V}' y`, "run a word run": (n: number) => `x password='${sp(n)}${V}' ${sp(n / 2)}`,
})) console.log(k, "| new/old CPU ms", [2000, 4000, 8000].map(n => { const t = mk(n); return `${n}:${ms(() => N.redact(t))}/${ms(() => O.redact(t))}` }).join("  "))
// time every regex-using String call by patching replace, on the new copy only
const cost = new Map<string, number>()
const cap = String.prototype.slice
for (const name of ["replace", "split", "search", "match"] as const) { const orig = (String.prototype as any)[name]; (String.prototype as any)[name] = function (...a: any[]) { const s = performance.now(); const r = orig.apply(this, a); const k = name + " " + cap.call(String(a[0]), 0, 120); cost.set(k, (cost.get(k) ?? 0) + performance.now() - s); return r } }
for (const name of ["test", "exec"] as const) { const orig = (RegExp.prototype as any)[name]; (RegExp.prototype as any)[name] = function (s: string) { const t = performance.now(); const r = orig.call(this, s); const k = name + " " + this.source.slice(0, 90); cost.set(k, (cost.get(k) ?? 0) + performance.now() - t); return r } }
for (const name of ["includes", "indexOf", "lastIndexOf"] as const) { const orig = (String.prototype as any)[name]; (String.prototype as any)[name] = function (...a: any[]) { const s = performance.now(); const r = orig.apply(this, a); const k = name; cost.set(k, (cost.get(k) ?? 0) + performance.now() - s); return r } }
const n = 12000; const t = `x password='${sp(n)}${V}' y='${sp(n)}'`; const s = performance.now(); N.redact(t); console.log("wall", Math.round(performance.now() - s))
for (const [k, v] of [...cost].sort((a, b) => b[1] - a[1]).slice(0, 5)) console.log(Math.round(v), "ms", k)
