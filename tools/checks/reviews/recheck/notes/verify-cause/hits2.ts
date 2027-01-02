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
// hit counts: repaired against NEW and BEFORE, on the file forms and on random texts
const res = (m: any, e: string, t: string): { out: string; hits: string; total: number; same: boolean } => {
  const j = JSON.stringify({ c: t }), blocks = [{ type: "text", text: t }]
  const r = e === "redact" ? m.redact(t) : e === "redactText" ? m.redactText(t) : e === "redactTextJson" ? m.redactText(j) : e === "redactJsonLine" ? m.redactJsonLine(j) : e === "redactDeep" ? m.redactDeep({ c: t }) : m.redactBlocks(blocks)
  const out = e === "redactDeep" ? JSON.stringify(r.value) : e === "redactBlocks" ? JSON.stringify(r.content) : r.text
  const before = e === "redactDeep" ? JSON.stringify({ c: t }) : e === "redactBlocks" ? JSON.stringify(blocks) : e === "redact" || e === "redactText" ? t : j
  return { out, hits: JSON.stringify(Object.entries(r.hits).sort()), total: Object.values(r.hits as Record<string, number>).reduce((a, b) => a + b, 0), same: out === before }
}
const tally = () => ({ cells: 0, sameTextAsNewHitsDiffer: 0, sameTextAsBeforeHitsDiffer: 0, noHitsButChanged: 0, noHitsButChangedNew: 0, noHitsButChangedBefore: 0, hitsButUnchanged: 0, hitsButUnchangedNew: 0, hitsButUnchangedBefore: 0 })
const ex: Record<string, string> = {}
const check = (n: ReturnType<typeof tally>, e: string, t: string, label: string) => {
  const a = res(V.repaired, e, t), c = res(V.new, e, t), d = res(V.before, e, t)
  n.cells++
  if (a.out === c.out && a.hits !== c.hits) { n.sameTextAsNewHitsDiffer++; ex["newDiff " + e] ??= label + " repaired " + a.hits + " NEW " + c.hits }
  if (a.out === d.out && a.hits !== d.hits) n.sameTextAsBeforeHitsDiffer++
  if (a.total === 0 && !a.same) n.noHitsButChanged++
  if (c.total === 0 && !c.same) n.noHitsButChangedNew++
  if (d.total === 0 && !d.same) n.noHitsButChangedBefore++
  if (a.total > 0 && a.same) n.hitsButUnchanged++
  if (c.total > 0 && c.same) n.hitsButUnchangedNew++
  if (d.total > 0 && d.same) n.hitsButUnchangedBefore++
}
// where the text is that of NEW and the counts differ: which count matches the markers in the text?
const markers = (out: string) => out.split(["[JANITOR", "REDACTED:"].join("-")).length - 1
const end = Date.now() + 25000, abc = "abcdefghkmnpqrstuvwxyzABCDEFGH23456789"
let s = 5003 * 7919 + 17
const r = (k: number) => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s % k }, pick = <T,>(l: T[]) => l[r(l.length)]!
const word = () => Array.from({ length: 5 + r(12) }, () => abc[r(38)]).join("") + "7Q", pw = ["pass", "word"].join("")
const n = { differ: 0, repairedHigher: 0, repairedLower: 0, sameTotalOtherKinds: 0, repairedOverMarkers: 0, newOverMarkers: 0, beforeOverMarkers: 0, repairedUnderMarkers: 0, newUnderMarkers: 0, maxExcess: 0 }
let shortest: { len: number; text: string } | undefined
while (Date.now() < end) {
  const v = word(), w = word(), B = b64("u:" + v)
  const P = [`h.io:5432:a:b:${v}`, `*:*:*:c:${v}`, `"auth": "${B}"`, `_auth=${B}`, `:_${pw}=${b64(v)}`, `${pw}: |\n  ${v}`, `${pw}=${w}`, `"${pw}":"${v}"`, `https://u:${w}@h/`, `curl -u a:${v}`, `mysql -p${w}`, `"identitytoken":"${v}"`, v, w, "\n", "\n", " ", ":", '"', "'", "{", "}", "\\", "\x1b[31m", "- ", ","]
  const t = Array.from({ length: 2 + r(8) }, () => pick(P)).join("")
  const a = res(V.repaired, "redact", t), c = res(V.new, "redact", t), d = res(V.before, "redact", t)
  if (a.out !== c.out || a.hits === c.hits) continue
  n.differ++
  if (a.total > c.total) n.repairedHigher++; else if (a.total < c.total) n.repairedLower++; else n.sameTotalOtherKinds++
  const m = markers(a.out)
  if (a.total > m) n.repairedOverMarkers++
  if (c.total > m) n.newOverMarkers++
  if (a.total < m) n.repairedUnderMarkers++
  if (c.total < m) n.newUnderMarkers++
  n.maxExcess = Math.max(n.maxExcess, a.total - m)
  if (a.total > m && (!shortest || t.length < shortest.len)) shortest = { len: t.length, text: JSON.stringify(t.split(B).join("<B>").split(b64(v)).join("<b>").split(v).join("<v>").split(w).join("<w>")) + " markers " + m + " repaired " + a.hits + " NEW " + c.hits + " BEFORE " + d.hits + " sameAsBeforeText " + (a.out === d.out) }
}
console.log(JSON.stringify(n))
console.log("shortest over-count:", shortest?.text)
