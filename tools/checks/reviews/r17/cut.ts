// a longer secret recorded in one place, its copy in the argument of a tool: any sign in it. usage: bun cut.ts <part>/<of> <mode>
import { VS, run, count, flat, isDoc, grams } from "./lib.ts"
const j = (...p: string[]) => p.join(""), J = JSON.stringify, B = "\\"
const a = j("nW4", "kT8zB2"), r = j("q7Rt2mWz9", "KbX4c")
const PW = j("p\x61ss", "word"), TK = j("to", "ken")
const seps = [..."!\"#$%&'()*+,-./:;<=>?@[]^_`{|}~", " ", "\t", B, "\u00a0", "\u201c", "é", "😀", "\x07", "\x9b", B + "n", B + "t", B + "u0041", B + "u0026", "%20", "&&", "$(", "\x1b", "\x1b[0m", B + "u001b[0m", B + "x1b[0m", B + "\"", B + "'", "\"'", "';", "\",", "\":\"", "@h", ":@", "&" + TK + "=", ";" + PW + "=", "--", " -p ", "';\"", B + B, B + B + "n", "\"" + B, "'" + B + "''", "&\"", ";" + B, "|\x1b[0m", "}\"", "xxx", "[JANITOR-" + "REDACTED:jwt]"]
const defs: [string, (v: string) => string][] = [["url", v => `https://u:${v}@h.io `], ["env", v => `DB_PASSWORD=${v}\n`], ["envq", v => `export API_KEY="${v}"\n`], ["json", v => `{"${PW}":${J(v)}}\n`], ["sq", v => `${PW}='${v}'\n`], ["bt", v => `${PW}: \`${v}\`\n`], ["conn", v => `Server=h;Password=${v};Database=x\n`], ["cookie", v => `Coo` + `kie: sid=${v}\n`], ["bearer", v => `Authorization: Bearer ${v}\n`], ["flag", v => `x --${PW}=${v}\n`], ["xml", v => `<${PW}>${v}</${PW}>\n`], ["curlc", v => `curl -b "sid=${v}" h\n`], ["shp", v => `sshpass -p '${v}' h\n`]]
const uses: [string, (v: string) => string][] = [["sshpass", v => `sshpass -p ${v} h`], ["sshq", v => `sshpass -p "${v}" h`], ["mysql", v => `mysql -p${v} h`], ["curl", v => `curl -u me:${v} h`], ["openssl", v => `openssl enc -pass pass:${v} h`], ["netrc", v => `machine h login u ${PW} ${v}`], ["query", v => `https://h/?${TK}=${v}`], ["queryq", v => `"?api_key='${v}'"`], ["config", v => `npm config set ${PW} ${v}`], ["call", v => `setenv("API_KEY", "${v}")`], ["docker", v => `docker login -p ${v} h`], ["bare", v => `see ${v} end`], ["user", v => `curl -u ${v}:zz h`]]
const [part, of] = process.argv[2]!.split("/").map(Number) as [number, number]
const worse: Record<string, Set<string>> = {}; let n = 0, better = 0, brk = 0
const sh = (t: string) => { const f = t + "\n" + flat(t); return Math.max(grams(t, a), grams(flat(t), a)) + Math.max(grams(t, r), grams(flat(t), r)) }
{ const t = `API_KEY=${r}`; for (const v of ["V040", "RC9", "RC10"]) if (!(sh(t) > sh(run(v, "redact", t)!))) throw new Error("plant " + v) }
for (const [si, s] of seps.entries()) { if (si % of !== part) continue
  for (const [d, def] of defs) for (const [u, use] of uses) for (const v of [a + s + r, a.slice(0, 3) + s + r, r + s + a.slice(0, 4)]) {
    const T: [string, string, string[]][] = [["plain", def(v) + use(v), ["redact", "redactText", "redactAnsi", "redactDeep"]], ["rev", use(v) + "\n" + def(v), ["redact", "redactAll"]], ["json", J({ x: def(v), y: use(v) }), ["redactText", "redactJsonLine", "redactDeep", "redactBlocks", "redactAll"]], ["nest", J({ a: J({ x: use(v) }), b: def(v) }), ["redactText", "redactJsonLine"]]]
    for (const [k, t, fs] of T) for (const f of fs) { n++
      const o = VS.map(x => run(x, f, t)), N = o[4]
      if (N === undefined) { if (o[0] !== undefined) (worse[`THROWS ${f} ${J(s)}`] ??= new Set()).add(`${d}>${u} ${k}`); continue }
      const c = o.map(x => x === undefined ? 1e9 : sh(x))
      if (c[4]! < c[0]!) better++
      if (c[4]! > c[0]! || c[4]! > c[2]! || c[4]! > c[3]!) (worse[`shows ${f} ${k} ${J(s)} over ${[0, 2, 3].filter(i => c[4]! > c[i]!).map(i => VS[i]).join("+")}`] ??= new Set()).add(`${d}>${u}`)
      if (isDoc(t) && f !== "redactBlocks" && f !== "redactDeep" && o[0] !== undefined && isDoc(o[0]!) && !isDoc(N)) (worse[`breaks ${f} ${k} ${J(s)} rc9:${isDoc(o[2]!)} rc10:${isDoc(o[3]!)}`] ??= new Set()).add(`${d}>${u}`)
    } } }
console.log(n, "runs, better than v0.4.0:", better)
for (const [k, l] of Object.entries(worse)) console.log(k, [...l].join(" "))
