const V = process.argv[2]!
const P = await import(`${V}/core/patterns.ts`), G = await import(`${V}/core/git-hash.ts`), L = await import(`${V}/core/pipeline.ts`)
const { redact, redactText, redactJsonLine, redactDeep, isSecretFile } = P
let bad = 0, n = 0
const hid = (t: string, v: string, f = (x: string) => redact(x).text) => !f(t).includes(v)
const is = (issue: number, what: string, got: unknown, want: unknown) => { n++; if (JSON.stringify(got) !== JSON.stringify(want)) { bad++; console.log('DIFFERS', issue, what, 'got', got) } }
const v3 = 'q' + 'Z7', pw = 'Tz6' + 'Wv1Kc9Bn'
// 7
for (const c of [`sshpass -p ${v3} ssh h`, `docker login -u u -p ${v3} r`, `curl -u joe:${v3} https://h`, `openssl enc -k ${v3} -in f`, `openssl rsa -pass pass:${v3} -in f`, `mysql -u root -p${v3} db`, `machine h login joe password ${v3}`]) is(7, c.slice(0, 16), hid(c, v3), true)
is(7, 'config set long', hid(`npm config set api_token ${pw}`, pw), true)
is(7, 'config set short word stays', redact('npm config set api_token hello').text.includes('hello'), true)
is(7, 'weak word stays', redact('password=short' + 'password').hits, {})
is(7, 'url query', hid(`https://h/?token=${pw}`, pw), true)
const hex = '0a1b2c3d'.repeat(4) + 'ffee'.repeat(4)
is(7, 'unlabeled off', L.redactAll(`x ${hex} y`, []).text.includes(hex), true)
is(7, 'unlabeled on', L.redactAll(`x ${hex} y`, [], undefined, { secrets: { unlabeled: true } }).text.includes(hex), false)
const pretty = JSON.stringify({ a: `x\npassword=${pw}` }, null, 2)
for (const [k, f] of Object.entries({ redactText: (t: string) => redactText(t).text, redact: (t: string) => redact(t).text, all: (t: string) => L.redactAll(t, []).text })) is(7, 'pretty JSON behind written line end stays ' + k, f(pretty).includes(pw), true)
is(7, 'redactDeep of a string with pretty JSON stays', JSON.stringify(redactDeep(pretty)).includes(pw), true)
is(7, 'whole line JSON hidden', redactText(JSON.stringify({ a: `x\npassword=${pw}` })).text.includes(pw), false)
for (const c of ['$', '%', '{', '<']) is(7, 'starts with ' + c, redact(`sshpass -p '${c}${pw}' ssh h`).text.includes(pw), true)
is(7, 'list', redact(`["sshpass", "-p", "${v3}", "ssh"]`).text.includes(v3), true)
// 16
for (const x of ['1_000_000', '86_400', '0.000001', '60*1000', '█'.repeat(6) + '░'.repeat(4), '▁▂▃▄▅▆▇█']) is(16, x + ' left', redact(`token=${x}`).hits, {})
for (const x of ['1_234_567', '60*60*24*1000', '⠋⠙⠹⠸⠼⠴⠦⠧'.repeat(2), '1234-5678', '12345678']) is(16, x + ' hidden', Object.keys(redact(`token=${x}`).hits).length > 0, true)
for (const x of ['1_000_000', '86_400']) { is(16, x + ' quoted hidden', redact(`token="${x}"`).hits, { assignment: 1 }); is(16, x + ' pair hidden', redact(`{"token": "${x}"}`).hits, { assignment: 1 }) }
is(16, 'braille of 8 stays without quotes', redact('token=⠋⠙⠹⠸⠼⠴⠦⠧').hits, {}); is(16, 'braille of 3 in quotes', redact('token="⠋⠙⠹"').hits, { assignment: 1 })
// 17
const half = 'Ab3d' + '*'.repeat(16)
is(17, 'masked left', redact(`token=${half}`).hits, {}); is(17, 'masked tool left', redact(`sshpass -p ${half} ssh h`).hits, {})
for (const t of ['tok' + 'en="[REDACTED]"', JSON.stringify({ a: 'tok' + 'en="[REDACTED]"' }), 'x = "{\\"tok' + 'en\\": \\"[REDACTED]\\"}"']) is(17, t, redact(t).hits, {})
for (const e of ['...', '…']) is(17, 'cut key ' + e, Object.keys(redact(`api_key=Ab3dEf9h${e}`).hits).length > 0, true)
is(17, 'x body', Object.keys(redact('t ' + 'gh' + 'p_' + 'x'.repeat(36)).hits).length, 1)
is(17, 'piece of 6', Object.keys(redact(`token=${'Ab3dE9' + '*'.repeat(16)}`).hits).length, 1)
is(17, 'placeholder piece', redact(`token=${'changeme' + '*'.repeat(16)}`).hits, {})
// 19
const id = 'a1b2c3d4e5'.repeat(4)
is(19, 'git show', G.isGitHash(id, 'git show '), true); is(19, 'commit', G.isGitHash(id, 'commit '), true); is(19, 'alone', G.isGitHash(id, ''), false); is(19, 'token', G.isGitHash(id, 'token='), false)
is(19, '64', G.isGitHash(id + 'a1b2c3d4'.repeat(3), 'commit '), true); is(19, 'upper', G.isGitHash(id.toUpperCase(), 'commit '), false); is(19, 'redact leaves', redact(`see ${id}`).hits, {})
// 23
is(23, 'files', ['/h/.ssh/id_rsa', '/h/a/readme.md', '/h//.ssh/x/../id_rsa', '/h/./.ssh/id_rsa'].map(x => isSecretFile(x)), [true, false, true, true])
// 24
const cur = btoa('{"offset":100,"k":1}').replace(/=+$/, '')
for (const k of ['NEXT_TOKEN', 'PAGE_TOKEN', 'nextPageToken', 'prev_token', 'continuation_token', 'LIST_NEXT_TOKEN']) { is(24, k, redact(`${k}=${cur}`).hits, {}); is(24, k + ' random', Object.keys(redact(`${k}=${pw}x9Qm4Rt7Yb`).hits).length, 1) }
is(24, 'colon', Object.keys(redact(`NEXT_TOKEN=${btoa('{"a":"u:p"}').replace(/=+$/, '')}`).hits).length, 1)
is(24, 'other name', Object.keys(redact(`API_TOKEN=${cur}`).hits).length, 1)
// 25
const words = ['fail', 'failed', 'pass', 'passed', 'skip', 'skipped', 'ok', 'error']
for (const w of [...words, ...words.map(x => x.toUpperCase()), 'string', 'number', 'boolean', 'integer', 'object', 'array']) for (const t of [`token="${w}"`, `{"token": "${w}"}`, `x --token "${w}"`, `f("token", "${w}")`, `pass = c ? "${w}" : "x"`]) is(25, t, redact(t).hits, {})
is(25, 'tool', Object.keys(redact('sshpass -p PASS ssh h').hits).length, 1); is(25, 'cookie', Object.keys(redact('Cookie: session=PASS').hits).length, 1); is(25, 'xml', Object.keys(redact('<pass' + 'word>PASSED</password>').hits).length, 1); is(25, 'conn', Object.keys(redact('Server=h;User Id=u;Pass' + 'word=PASS;Database=d').hits).length, 1)
is(25, 'Mixed case hidden', Object.keys(redact('token="Pass"').hits).length, 1)
// 28
for (const k of [10000, 40000, 80000]) { const t0 = performance.now(); redact(`a='${' '.repeat(k)}z`); console.log('28', k, Math.round(performance.now() - t0), 'ms') }
console.log(n, 'statements,', bad, 'differ')
