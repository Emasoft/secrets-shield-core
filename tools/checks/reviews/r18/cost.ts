// CPU time at n, 2n, 4n. usage: bun cost.ts <version> <function> <shape> <n>; each in its own process; prints ms at the three sizes, or THROWS
import { ROOTS, word, seed, cpu } from "./lib1.ts"
const [v, f, shape, ns] = process.argv.slice(2) as string[]
const m: any = await import(ROOTS[v]! + "/core/patterns.ts"), J = JSON.stringify, B = "\\", E = "\x1b"
const many = (k: number, g: (i: number) => string, s = "\n") => Array.from({ length: k }, (_, i) => g(i)).join(s)
const PW = "pass" + "word", TK = "to" + "ken", MK = "[JANITOR-" + "REDACTED:assignment]"
const vals = (k: number) => Array.from({ length: k }, () => word(16))
export const S: Record<string, (k: number) => any> = {
  quoteIn: k => vals(k).map(x => `${PW}='${x.slice(0, 8)}"${x.slice(8)}'\nsshpass -p ${x.slice(0, 8)}"${x.slice(8)} h`).join("\n"),
  ampIn: k => vals(k).map(x => `https://u:${x.slice(0, 8)}&${x.slice(8)}@h ?${TK}=${x.slice(0, 8)}&${x.slice(8)}`).join("\n"),
  jsonCodes: k => J(vals(k).map(x => `API_KEY=${E}[1m${x}${E}[0m`)),
  jsonAmp: k => J(vals(k).map(x => `API_KEY="${x.slice(0, 8)}&${x.slice(8)}"${E}[0m see`)),
  jsonAmpPlain: k => J(vals(k).map(x => `https://u:${x.slice(0, 8)}&${x.slice(8)}@h ?${TK}=${x.slice(0, 8)}&${x.slice(8)}`)),
  jsonLinesAmp: k => vals(k).map(x => J({ a: `https://u:${x.slice(0, 8)}&${x.slice(8)}@h`, b: `?${TK}=${x.slice(0, 8)}&${x.slice(8)}${E}[0m` })).join("\n"),
  jsonLinesCode: k => vals(k).map(x => J({ a: `API_KEY=${x}${E}[0m`, b: x + E + "[K" })).join("\n"),
  deepAmp: k => vals(k).map(x => `${E}[1mhttps://u:${x.slice(0, 8)}&${x.slice(8)}@h ?${TK}=${x.slice(0, 8)}&${x.slice(8)}`),
  deepCode: k => vals(k).map(x => `API_KEY=${x}${E}[0m`),
  onePieceEsc: k => J({ a: vals(k).map(x => `API_KEY=${x.slice(0, 8)}/${x.slice(8)}`).join("\n") }),
  touching: k => { const x = word(16); return `API_KEY=${x}\n` + x.repeat(k) },
  touchingJson: k => { const x = word(16); return J({ a: `API_KEY=${x}`, b: x.repeat(k) }) },
  touchingAmp: k => { const x = word(8) + "&" + word(8); return J({ a: `https://u:${x}@h`, b: `?${TK}=` + x.repeat(k) }) },
  touchingCode: k => { const x = word(16); return J({ a: `API_KEY=${x}${E}[0m`, b: x.repeat(k) + E + "[0m" }) },
  periodic: k => { const p = "Ab1x"; return `API_KEY=${p.repeat(k)}\nsee ${p.repeat(k * 2)} end` },
  periodicMany: k => { const p = "Ab1x"; return many(Math.ceil(Math.sqrt(k)), i => `API_KEY=${p.repeat(i + 4)}`) + `\nsee ${p.repeat(k)} end` },
  periodicIdx: k => { const p = "Ab1x"; return many(300, () => `API_KEY=${word(12)}`) + "\n" + `API_KEY=${p.repeat(k)}\nsee ${p.repeat(k * 2)} end` },
  prefixes: k => { const x = many(Math.ceil(Math.sqrt(k)), () => word(6), ""); return many(Math.ceil(Math.sqrt(k)), i => `API_KEY=${x.slice(0, 12 + i * 6)}`) + "\n" + many(Math.ceil(Math.sqrt(k)), () => x.slice(0, -1) + " ") },
  flags: k => `sshpass -p "${many(k, () => `--${PW}=`, "")}${word(14)}"`,
  flagsQ: k => `sshpass -p '${many(k, () => `--${PW}=${word(12)};${TK}=${word(12)}`, " ")}' h`,
  flagsQ1: k => `sshpass -p '${many(k, () => `--${PW}=${word(12)};${TK}=${word(12)}`, ";")}' h`,
  shpLine: k => many(k, () => `sshpass -p DB_PASSWORD=${word(12)} h;`, " "),
  shpLines: k => many(k, () => `sshpass -p DB_PASSWORD='${word(12)}' h`),
  shpCode: k => many(k, () => `sshpass -p ${E}[1mDB_PASSWORD='${word(12)}'${E}[0m h`),
  marks: k => J({ a: `API_KEY=${word(14)}`, b: many(k, () => MK + "x", "") }),
  marksOut: k => many(k, () => `curl -u NAME=${MK}:${word(12)} h`),
  gluedJson: k => { const x = word(14); return J([`sshpass -p DB_PASSWORD=${x}`, ...Array.from({ length: k }, () => `${TK}="${x}${word(8)}"`)]) },
  slashes: k => J({ a: `API_KEY=${word(14)}`, b: B.repeat(k * 8) + word(5) }) ,
  slashes2: k => { const x = "b" + word(14); return `API_KEY=${x}\n` + many(k, () => B.repeat(9) + x, "") },
  quotes: k => `${PW}='${word(6)}${"\"".repeat(k * 4)}${word(6)}'\nsshpass -p ${word(4)}${"\"'".repeat(k * 2)} h`,
  nestStr: k => { let t: any = `API_KEY=${word(14)}${E}[0m`; for (let i = 0; i < 5; i++) t = J({ a: t, b: word(12).repeat(k >> 3) }); return t },
  nestArr: k => "[".repeat(k) + `"API_KEY=${word(14)}&"` + "]".repeat(k),
  shortLate: k => vals(k).map(x => `API_KEY=${x}`).join("\n") + `\nAPI_KEY=${word(11)}\nAPI_KEY=${word(10)}`,
  numbers: k => J([`sshpass -p DB_PASSWORD=`, ...Array.from({ length: k }, (_, i) => i * 1.5 + 1e9)]),
  codesOnly: k => `API_KEY=${word(14)} ` + `${E}[1mab${E}[0m`.repeat(k),
}
Object.assign(S, {
  escLines: (k: number) => vals(k).map(x => J({ a: `line one\n\"quoted\" DB_PASSWORD=${x}\nmore`, b: `see ${x}\tend` })).join("\n"),
  escOne: (k: number) => J(vals(k).map(x => `say \"hi\"\nDB_PASSWORD=${x}\n`)),
  numbersCut: (k: number) => "[" + vals(k).map((x, i) => `"${PW}=",${4e13 + i},${J(`curl -u me:${x.slice(0, 8)}:${x.slice(8)} h API_KEY=${x.slice(0, 8)}:${x.slice(8)}`)}`).join(",") + "]",
  numbersCode: (k: number) => "[" + vals(k).map((x, i) => `"${PW}=",${4e13 + i},${J(`DB_PASSWORD=${x}${E}[0m`)}`).join(",") + "]",
  numbersOnly: (k: number) => `["see ${E}[0m",` + vals(k).map((x, i) => `"${PW}=",${4e13 + i}`).join(",") + ",1]",
  signs: (k: number) => vals(k).map(x => `API_KEY="${x.slice(0, 8)}-${x.slice(8)}"\nsee ${x.slice(0, 8)}-${x.slice(8)}`).join("\n"),
  members: (k: number) => "{" + vals(k).map((x, i) => `"password${i}":${J(`${x.slice(0, 8)}&${TK}=${x.slice(8)}abc1`)}`).join(",") + "}",
  usersMarks: (k: number) => "curl -u " + (MK + "x").repeat(k) + ":" + word(12) + " h",
  usersMany: (k: number) => many(k, () => `curl -u x${MK}y:${word(12)} h`),
  overlaps: (k: number) => { const p = "Ab1x"; return many(40, i => `API_KEY=${p.repeat(k - i)}${i}z`) + `\nsee ${p.repeat(k * 2)}` },
  nestedDoc: (k: number) => J({ a: J({ b: J(vals(k).map(x => `x\nDB_PASSWORD=${x}`)) }) }),
  quotedMarks: (k: number) => J({ [PW]: "a" }) + J(Array(k).fill(MK)) + ` ${E}[0mAPI_KEY=${word(12)}`,
})
const call = (x: any): void => { if (f === "redactDeep" || typeof x !== "string") m.redactDeep(x); else if (f === "redactBlocks") m.redactBlocks([{ type: "text", text: x }]); else m[f!](x) }
if (import.meta.main) {
  if (shape === "list") console.log(Object.keys(S).join(" "))
  else { seed(5); const out: any[] = []; try { call(S[shape!]!(20)) } catch {}
    for (const q of [1, 2, 4]) { const x = S[shape!]!(Number(ns) * q); const len = typeof x === "string" ? x.length : J(x).length; try { out.push(`${cpu(() => call(x))}ms/${Math.round(len / 1000)}k`) } catch (e) { out.push("THROWS " + String((e as Error).message).slice(0, 50)) } console.log(shape, f, v, ns + "x" + q, out[out.length - 1]) } }
}
