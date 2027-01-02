// The 26 forms of secrets-shield-core#110, each with a strong and a weak made-up password: OLD=<folder of an older version> bun tools/checks/0.6.0/credential-forms.ts. V is visible, a dot is hidden.
const V:any={old:await import(process.env.OLD+"/core/patterns.ts"),next:await import("../../../core/patterns.ts")}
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
console.log("s=strong w=weak; V=visible .=hidden;",Object.keys(V).join(" "))
for(const [n,f] of F)console.log(n.padEnd(28),Object.keys(V).map(k=>[strong,weak].map(v=>{const [t,s]=f(v);return V[k].redact(t).text.includes(s)?"V":"."}).join("")).join("  "), "| text/json next:",[strong,weak].map(v=>{const [t,s]=f(v);return V.next.redactText(JSON.stringify({c:t})).text.includes(JSON.stringify(s).slice(1,-1))?"V":"."}).join(""))
