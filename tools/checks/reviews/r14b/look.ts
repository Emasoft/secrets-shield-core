// bun look.ts <file> <q> <max>: prints finds with values replaced and markers written as <<kind>>
import { run, isDoc } from "./lib.ts"
const list = JSON.parse(await Bun.file(process.argv[2]!).text()).filter((x: any) => x.q === process.argv[3])
export const mask = (t: string, s: string[]) => { [...new Set(s)].sort((a, b) => b.length - a.length).forEach((v, i) => { t = t.replaceAll(v, "{v" + i + "}") }); return t.replace(/\[JANITOR-REDACTED:([a-z-]+)\]/g, "<<$1>>").replaceAll("passw\x6frd", "pw_").replaceAll("PASSW\x4fRD", "PW_").replaceAll("t\x6fken", "tk_").replaceAll("secr\x65t", "se_").replaceAll("API_K\x45Y", "AK_").replaceAll("Cookie", "Ck_") }
list.sort((a: any, b: any) => a.text.length - b.text.length)
console.log(list.length)
for (const x of list.slice(0, Number(process.argv[4] ?? 5))) {
  console.log("---", x.fn, x.shape, JSON.stringify({ ...x, text: 0, secrets: 0, s: 0 }))
  console.log("IN  ", mask(JSON.stringify(x.text), x.secrets))
  for (const n of ["NEW", "PREV", "V040"]) { const r = run(n, x.fn, x.text); console.log(n.padEnd(4), mask(JSON.stringify(r.text), x.secrets), JSON.stringify(r.hits), "doc=" + isDoc(r.text), r.err ?? "") }
}
