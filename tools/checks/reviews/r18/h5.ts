// statements of KNOWN-MISSES copies-hunted-with-their-signs and comments, and the copy that shows; counts of the value shown
import { run, isDoc, seed, word, VS } from "./lib.ts"
const J = JSON.stringify, PW = "pass" + "word", TK = "to" + "ken", E = "\x1b"; seed(12)
const T = (k: string, f: string, mk: (v: string) => string, v: string, shown = v) => { const t = mk(v); console.log(k.padEnd(46), f.padEnd(14), VS.map(x => { const o = run(x, f, t); return o === undefined ? "THROWS" : (o.split(shown).length - 1) + "/" + (t.split(shown).length - 1) + (isDoc(t) ? isDoc(o) ? "J" : "BROKEN" : "") }).join("  ")) }
console.log("".padEnd(61), VS.join("  "))
const n = "-0." + "7715203012345" + "678", big = "4718" + "2093605288" + "41", ex = "1.23456" + "78901e10", ls = ["4718" + "2093", "6052" + "8841"].join(","), let1 = "GhTrWq" + "PlMzNb" + "Vk", v = word(14)
for (const x of [n, ex, ls]) { T("tool number, copy text", "redact", q => `sshpass -p ${q} h\nsee ${q} end`, x); T("tool number, copy a JSON number", "redactText", q => `{"a":"sshpass -p ${q} h","b":[${q}],"c":"see ${q}"}`, x); T("behind a name", "redact", q => `sshpass -p DB_PASSWORD=${q} h\nsee ${q} end`, x); T("URL parameter number, copy", "redact", q => `https://h/?api_key=${q} \nsee ${q} end`, x); T("quoted parameter number, copy", "redact", q => `?api_key="${q}"\nsee ${q} end`, x); T("netrc number, copy", "redact", q => `machine h login u ${PW} ${q}\nsee ${q} end`, x); T("config set number, copy", "redact", q => `npm config set ${PW} ${q}\nsee ${q} end`, x); T("call number, copy", "redact", q => `setenv("API_KEY", "${q}")\nsee ${q} end`, x) }
T("(1) list form, copy", "redactText", q => `["${PW}=",${q},"y","${q}"]`, big)
T("(2) letters and stray quote", "redactText", q => J({ a: `docker login -p\\\nAPI_KEY=${q}'`, b: `see ${q}' x` }), let1)
T("(2) as redact on plain text", "redact", q => `docker login -p\\\nAPI_KEY=${q}'\nsee ${q}' x`, let1)
T("(2) letters+digit, stray quote", "redactText", q => J({ a: `docker login -p\\\nAPI_KEY=${q}'`, b: `see ${q}' x` }), v)
T("(2) letters+digit, no quote, value ends string", "redactText", q => J({ a: `docker login -p\\\nAPI_KEY=${q}`, b: q }), v)
for (const c of [E + "[31m", E + "(B", E + "]8;;http://h/a" + E + "\\", E + "[K"]) for (const f of ["redactText", "redactJsonLine", "redact"]) T("(4) code " + J(c).slice(1, 9) + " number copy", f, q => `{"a":${J("API_KEY=" + c + q)},"b":[${q}],"c":"see ${q}"}`, n)
T("(3) --opt inside --opt unmatched", "redactText", q => J({ a: `sshpass -p --${PW}=\\"--${PW}="${q}`, b: `see ${q}` }), v)
T("glued name, copy", "redactText", q => J({ a: q, b: `sshpass -p"${PW}":"${q}` }), v)
T("glued name, closed quote", "redactText", q => J({ a: q, b: `sshpass -p"${PW}":"${q}"` }), v)
T("JSON as password", "redactText", q => J({ a: q, b: `sshpass -p '{"${PW}":"${q}"}' h` }), v)
T("JSON as password, plain", "redact", q => `sshpass -p '{"${PW}":"${q}"}' h\nsee ${q}`, v)
T("JSON as password {id}", "redact", q => `sshpass -p '{"id":"${q}"}' h\nsee ${q}`, v)
T("curl -d with id JSON", "redact", q => `mysql -p'{"${TK}":"${q}"}'\nsee ${q}`, v)
for (const s of ["&", "\"", "\\n", ";"]) T("?token=<v> with " + s, "redact", q => `${PW}='${q}'\nhttps://h/?${TK}=${q}`, word(10) + s + v, v)
T("colon in curl user", "redact", q => `${PW}=${q}\ncurl -u ${q} h`, word(10) + ":" + v, "x")
{ const a = word(10), b = word(12); for (const f of ["redact", "redactText"]) for (const [k, t] of [["env", `API_KEY=${a}:${b}\ncurl -u ${a}:${b} h`], ["quoted + colon", `API_KEY="${a}:${b}"\ncurl -u "${a}:${b}:" h`], ["long opt", `API_KEY=${a}:${b}\ncurl --user ${a}:${b} h`], ["json", J({ [TK]: `${a}:${b}`, cmd: `curl -u ${a}:${b} h` })], ["export then use", `export ${TK.toUpperCase()}=${a}:${b}; curl -u ${a}:${b} h`]] as const) T("curl -u <a>:<b>, <a> shown: " + k, f, () => t, a) }
