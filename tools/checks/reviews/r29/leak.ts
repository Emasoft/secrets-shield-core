import { ROOTS } from "../recheck/versions.ts"
const W = await import(`${ROOTS.NEW}/core/patterns.ts`)
const N = await import(`${ROOTS.NEW}/core/patterns.ts`)
const O = await import(`${ROOTS.V050}/core/patterns.ts`)
const V4 = await import(`${ROOTS.V040}/core/patterns.ts`)
const { redactAnsi: nA } = await import(`${ROOTS.NEW}/core/ansi.ts`)
const { redactAnsi: oA } = await import(`${ROOTS.V050}/core/ansi.ts`)
const C = ["Zq7L", "m4Rt9"].join(""), B = ["Pn3Gh6Jc8", "Lf4sYw9Tb2m"].join("")
const T = [
 `echo "password: " MYSQL_ROOT_PASSWORD="${C}"`, `echo "Using token: " --client-secret="${C}"`, `echo "token: " DB2_PASSWORD="${C}" ./run`, `echo "password: " export DB2_PASSWORD="${C}"`,
 `printf 'password: ' ; DB2_PASSWORD='${C}'`, `log("token: " , api_key2="${C}")`, `f("password: ", api_key2="${C}")`, `print("password: " +db2_password="${C}")`,
 `echo "token: " client_secret_key: "${C}"`, `x token=" MYSQL_ROOT_PASSWORD="${C}"`, `x token="MYSQL_ROOT_PASSWORD="${C}"`, `echo "token:"MYSQL_ROOT_PASSWORD="${C}"`,
 `x token=" ${B}&password="${C}"`, `x token="${B}&password="${C}"`, `x token=' ${B}password='${C}'`, `run --token " ${B}--password="${C}"`, `run --token "${B}--password="${C}"`,
 `echo 'password: ' MYSQL_ROOT_PASSWORD='${C}'`, `echo "password: " PGPASSWORD_1="${C}" psql`, `RUN echo "secret: " && MYSQL_ROOT_PASSWORD="${C}"`, `<input data-token=" " data-api-key-2="${C}">`, `echo "password: " mysql_root_password="${C}"\necho done`, `echo "password: " MYSQL_ROOT_PASSWORD="hunter"`,
 `["password: " "api_key_number_1="  "${C}"]`, `echo "password: " https://bob:${C}@h.example/"x"`, `echo "token: " --user=bob:${C} "x"`, `echo "password: " MYSQL_ROOT_PASSWORD="${C} "`,
]
const text = (m: any, f: string, t: string) => f === "redactDeep" ? JSON.stringify(m.redactDeep({ cmd: t }).value) : f === "redactJsonLine" ? m.redactJsonLine(JSON.stringify({ cmd: t })).text : m[f](t).text
const v = (s: string) => (s.includes(C) || (s.includes("hunter")) ? "VIS" : "hid")
for (const t of T) {
  console.log(JSON.stringify(t.split(C).join("<C>").split(B).join("<B>")))
  console.log("    old/new:", ["redact", "redactText", "redactDeep", "redactJsonLine"].map(f => f + " " + v(text(O, f, t)) + "/" + v(text(N, f, t))).join("  "), " ansi", v(oA(t).text) + "/" + v(nA(t).text), " v0.4.0", v(V4.redact(t).text), " next", v(W.redact(t).text))
  console.log("    NEW", JSON.stringify(N.redact(t).text.split(C).join("<C>").split(B).join("<B>")))
}
const E = "\x1b[0m"
console.log("--- ansi whole-text masks, real codes")
for (const t of [`before token: '${C}${E} ' after`, `before token: ' ${E}${C}' after`, `before\nx token: "${C} ${E}" after`]) console.log(JSON.stringify(t.split(C).join("<C>")), "OLD", JSON.stringify(oA(t).text.split(C).join("<C>")), "NEW", JSON.stringify(nA(t).text.split(C).join("<C>")))
const js = JSON.stringify({ msg: "all is well", cmd: `token: '${C}${E} '`, n: 1 }); const js2 = JSON.stringify({ msg: "all is well", cmd: `token: '${C} ${E}'`, n: 1 })
for (const t of [js, js2]) console.log(JSON.stringify(t.split(C).join("<C>")), "OLD", oA(t).text.split(C).join("<C>"), "NEW", nA(t).text.split(C).join("<C>"), JSON.stringify(nA(t).hits))
