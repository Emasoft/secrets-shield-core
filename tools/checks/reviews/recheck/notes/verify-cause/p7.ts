// The forms of VERSIONS/p7.ts on the repaired copy, NEW, BEFORE, 0.5.0, v0.4.0.
const load = async (r: string) => (await import(r + "/core/patterns.ts")) as any
const V: any = { repaired: await load("VERSIONS/verify-cause"), new: await load("VERSIONS/c938f4b8"), before: await load("VERSIONS/62f197ed"), v050: await load("VERSIONS/v050"), v040: await load("VERSIONS/rel040b") }
const strong="Zq7Lm4Rt"+"9Wx2Kd8v",weak="sun"+"flower7",b64=(s:string)=>Buffer.from(s).toString("base64"),PEM=(k:string,nl:string)=>["-----BEGIN ",k,"PRIVATE"," KEY-----"].join("")+nl+"MIIEvQIBADANBgkqh"+"kiG9w0BAQEFAASC"+nl+["-----END ",k,"PRIVATE"," KEY-----"].join("")
const F:[string,(v:string)=>[string,string]][]=[
["pgpass",v=>[`db.example.com:5432:app:joe:${v}`,v]],["pgpass stars",v=>[`*:*:*:postgres:${v}`,v]],["pgpass localhost",v=>[`localhost:5432:mydb:me:${v}`,v]],["pgpass echo",v=>[`echo "localhost:5432:*:me:${v}" >> ~/.pgpass`,v]],
["git-credentials",v=>[`https://joe:${v}@github.com`,v]],
["docker auth",v=>[`{"auths":{"r.example.com":{"auth":"${b64("joe:"+v)}"}}}`,b64("joe:"+v)]],["docker auth pretty",v=>[`{\n\t"auths": {\n\t\t"https://index.docker.io/v1/": {\n\t\t\t"auth": "${b64("joe:"+v)}"\n\t\t}\n\t}\n}`,b64("joe:"+v)]],["docker identitytoken",v=>[`{"auths":{"r.io":{"identitytoken":"${v}"}}}`,v]],
["npmrc _auth",v=>[`_auth=${b64("joe:"+v)}`,b64("joe:"+v)]],["npmrc scoped _auth",v=>[`//r.example.com/:_auth=${b64("joe:"+v)}`,b64("joe:"+v)]],["npmrc _auth quoted",v=>[`_auth="${b64("joe:"+v)}"`,b64("joe:"+v)]],["npmrc _password",v=>[`//r.example.com/:_password=${b64(v)}`,b64(v)]],["npm config set _auth",v=>[`npm config set _auth ${b64("joe:"+v)}`,b64("joe:"+v)]],
["pypirc",v=>[`[pypi]\nusername = joe\npassword = ${v}`,v]],["pypirc colon",v=>[`[pypi]\nusername: joe\npassword: ${v}`,v]],
["kubeconfig token",v=>[`users:\n- name: a\n  user:\n    token: ${v}`,v]],["kubeconfig client-key-data",v=>[`    client-key-data: ${b64(PEM("","\n"))}`,b64(PEM("","\n"))]],["kubeconfig password",v=>[`    password: ${v}`,v]],
["k8s secret password",v=>[`kind: Secret\ndata:\n  password: ${b64(v)}`,b64(v)]],["k8s secret other key",v=>[`kind: Secret\ndata:\n  db-url: ${b64(v)}`,b64(v)]],["k8s secret tls.key",v=>[`kind: Secret\ndata:\n  tls.key: ${b64(PEM("","\n"))}`,b64(PEM("","\n"))]],
["PEM in JSON",v=>[JSON.stringify({k:PEM("RSA ","\n")}),"kiG9w0BAQEFAASC"]],["PEM in JSON twice",v=>[JSON.stringify(JSON.stringify({k:PEM("","\n")})),"kiG9w0BAQEFAASC"]],
["YAML block |",v=>[`password: |\n  ${v}\nname: x`,v]],["YAML block >-",v=>[`db_password: >-\n  ${v}`,v]],["YAML block |2",v=>[`  api_key: |-\n    ${v}\n  z: 1`,v]]]
const E = ["redact", "redactText", "redactTextJson", "redactJsonLine", "redactDeep", "redactBlocks"]
const call = (m: any, e: string, t: string): string => e === "redact" ? m.redact(t).text : e === "redactText" ? m.redactText(t).text : e === "redactTextJson" ? m.redactText(JSON.stringify({ c: t })).text : e === "redactJsonLine" ? m.redactJsonLine(JSON.stringify({ c: t })).text : e === "redactDeep" ? JSON.stringify(m.redactDeep({ c: t }).value) : JSON.stringify(m.redactBlocks([{ type: "text", text: t }]).content)
const vis = (out: string, s: string) => out.includes(s) || out.includes(JSON.stringify(s).slice(1, -1))
let diffNew = 0, moreThanNew = 0, moreThanBefore = 0, unparsed = 0, cells = 0
console.log("per version: strong,weak for redact then redactText-of-JSON; V=visible .=hidden;", Object.keys(V).join(" "))
for (const [n, f] of F) console.log(n.padEnd(28), Object.keys(V).map(k => ["redact", "redactTextJson"].map(e => [strong, weak].map(v => { const [t, s] = f(v); return vis(call(V[k], e, t), s) ? "V" : "." }).join("")).join("")).join("  "))
for (const [n, f] of F) for (const e of E) for (const v of [strong, weak]) {
  const [t, s] = f(v); cells++
  let a: string, c: string, d: string
  try { a = call(V.repaired, e, t); c = call(V.new, e, t); d = call(V.before, e, t) } catch (err) { console.log("THROWN", n, e, String(err).slice(0, 80)); continue }
  if (a !== c) { diffNew++; console.log("differs from NEW:", n, e, v === strong ? "strong" : "weak", "repairedShows", vis(a, s), "newShows", vis(c, s)) }
  if (vis(a, s) && !vis(c, s)) moreThanNew++
  if (vis(a, s) && !vis(d, s)) moreThanBefore++
  if (e === "redactJsonLine" || e === "redactTextJson") try { JSON.parse(a) } catch { unparsed++ }
}
console.log(JSON.stringify({ cells, diffNew, moreThanNew, moreThanBefore, unparsed }))
