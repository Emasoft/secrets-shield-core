import { ROOTS } from "../recheck/versions.ts"
const N = await import(`${ROOTS.NEW}/core/patterns.ts`)
const O = await import(`${ROOTS.V050}/core/patterns.ts`)
const { redactAnsi: nA } = await import(`${ROOTS.NEW}/core/ansi.ts`)
const b64 = btoa(JSON.stringify({ offset: 100, page: 2 }))
const V = ["Zq7Lm4", "Rt9Wx2kV"].join("")
const T: Array<[string, string]> = [
 ["concat js", `console.log("token: " +user.sessionId2+ " end")`],
 ["concat js2", `log("password: " +config.passwordHash+ " x")`],
 ["concat js3", `el.innerHTML = "Token: " +accessTokenValue+ " "`],
 ["concat spaced", `log("password: " + config.passwordHash + " x")`],
 ["sql js", `q = "SELECT * FROM u WHERE password=' "+hashedPassword+" '"`],
 ["php", `$q = "UPDATE u SET password=' ".$passwordHash." '";`],
 ["i18n de", `  password: "Passwortbestätigung ",`],
 ["i18n de json", `{"password": "Passwortbestätigung: "}`],
 ["i18n ja", `  password: "パスワードを入力してください: ",`],
 ["i18n zh", `  "password": "请输入您的登录密码以便继续操作: ",`],
 ["i18n en", `  password: "Password: ",`],
 ["i18n en2", `  token: "Token (required): ",`],
 ["i18n key", `  password: " login.form.password-label",`],
 ["css", `  token: " hljs-keyword-secondary",`],
 ["css2", `const token = " token-punctuation"`],
 ["css3", `  password: " input-password-field ",`],
 ["ident", `secret = " my-app-db-credentials"`],
 ["ident nb", `secret = "my-app-db-credentials"`],
 ["path inline", `run --password " /etc/app/password.txt"`],
 ["path inline nb", `run --password "/etc/app/password.txt"`],
 ["path inline2", `x token=" ./fixtures/token2.json"`],
 ["path inline2 nb", `x token="./fixtures/token2.json"`],
 ["path trailing", `x token="./fixtures/token2.json "`],
 ["operator", `x token=" =>something2"`], ["operator nb", `x token="=>something2"`],
 ["ext slash trail", `x secret="config/prod/secret2.yaml "`], ["ext slash nb", `x secret="config/prod/secret2.yaml"`],
 ["bt file", "x token=` token2-file.json `"], ["bt file nb", "x token=`token2-file.json`"],
 ["bt interp", "x token=` ${user.token2}`"], ["bt interp nb", "x token=`${user.token2}`"],
 ["line interp", "const token = ` ${user.token2}`"], ["line interp nb", "const token = `${user.token2}`"],
 ["page tok", `{"nextToken": " ${b64}"}`], ["page tok nb", `{"nextToken": "${b64}"}`],
 ["paged", `nextToken=" ${b64}"`], ["paged nb", `nextToken="${b64}"`],
 ["rule sep", `password: " ---------------- "`], ["rule sep3", `token = " ================ "`], ["dots", `password: " ................ "`], ["under", `password = " ________________ "`],
 ["date", `password: " 2026-12-25"`], ["version", `token: " v1.22.333"`], ["ver2", `token: " 1.22.3"`],
 ["url", `token: " https://example.com/docs"`], ["title", `test("password", " rejects-an-empty-password")`], ["call", `t("password", "Passwortbestätigung ")`],
 ["mark+word", `password: "[JANITOR-REDACTED:github-token] rotated-2026"`],
 ["mark+word nb", `password: "[JANITOR-REDACTED:github-token]rotated-2026"`],
 ["mark expl", `token: "[JANITOR-REDACTED:github-token] <expired2024>"`],
 ["fmt", `print("password: " %user_password_1% " ")`], ["env", `x password=" %DB_PASSWORD_1%"`], ["env2", `x password=" $DB_PASSWORD_1"`],["env3", `password=" \${DB_PASSWORD:-abc123}"`],["env4", `password=" $1$2$3xyz"`],
 ["esc nl", JSON.stringify({ password: "password-confirmation\n" })], ["short", `password: " hunter"`], ["short nb", `password: "hunter"`],
 ["8dig", `password: " 12345678"`],["7dig", `password: " 1234567"`],["paren", `password: " Ab3(de;f9Zk "`],["paren nb", `password: "Ab3(de;f9Zk"`],["dot", `password: " correct.horse "`],["dot nb", `password: "correct.horse"`],["num", `password: " 1234567.5 "`],["comma16", `password=' ${V},${V}'`],["dig3", `password=' 1.250 '`],
 ["storage", `STORAGE_KEY=" ${"Ab3dE6gH".repeat(11)}"`], ["storage nb", `STORAGE_KEY="${"Ab3dE6gH".repeat(11)}"`],
 ["session", `x session=" ${"Ab3dE6gH".repeat(6)}"`], ["session nb", `x session="${"Ab3dE6gH".repeat(6)}"`],
 ["spread slug", `secret: " my-app-db-credentials"\nWe rotate the my-app-db-credentials entry and my-app-db-credentials again.`],
 ["spread slug nb", `secret: "my-app-db-credentials"\nWe rotate the my-app-db-credentials entry.`],
 ["spread ident", `password: " password_confirmation_label"\nthe password_confirmation_label shows`],
 ["spread ident nb", `password: "password_confirmation_label"\nthe password_confirmation_label shows`],
 ["spread mail", `password: " admin2@example.com"\nwrite to admin2@example.com now`], ["spread mail nb", `password: "admin2@example.com"\nwrite to admin2@example.com now`],
 ["spread host", `token: " localhost:54321"\nopen localhost:54321 now`], ["spread host nb", `token: "localhost:54321"\nopen localhost:54321 now`],
 ["spread word", `password: "Passwordconfirmation "\nPasswordconfirmation is needed`],["spread word nb", `password: "Passwordconfirmation"\nPasswordconfirmation is needed`],
 ["bare copy", `db_password=' ${V}'\nmysql ${V}\nx=${V}`], ["bare copy nb", `db_password='${V}'\nmysql ${V}\nx=${V}`],
 ["trail copy", `db_password='${V} '\nmysql ${V}\n`],
]
const safe = (s: string) => JSON.stringify(s.split(V).join("<V>").split(b64).join("<PAGE>").replace(/(?:Ab3dE6gH)+/g, "<B64>"))
for (const [k, t] of T) {
  const isJ = t.startsWith("{")
  const n = N.redact(t).text, o = O.redact(t).text, nt = N.redactText(t).text, ot = O.redactText(t).text
  console.log(k.padEnd(18), n !== o || nt !== ot ? "CHANGED" : n !== t ? "same-hid" : "same-vis", safe(t), n !== t || nt !== t ? "\n        NEW " + safe(n) + (nt !== n ? " | text " + safe(nt) : "") + (n !== o ? "  OLD " + (o === t ? "=input" : safe(o)) : "") : "", isJ ? (() => { try { JSON.parse(nt); return "json-ok" } catch { return "JSON BROKEN" } })() : "")
}
// time
for (const [k, mk] of Object.entries({
 blanksV: (n: number) => `password="${" ".repeat(n)}${V}"`, Vblanks: (n: number) => `password="${V}${" ".repeat(n)}"`, only: (n: number) => `password="${" ".repeat(n)}"`, open: (n: number) => `password="${" ".repeat(n)}${V}`, inlineMany: (n: number) => `x password=' ${V}'`.repeat(n / 24), inlineRun: (n: number) => `x password='${" ".repeat(n)}${V}' y token="${" ".repeat(n)}`, tabs: (n: number) => `{"password":"${"\\t".repeat(n / 2)}${V}"}`, marks: (n: number) => `password="${" [JANITOR-REDACTED:x-y]".repeat(n / 24)}"`, mid: (n: number) => `password="a${" ".repeat(n)}b"`, nested: (n: number) => `x token=' `.repeat(n / 10), distinct: (n: number) => Array.from({ length: n / 32 }, (_, i) => `password=" Zk${i}Qw${i * 7}xY"`).join("\n"), json: (n: number) => JSON.stringify({ password: " ".repeat(n) + V, b: " ".repeat(n) + V }),
})) for (const [e, nf, of] of [["redact", N.redact, O.redact], ["redactText", N.redactText, O.redactText]] as const) {
  const r: string[] = []
  for (const n of [50000, 100000, 200000]) { const t = mk(n); let s = performance.now(); nf(t); const a = performance.now() - s; s = performance.now(); of(t); r.push(`${n}:${a.toFixed(0)}/${(performance.now() - s).toFixed(0)}`) }
  console.log("TIME new/old ms", k, e, r.join(" "))
}
