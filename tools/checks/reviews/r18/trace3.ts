import { word, seed } from "./lib.ts"
for (const r of ["new", "eq"]) { const m = await import(import.meta.dir + `/x/${r}/core/patterns.ts`); seed(161); let k = 0; for (let i = 0; i < 20; i++) { const x = word(6), z = word(10); if (m.redact(`docker login -pDB_PASSWORD=${x}\\n${z}://u:${x.slice(-1)}\\n${z}@h`).text.includes(z)) k++ } console.log(r, "H3 shown", k, "of 20") }
