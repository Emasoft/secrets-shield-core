// random texts aimed at the changed parts, all five versions, shrunk by fragment. usage: bun fuzz.ts <seed> <secs> <mode plain|json|nest|lines>
import { VS, FNS, run, seed, rnd, pick, word, flat, isDoc, grams, count, mask } from "./lib.ts"
const [sd, secs, mode] = ["77","0",process.argv[2]] as string[]; seed(Number(sd))
const J = JSON.stringify, B = "\\", E = "\x1b", PW = "pass" + "word", TK = "to" + "ken", MK = "[JANITOR-" + "REDACTED:assignment]"
const FS = mode === "plain" ? ["redact", "redactText", "redactAnsi", "redactAll"] : ["redact", "redactText", "redactJsonLine", "redactDeep", "redactBlocks", "redactAll", "redactAnsi"]
const REF = ["V040", "RC9", "RC10"]
type C = { parts: string[][]; sec: string[]; safe: string[] }
const SG = ["&", "\"", "'", "`", ";", ",", "|", "(", "}", "#", "$", "@", ":", "/", B, B + "n", B + "\"", "%", "+", "=", "!", "é", "\"'", "&;"]
const code = () => pick([E + "[0m", E + "[1;31m", E + "[K", E + "(B", E + "]8;;", E + "]8;;http://h/a" + E + B, B + "x1b[0m", B + "u001b[31m", B + "e[m", "^[[0m", E, "\x9b0m"])
const NM = ["API_KEY=", "DB_PASSWORD=", PW + "=", PW + ": ", TK + "=", "--" + PW + "=", "--" + PW + " ", "\"" + PW + "\":", "--" + TK + "="]
const make = (): C => {
  const a = word(9 + rnd(6)), b = word(9 + rnd(6)), vals = [a, b]; const sg = pick(SG)
  vals.push(pick([a + sg + b, a.slice(0, 4) + sg + b, a + word(7), b + sg + a.slice(0, 5)]))
  if (rnd(6) === 0) vals.push(pick([String(1e13 + rnd(1e9)) + String(rnd(1e5)), "-0." + String(1e9 + rnd(1e9)) + "7", "4718" + rnd(1e4) + ",60" + rnd(1e6) + ",88"]))
  const safe = ["zebra harbor", "lantern field", "copper meadow", "violet anchor"]
  const V = () => pick(vals), q = () => pick(["", "", "\"", "'", B + "\"", "`", B + "'", "\"'"]), cc = () => rnd(4) ? "" : code()
  const fr = () => { const k = q(), v = V(); return pick([() => pick(NM) + cc() + k + v + k + cc(), () => pick(NM) + cc() + k + v + k + cc(), () => "sshpass -p " + cc() + k + v + k, () => "sshpass -p " + k + pick(NM) + pick(["", "\"", "'"]) + V() + k, () => `mysql -p${k}${v}${k}`, () => `curl -u me:${v} h`, () => `curl -u ${pick(NM)}${MK}:${v}`, () => `https://u:${v}@h`, () => `https://h/?${TK}=${v}&x=1`, () => `?api_key=${k}${v}${k}`, () => `machine h login u ${PW} ${v}`, () => `setenv("API_KEY", ${k}${v}${k})`, () => "docker login -p " + pick(["", B + "\n"]) + pick(["", ...NM]) + v, () => pick(["", " ", "x", B, B + "u00"]) + v, () => v, () => v + V(), () => v + cc() + pick(["h", "\"", ",", " "]), () => pick(safe), () => pick(safe), () => MK, () => MK + v, () => `Bearer ${v}`, () => `Coo` + `kie: s=${v}`, () => pick(["\"", "'", ";", ",", B, "{", "}", "&"]), () => encodeURIComponent(v), () => J(v).slice(1, -1)])() }
  const parts = Array.from({ length: mode === "plain" ? 1 : 1 + rnd(4) }, () => Array.from({ length: 1 + rnd(4) }, () => fr() + pick([" ", "\n", "; ", "", ",", "\t"])))
  return { parts, sec: [...new Set([a, b, ...vals.slice(3)])], safe }
}
const NAMES = ["a", "b", PW, "log", "x y"]
const build = (c: C): string => { const s = c.parts.map(p => p.join("")); if (mode === "plain") return s.join("\n"); const num = c.sec.find(v => /^-?[\d.]+$/.test(v) && isDoc(`[${v}]`))
  if (mode === "json") return `{${s.map((x, i) => J(NAMES[i]) + ":" + J(x)).join(",")}${num && s.length % 2 ? `,"n":${num}` : ""}}`
  if (mode === "nest") return J({ a: J(Object.fromEntries(s.slice(1).map((x, i) => [NAMES[i], x]))), b: s[0] })
  return s.map((x, i) => i % 3 === 2 ? x.replaceAll("\n", " ") : J({ [NAMES[i]!]: x })).join("\n") }
