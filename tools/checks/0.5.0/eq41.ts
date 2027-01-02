const A = await import(process.env.OLD + '/core/patterns.ts'), B = await import(process.argv[2] + '/core/patterns.ts')
let s = Number(process.argv[3]) * 7919 + 17; const r = (n: number) => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s % n }
const v = 'Zq7Lm4' + 'Rt9Wx2kVb8', P = ["'", '"', '`', ' ', '\t', '#', '//', ' # ', ',', ';', 'z', '\u2028', '\u2029', '\n', '\r\n', '\\', '\\"', '=', ': ', 'token: string = ', "export API_KEY='", 'password=', '\nsecret: "', 'const token=', v, v + 'x', '{"password": "', '"}', "curl -b '", 'curl -b "', 'a=', 'https://u:', '@h', '\x1b[0m']
let n = 0, d = 0; const end = process.cpuUsage().user + 40e6
while (process.cpuUsage().user < end) { let t = ''; for (let i = 1 + r(22); i > 0; i--) t += P[r(P.length)]; n++; for (const f of ['redact', 'redactText']) if (JSON.stringify(A[f](t)) !== JSON.stringify(B[f](t))) { d++; if (d < 4) console.log(f, JSON.stringify(t)) } }
console.log('texts', n, 'differ', d)
