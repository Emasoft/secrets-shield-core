const j = (...p: string[]) => p.join(""), J = JSON.stringify, a = j("nW4", "kT8zB2"), r = j("q7Rt2mWz9", "KbX4c"), PW = "pass" + "word"
const m = await import(import.meta.dir + "/x/dbg/core/patterns.ts")
for (const s of ["\"", "&\"", "&"]) { console.log("----", s); console.log([...m.redactText(J({ x: `${PW}='${a}${s}${r}'`, y: `npm config set ${PW} ${a}${s}${r}` })).text].join("·")) }