const sh = (t: string, s: string) => { const f = flat(t); return Math.max(grams(t, s), grams(f, s)) }
const judge = (c: C, fs = FS): string[] => { const t = build(c), out: string[] = []
  for (const f of fs) { const o = Object.fromEntries(VS.map(v => [v, run(v, f, t)])), N = o.NEW
    if (N === undefined) { if (o.V040 !== undefined || o.RC9 !== undefined) out.push(f + ":throws"); continue }
    for (const r of REF) { const x = o[r]; if (x === undefined || x === N) continue
      if (c.sec.some(s => sh(N, s) >= sh(x, s) + 2)) out.push(`${f}:leak:${r}`)
      if (c.safe.some(s => count(N, s) < count(x, s))) out.push(`${f}:lost:${r}`)
      if (/^redact(Text|JsonLine|All)?$/.test(f)) { const [T, X, Y] = [t.split("\n"), x.split("\n"), N.split("\n")]; if (T.length === X.length && T.some((l, i) => isDoc(l) && isDoc(X[i]!) && !isDoc(Y[i] ?? ""))) out.push(`${f}:broken:${r}`)
        if (mode === "nest" && isDoc(t)) { const inn = (u: string) => { try { return isDoc(JSON.parse(u).a) } catch { return false } }; if (inn(t) && inn(x) && !inn(N)) out.push(`${f}:inner:${r}`) } } }
    if (!/Deep|Blocks/.test(f)) { const n2 = run("NEW", f, N); if (n2 !== N) for (const r of ["RC9", "RC10"]) if (o[r] !== undefined && run(r, f, o[r]!) === o[r]) out.push(`${f}:second:${r}`) }
  } return out }
// plant: a version that hides, NEW that does not
{ const s = word(12), t = `API_KEY=${s}`; for (const r of REF) for (const f of FS) if (!(sh(t, s) >= sh(run(r, f, f === "redactJsonLine" ? J([t]) : t) ?? t, s) + 2)) throw new Error("plant " + r + f) }

let n=0,ch=0,less=0,bare=0;const end=Date.now()+110000;const F=mode==="plain"?["redact","redactText"]:["redactText","redactJsonLine"]
while(Date.now()<end){const c=make(),t=build(c);n++;for(const f of F){const a=run("NEW",f,t);if(a===undefined)continue;const b=run("NEW",f,a);if(b===undefined||b===a)continue;const r=run("RC9",f,t);if(r===undefined||run("RC9",f,r)!==r)continue;ch++;if(c.sec.some(s=>sh(b,s)>sh(a,s)))less++;else bare++;if(isDoc(a)&&!isDoc(b))console.log("BROKEN by the second run");console.log(f,mask(a,Object.fromEntries(c.sec.map((s,i)=>["v"+i,s]))),"\n   ->",mask(b,Object.fromEntries(c.sec.map((s,i)=>["v"+i,s]))))}}
console.log("second",mode,"texts",n,"changes where RC9 is stable",ch,"shows more",less)