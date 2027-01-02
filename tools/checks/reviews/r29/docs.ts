import { ROOTS } from "../recheck/versions.ts"
const W = await import(`${ROOTS.NEW}/core/patterns.ts`)
const N = await import(`${ROOTS.NEW}/core/patterns.ts`)
const O = await import(`${ROOTS.V050}/core/patterns.ts`)
const V4 = await import(`${ROOTS.V040}/core/patterns.ts`)
const V5 = await import(`${ROOTS.V050}/core/patterns.ts`)
const V = ["Zq7Lm4Rt9", "Wx2kVb8Hd5"].join(""), L = ["QwertyLampOrange", "House"].join(""), H = "Ab3dE6gH".repeat(8)
const C: Array<[string, string, string]> = []
const add = (k: string, f: (v: string) => string, v = V) => { C.push([k + " | no blank", f(v), v], [k + " | lead", f(" " + v), v], [k + " | trail", f(v + " "), v], [k + " | both", f("\t" + v + "  "), v]) }
add("assign line", v => `db_password='${v}'`); add("assign inline", v => `x db_password="${v}" y`); add("option =", v => `run --password='${v}'`); add("option sp", v => `run --password "${v}"`)
add("json pair", v => JSON.stringify({ password: v })); add("call", v => `vi.stubEnv("API_KEY", "${v}")`)
add("6+digit", v => `password='${v}'`, "Zq7Lm4"); add("5+digit", v => `password='${v}'`, "Zq7L4"); add("16 letters", v => `password='${v}'`, L.slice(0, 16)); add("15 letters", v => `password='${v}'`, L.slice(0, 15)); add("7 digits", v => `password='${v}'`, "8315279"); add("8 digits", v => `password='${v}'`, "83152794"); add("number 1250.75", v => `password='${v}'`, "120.05")
for (const c of "()[]{},;") add("holds " + c, v => `password='${v}'`, V.slice(0, 9) + c + V.slice(9))
add("holds <", v => `password='${v}'`, V.slice(0, 9) + "<" + V.slice(9)); add("dotted", v => `password='${v}'`, "horse.battery2.staple")
add("blank inside", v => `password='${v}'`, V.slice(0, 9) + " " + V.slice(9)); add("mark+blank inside", v => `password='[JANITOR-REDACTED:github-token] ${v}'`)
add("sshpass", v => `sshpass -p '${v}' ssh h`); add("mysql -p", v => `mysql -u root -p'${v}' db`); add("mysql --password", v => `mysql --password='${v}' db`); add("docker login", v => `docker login -u u -p '${v}' h`); add("redis-cli -a", v => `redis-cli -a '${v}' ping`); add("curl -u", v => `curl -u 'bob:${v}' https://h.example`); add("config set", v => `npm config set password '${v}'`); add("netrc", v => `machine h login u password "${v}"`)
add("operator ||", v => `password = env.PW || "${v}"`); add("operator ?:", v => `password = c ? "${v}" : ""`); add("operator ??", v => `password = a ?? "${v}"`); add("operator or", v => `password = a or "${v}"`); add("default ${:-}", v => "x=${DB_PASSWORD:-" + v + "}"); add("getenv", v => `os.getenv("DB_PASSWORD", "${v}")`)
add("xml", v => `<password>${v}</password>`); add("bearer quoted", v => `Authorization: Bearer "${v}"`); add("cookie", v => `Cookie: session="${v}"`); add("conn", v => `"Server=h;Password=${v};x=1"`)
add("storage", v => `STORAGE_KEY="${v}"`, H); add("session", v => `session="${v}"`, H)
for (const c of ["/", "~/", ".", "=", ">", ":", "~"]) { add("inline starts " + c, v => `run --password '${v}'`, c + V); add("line starts " + c, v => `password='${v}'`, c + V) }
add("inline path", v => `run --private-key "${v}"`, "/home/bob/.ssh/id_ed25519")
const vis = (f: any, t: string, v: string) => { const r = f(t); const o = typeof r.text === "string" ? r.text : JSON.stringify(r.value); return o.includes(v) || o.includes(JSON.stringify(v).slice(1, -1)) ? "VIS" : o === t ? "?" : "hid" }
console.log("case | variant : redact wt,new,old,v0.4.0,v0.5.0 ; redactText wt,new,old")
for (const [k, t, v] of C) console.log(k.padEnd(34), [W, N, O, V4, V5].map(m => vis(m.redact, t, v)).join(" "), ";", [W, N, O].map(m => vis(m.redactText, t, v)).join(" "))
