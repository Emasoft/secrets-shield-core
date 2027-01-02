import { show } from "./one.ts"; import { word, seed } from "./lib.ts"; seed(61)
const J = JSON.stringify, PW = "pass" + "word", TK = "to" + "ken", M = "[JANITOR-" + "REDACTED:assignment]", a = word(10), b = word(12), v = word(14), nm = { a, b, v }
// a member value hidden whole is hunted for as it stood, without the strength check
show("redactJsonLine", J({ [PW]: `${TK}=${b}`, log: `set ${TK}=${b} and ${TK}=` }), nm)
show("redactJsonLine", J({ [PW]: "pwd=12345678", log: "x pwd=12345678 y" }), nm)
for (const s of ["pwd=" + "Ab12cd", "pw:" + "12345678", "a.b@" + "c.com", "/?" + TK + "=ab12cd34", "x " + "sshpass"]) show("redactJsonLine", J({ [PW]: s, log: `see ${s}s end; ${s}` }), nm)
show("redactJsonLine", J({ [TK]: `${M}`, log: `see ${M}` }), nm)
// a value with a sign blocks a copy that overlaps it
show("redact", `docker login -pDB_PASSWORD=Kkmm\\n${v}://u:m\\n${v}@`, nm)
show("redact", `${PW}='${a}-${b}'\n${TK}="${b}.${v}"\nsshpass -p ${a}-${b}.${v}`, nm)
show("redact", `${PW}='${a}${b}'\n${TK}="${b}.${v}"\ncurl -u me:${a}${b}.${v} h\nsee ${a}${b}.${v}`, nm)
show("redact", `see ${v}\ncurl -u ${M}:${b}?apikey=${v} h`, nm); show("redact", `see ${v}\ncurl -u me:${b}?apikey=${v} h`, nm)
show("redact", `curl -u ${M}:${a} h ${M}:${b}`, nm); show("redact", `curl -u x${M}y${M}z:${a}:${b} h`, nm); show("redact", `curl -u ${M} h; echo a:${b}`, nm); show("redact", `curl -u svc-${M} https://h:443/x`, nm)
