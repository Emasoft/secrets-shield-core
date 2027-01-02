const O = await import(process.env.VERSIONS + "/r06old/core/patterns.ts") as any, N = await import(process.env.VERSIONS + "/r06new/core/patterns.ts") as any
const P = ["glrt-", "gldt-", "glpat-", "AKIA", "ghp_", "npm_", "xoxb-", "sk-ant-"]
const show = (s: string) => s.length > 90 ? s.slice(0, 40) + `...(${s.length})...` + s.slice(-30) : s
for (const len of [390, 410]) for (const wrap of [["", ""], ["(?:", ")"]]) {
  let v = ""; for (let i = 0; (v + "|" + P[i % 8]).length + 4 <= len; i++) v += (v ? "|" : "") + P[i % 8]
  const s = `rule("gitlab_t\x6fken", "${wrap[0]}${v}${wrap[1]}")`
  for (const [k, m] of [["old", O], ["new", N]] as const) console.log(len, "value length", (wrap[0] + v + wrap[1]).length, k, show(m.redact(s).text), JSON.stringify(m.redact(s).hits))
}
for (const v of ["glrt-", "(?:glrtr-|glrt-)", "glrt-x9", "GLRT-", "akia", "ab", "glrt-|x9y8z7w6"]) console.log(v, "=>", N.redact(`f("gitlab_token", "${v}")`).text)
