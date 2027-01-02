// (a) ordinary text: list each that NEW changes and BEFORE does not, or changes differently.
import { N, B, V5, V4, val, b64, hide, show, rnd, P, T, S } from "./lib.ts"

const bs = "\\"
const hx = (n: number) => rnd(n).toLowerCase()
const url = hide(b64("http://example.com/cb"))
const auth = hide(b64("basic:none"))
const cfg = hide(b64("scope:read write"))
const w = (s: string) => s

const cases: [string, string][] = [
  ["gha secrets block with id/src", `      with:\n        ${S}s: |\n          id=npmrc,src=.npmrc\n`],
  ["gha secrets block with env ref", `        ${S}s: |\n          NPM_${T.toUpperCase()}=\${{ ${S}s.NPM }}\n`],
  ["gha secrets block key=value", `        ${S}s: |\n          GIT_AUTH_${T.toUpperCase()}\n`],
  ["gha secret-files block", `        ${S}-files: |\n          npmrc=./config/.npmrc\n`],
  ["gha secret-envs block", `        ${S}-envs: |\n          github_${T}=GITHUB_${T.toUpperCase()}\n`],
  ["gha secrets inherit path", `        ${S}s: |\n          secret/data/ci/npm\n`],
  ["gha vault path with pipe", `        ${S}s: |\n          kv/data/ci/aws#accessKey\n`],
  ["cloud build secret ref", `  ${T}: |\n    projects/acme-42/${S}s/npm/versions/latest\n`],
  ["helm template include", `  ${P}: |\n    {{-\tinclude"chart.pw".}}\n`],
  ["helm template value", `  ${P}: |\n    {{.Values.auth.${P}}}\n`],
  ["helm template b64enc", `  ${P}: |-\n    {{.Values.db.pw|b64enc|quote}}\n`],
  ["ansible jinja", `    db_${P}: >-\n      {{lookup('env','DB_PW')}}\n`],
  ["ansible jinja spaced", `    db_${P}: >-\n      {{ vault_db_pw }}\n`],
  ["shell env ref", `  ${P}: |\n    \${DB_PW}\n`],
  ["cmd substitution", `  ${P}: |\n    $(cat /run/secrets/db)\n`],
  ["angle placeholder", `  ${P}: |\n    <your-${P}>\n`],
  ["changeme", `  ${P}: |\n    changeme\n`],
  ["file path in block", `  ${P}: |\n    /run/secrets/db_pw\n`],
  ["prompt block", `  ${P}: >\n    Enter your ${P} here\n`],
  ["one word description", `  ${P}: >\n    Required.\n`],
  ["credentials block file", `  credentials: |\n    ~/.aws/credentials\n`],
  ["secrets yaml list head", `${S}s: |\n  apiVersion:v1\n`],
  ["pwd block dir", `  pwd: |\n    /var/lib/data\n`],
  ["pass block test", `  pass: |\n    exit_code==0\n`],
  ["secret block k8s name", `  ${S}: |\n    my-app-db-credentials\n`],
  ["token block expr", `  ${T}: |\n    \${{ github.${T} }}\n`],
  ["token regex", `  ${T}: |\n    [A-Z_]+\n`],
  ["openapi auth enum", `{"au` + `th": "required"}`],
  ["openapi auth word", `{"au` + `th": "oauth2Bearer"}`],
  ["json auth b64 url", `{"au` + `th": "${url}"}`],
  ["json auth b64 basic:none", `{"au` + `th": "${auth}"}`],
  ["json auth b64 scope", `{"au` + `th": "${cfg}"}`],
  ["log four colons", `worker:1:INFO:main:Started!ok`],
  ["log four colons port", `redis:6379:INFO:main:Ready...`],
  ["log pg port", `db:5432:LOG:statement:checkpoint`],
  ["log pg port 2", `postgres:5432:FATAL:auth:peer-failed`],
  ["log pool", `pgbouncer:6432:stats:total:requests=1200`],
  ["grep -n output", `config.py:6432:class:Meta:abstract=True`],
  ["grep -n css", `style.css:15432:a:hover:outline=none`],
  ["grep -n yaml", `values.yaml:5432:image:tag:v1.2.3-alpine`],
  ["grep -n ruby", `user.rb:5432:def:self:find_by_email`],
  ["ctags like", `Main.java:1203:public:static:VoidMain2xX`],
  ["compiler line", `main.go:12:undefined:Foo:DidYouMeanBar2`],
  ["cargo like", `Lib.rs:44:warning:unused:ImportFromStd2018`],
  ["maven coord", `org.apache:commons-lang3:jar:compile:Deps3xA`],
  ["urn in quotes", `{"id":"urn:1:isbn:book:Vol2EditionABcd"}`],
  ["redis key in quotes", `GET "user:1001:profile:cache:V2hashAbCdEf"`],
  ["redis key strong", `key = 'session:42:user:data:Shard7NodeAbc'`],
  ["ipv6", `fe80:1234:abcd:ef01:2345:6789:abcd:ef01`],
  ["ipv6 bracket port", `[2001:db8::1]:5432`],
  ["mac", `aa:bb:cc:dd:ee:ff`],
  ["time", `12:34:56:789012`],
  ["timecode frames", `01:02:03:04:05`],
  ["windows path", `C:\\Users\\dev\\_auth\\config`],
  ["docker run -p", `docker run -p 127.0.0.1:5432:5432 postgres:16`],
  ["compose ports", `  - "0.0.0.0:6432:6432/tcp"`],
  ["cron", `*/5 * * * * /usr/bin/backup --to s3:bucket:5432`],
  ["cron stars", `*:*:*:*:*`],
  ["css pseudo", `.a:5432:hover::before{content:"x"}`],
  ["python _password", `self._${P} = hash_${P}(raw)`],
  ["python _password bare", `_${P} = make_random_pw`],
  ["python import", `from .util import _auth, _${P}`],
  ["python call", `    _auth authenticate_user_now`],
  ["ruby attr", `attr_writer :_${P}`],
  ["go", `_auth = NewAuthenticator`],
  ["shell zsh completion", `_auth  _approve  _normal`],
  ["makefile target", `_auth = configuration`],
  ["python ident b64ish", `_auth = ${url}`],
  ["key head doc", `grep -q '^LS0tLS1CRUdJTiBQUklWQVRFIEtFW' "$f" && echo key`],
  ["key head in jq", `startswith("LS0tLS1CRUdJTiBSU0EgUFJJVkFURSBLRV")`],
  ["nested configmap", `data:\n  ci.yaml: |\n    jobs:\n`],
  ["tfvars", `db_name: |\n  production\n`],
  ["secrets pull list", `  ${S}s: >\n    regcred,otherReg\n`],
  ["password rule doc", `  ${P}: |\n    minLength=8,maxLength=64\n`],
  ["token format", `  ${T}: |\n    Bearer\n`],
  ["api key header name", `  api_key: |\n    X-Api-Key\n`],
  ["private_key heredoc", `  private_key: |\n    -----BEGIN-PLACEHOLDER-----\n`],
  ["secret sops", `  ${S}: |\n    ENC[AES256_GCM,data:abc,type:str]\n`],
  ["pgpass doc", `# host:port:database:username:${P}\n`],
  ["pgpass template", `localhost:5432:mydb:myuser:your_${P}\n`],
  ["pgpass template 2", `localhost:5432:mydb:myuser:mypassword\n`],
  ["pgpass template 3", `hostname:5432:database:username:PASSWORD\n`],
]

// control: a planted difference must be seen
const planted = "db.example.com:5432:app:admin:" + val()
console.log("CONTROL planted differs:", N.redact(planted).text !== B.redact(planted).text)

console.log("cases", cases.length)
let n = 0
for (const [name, text] of cases) {
  const a = N.redact(text).text
  const b = B.redact(text).text
  const a2 = N.redactText(text).text
  const b2 = B.redactText(text).text
  if (a === b && a2 === b2) continue
  n++
  const v5 = V5.redact(text).text === text ? "same" : "changed"
  const v4 = V4.redact(text).text === text ? "same" : "changed"
  console.log(`CHANGED ${name}\n  in  ${show(text)}\n  NEW ${show(a)}\n  BEF ${show(b)}  V050=${v5} V040=${v4}`)
}
console.log("changed", n)
