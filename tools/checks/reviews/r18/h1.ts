import { show } from "./one.ts"
const j = (...p: string[]) => p.join(""), J = JSON.stringify, a = j("nW4", "kT8zB2"), r = j("q7Rt2mWz9", "KbX4c"), PW = "pass" + "word", TK = "to" + "ken", nm = { a, r }, E = "\x1b"
const M = "[JANITOR-" + "REDACTED:jwt]"
show("redact", `DB_PASSWORD=${a}:${r}\ncurl -u ${a}:${r} h`, nm)
show("redactText", `API_KEY="${a}:${r}"\ncurl -u ${a}:${r}: h`, nm)
show("redact", `API_KEY=${a}${M}${r}\ncurl -u ${a}${M}${r}:zz h`, nm)
show("redact", `API_KEY=${a}${M}${r}\ncurl -u ${a.slice(0,3)}${M}${r}:zz h`, nm)
show("redactText", J({ x: `API_KEY="${a}&\"${r}"`, y: `npm config set ${PW} ${a}&"${r}` }), nm)
show("redactText", J({ x: `${PW}='${a}&"${r}'`, y: `machine h login u ${PW} ${a}&"${r}` }), nm)
show("redactText", J({ x: `${PW}='${a};\\${r}'`, y: `machine h login u ${PW} ${a};\\${r}` }), nm)
show("redactText", J({ x: `${PW}='${a}}"${r}'`, y: `machine h login u ${PW} ${a}}"${r}` }), nm)
show("redactText", J({ x: `${PW}='${a}\x07${r}'`, y: `https://h/?${TK}=${a}\x07${r}` }), nm)
show("redactText", `${PW}='${a}|${E}[0m${r}'\nhttps://h/?${TK}=${a}|${E}[0m${r}`, nm)
show("redactJsonLine", J({ x: J({ [PW]: `${a}&${TK}=${r}` }), y: `see ${a}&${TK}=${r} end` }), nm)
show("redactJsonLine", J({ x: `{"${PW}":${J(`${a}&${TK}=${r}`)}}`, y: `see ${a}&${TK}=${r} end` }), nm)
show("redactText", J({ x: `{"${PW}":${J(`${a}';"${r}`)}}`, y: `setenv("API_K\x45Y", "${a}';"${r}")` }), nm)
