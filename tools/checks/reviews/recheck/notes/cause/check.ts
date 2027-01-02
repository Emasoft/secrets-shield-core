// Targeted control for the two leaks: many random values over the two texts of the task, their smallest forms and the same through a Docker name, on every entry point.
// Counts the results that show a value or more of it than BEFORE (or V040) does, and JSON that no longer parses. Values are made at run time.
const NEW = (await import((process.env.NEW ?? "VERSIONS/c938f4b8") + "/core/patterns.ts")) as any
const NEWA = (await import((process.env.NEW ?? "VERSIONS/c938f4b8") + "/core/ansi.ts")) as any
const OLD = (await import("VERSIONS/62f197ed/core/patterns.ts")) as any
const OLDA = (await import("VERSIONS/62f197ed/core/ansi.ts")) as any
const V4 = (await import("VERSIONS/rel040b/core/patterns.ts")) as any
const word = () => Array.from({ length: 5 + Math.floor(Math.random() * 12) }, () => "abcdefghkmnpqrstuvwxyzABCDEFGH23456789"[Math.floor(Math.random() * 38)]).join("") + ["7", "Q"].join("")
const pw = ["pass", "word"].join(""), E = "\x1b[31m", end = Date.now() + 42000
const tally: Record<string, number> = {}
const add = (k: string) => (tally[k] = (tally[k] ?? 0) + 1)
let n = 0
for (; Date.now() < end && n < 250; n++) {
  const v = word(), w = word(), B = Buffer.from("u:" + v).toString("base64")
  const T: Array<[string, string]> = [
    ["one", `https://u:${w}@h/${pw}=${w}  ${pw}: >-\n    ${v}\n    ${w}h.io:5432:a:b:${v}curl -u a:${v}_auth=${B}_auth=${B}mysql -p${w}curl -u a:${v}`],
    ["one-min", `s://u:${w}@${B}mysql ${w}curl -u:${v}`],
    ["two", `${pw}: |\n  ${v}mysql -p${w}"${pw}":"${v}"h:99:a:b:${v}${E}${v}${E}"auth": "${B}"`],
    ["two-min", `${v}mysql -p${w}"passwd":"${v}"h:9:a:b:${v}${E}`],
  ]
  for (const [name, t] of T) {
    const inputs: Array<[string, string, string]> = [
      ["plain", t, t],
      ["wrapper", JSON.stringify({ a: t, auth: B, n: [t] }), t],
      ["docker-name", JSON.stringify({ a: t, identitytoken: B }), t],
      ["lines", "x\n" + JSON.stringify({ a: t, auth: B }) + "\ny " + t, t],
    ]
    for (const [shape, x] of inputs) for (const f of ["redact", "redactText", "redactJsonLine", "redactAnsi", "redactDeep"]) {
      const run = (M: any, A: any): string => {
        try {
          if (f === "redactAnsi") return A.redactAnsi(x).text
          if (f === "redactDeep") return JSON.stringify(M.redactDeep(shape === "wrapper" || shape === "docker-name" ? JSON.parse(x) : x).value)
          return M[f](x).text
        } catch { return "THROWN" }
      }
      const a = run(OLD, OLDA), c = run(NEW, NEWA), z = f === "redactDeep" || f === "redactAnsi" ? "THROWN" : run(V4, V4)
      if (a === "THROWN") continue
      if (c === "THROWN") { add(`throws ${name} ${shape} ${f}`); continue }
      for (const [other, b] of [["BEFORE", a], ["V040", z]] as const) {
        if (b === "THROWN") continue
        if ([v, w, B].some(q => c.split(q).length > b.split(q).length)) add(`shows-${other} ${name} ${shape} ${f}`)
      }
      if (f === "redactJsonLine" && shape !== "plain" && shape !== "lines") { try { JSON.parse(a); try { JSON.parse(c) } catch { add(`broken ${name} ${shape} ${f}`) } } catch {} }
    }
  }
}
const total: Record<string, number> = {}
for (const [k, c] of Object.entries(tally)) total[k.split(" ")[0]!] = (total[k.split(" ")[0]!] ?? 0) + c
console.log(JSON.stringify({ rounds: n, total }))
if (process.env.FULL) console.log(Object.entries(tally).map(([k, c]) => `${k} ${c}`).join("\n"))
