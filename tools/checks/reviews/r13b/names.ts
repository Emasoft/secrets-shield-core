// Q2: names generated from every alternative of the name patterns that redactJsonLine reads; redactDeep must hide what redactJsonLine hides.
import { NEW, OLD, NOA, rng, tools } from './lib'
const r = rng(5), { pick, int, chars } = tools(r), end = Date.now() + 50000
const words = 'secret secrets token password passwd passphrase pwd pass api_key api-key apikey apiKey APIKEY private_key privatekey access_key accesskey access_token accesstoken auth_key auth_token authtoken client_secret clientsecret secret_key credential credentials signing_key signingkey encryption_key encryptionkey session_key sessionkey master_key masterkey storage_key storagekey account_key accountkey key session sessionid sessid sessionId SSHPASS REDISCLI_AUTH aws_secret_access_key secretaccesskey secret_access_key SecretAccessKey SessionToken AccountKey SharedAccessKey AccessKey Pwd _authToken //registry.example/:_authToken :_authToken _gitlab_session _gitlab_session_ab12 Authorization Proxy-Authorization authorization Cookie Set-Cookie cookie phpsessid jsessionid X-Amz-Signature signature sig value defaultvalue name Bearer Basic token-- --password -p curl machine default config-set-password bearer mysqlpassword newpasswd'.split(' ')
const values = [['Zq7k', 'P2mX9', 'vLt4'].join(''), ['9f3a7c1e5b2d8f60', 'a4c7e913d6b8f205'].join(''), 'Wb9' + chars('ABCDEFGHabcdefgh23456789', 37), 'Kc7' + chars('ABCDEFGHabcdefgh23456789', 109), 'Bearer ' + ['Zq7k', 'P2mX9', 'vLt4'].join(''), 'Basic ' + ['Zq7k', 'P2mX9', 'vLt4', 'aa11'].join(''), 'cell-' + ['9f3a7c1e5b2d8f60', 'a4c7e913d6b8f205'].join(''), 'a=1; session=' + ['9f3a7c1e5b2d8f60', 'a4c7e913d6b8f205'].join('') + '; b=2', 'letmeinplease', 'hunter2!', 'x "' + 'Zq7kP2mX9vL' + '"', '/abs/Zq7kP2mX9vL', 'me:Zq7kP2mX9vL']
const cased = (w: string) => pick([w, w.toUpperCase(), w.toLowerCase(), w[0]!.toUpperCase() + w.slice(1), w.replace(/[_-](.)/g, (_, c) => c.toUpperCase()), [...w].map(c => r() < 0.3 ? c.toUpperCase() : c).join('')])
const seps = ['_', '-', '.', '', ' ', '/', ':'], outer = ['db', 'x', 'X', 'my', 'APP', 'v2', 'old', 'json', 'value', 'ts', 'é', 'K', '1']
let n = 0, hidden = 0; const gaps = new Map<string, string>(), over = new Map<string, string>()
const one = (name: string, v: string) => { n++
  const doc = Object.fromEntries([[name, v]]); let line: string
  try { line = String(Object.values(JSON.parse(NEW.redactJsonLine(JSON.stringify(doc)).text))[0]) } catch { gaps.set('THROW ' + name, ''); return }
  const deep = String(Object.values(NEW.redactDeep(doc).value)[0])
  if (line !== v) hidden++
  if (deep !== line) { const m = (deep === v ? gaps : over); m.set(name, `${values.indexOf(v)} old=${String(Object.values(OLD.redactDeep(doc).value)[0]) === v}`) } }
for (const w of words) for (const c of [w, w.toUpperCase(), w.toLowerCase()]) for (const v of values) one(c, v)
while (Date.now() < end) one((r() < 0.6 ? pick(outer) + pick(seps) : '') + cased(pick(words)) + (r() < 0.4 ? pick(seps) + pick(outer) : '') + (r() < 0.1 ? pick(['=', ':', '="', " = '", ': {']) : ''), pick(values))
console.log('objects', n, 'hidden by line', hidden, 'gaps', gaps.size, [...gaps].slice(0, 40), 'other differences', over.size, [...over].slice(0, 40))
