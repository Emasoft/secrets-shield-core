import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, test } from 'claude-code/testing'

// WHY this file exists (secrets-shield-core release 0.2.1): the bridge was bun-only (Bun.stdin, Bun.write). It now reads process.stdin and writes process.stdout, and `bun build --target=node` makes a file plain node runs. The tests run the source under bun and the built file under node on the same input and compare the bytes, so a Bun-only API coming back, or a change in the protocol, turns them red.
const BRIDGE = join(import.meta.dir, '..', 'redact_bridge.ts')
const token = ['gh', 'p_', 'A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8'].join('')
const password = ['Qz7Lm2Kd', 'Xc9Rt4Wb'].join('')
const hex = '7c1e9a4f'.repeat(5)

async function run(command: string[], input: string): Promise<{ code: number; out: string }> {
  const child = Bun.spawn(command, { stdin: new Blob([input]), stdout: 'pipe', stderr: 'pipe', env: { PATH: process.env.PATH } })
  const out = await new Response(child.stdout).text()
  return { code: await child.exited, out }
}

const requests = [
  JSON.stringify({ t: `see ${token} here` }),
  JSON.stringify({ op: 'home', t: '/Users/someone/proj', homes: ['/Users/someone'] }),
  JSON.stringify({ op: 'both', t: `${token} /Users/someone/x`, homes: ['/Users/someone'] }),
  JSON.stringify({ op: 'jsonl', t: JSON.stringify({ k: `tok ${token}` }), homes: [] }),
  JSON.stringify({ op: 'all', t: `${token}`, homes: [], passes: ['secrets'] }),
  JSON.stringify({ op: 'ansi', t: `\u001b[31m${token}\u001b[0m` }),
  // The tool contexts and the opt-in pass of 0.5.0, so the node build is run on them too.
  JSON.stringify({ op: 'jsonl', t: JSON.stringify({ c: `curl -s https://h.example/docker -u admin:${password}` }), homes: [] }),
  JSON.stringify({ op: 'jsonl', t: JSON.stringify({ c: `git show ${hex}; deploy-tool ${hex}` }), homes: [], unlabeled: true }),
]

describe('redact_bridge: the same bytes under bun and, built, under node', () => {
  const dir = mkdtempSync(join(tmpdir(), 'bridge-'))
  const built = join(dir, 'redact_bridge.mjs')
  test('the source answers each op in order, hides the token and exits 0', async () => {
    const done = await run(['bun', BRIDGE], requests.join('\n') + '\n')
    expect(done.code).toBe(0)
    const lines = done.out.trimEnd().split('\n')
    expect(lines.length).toBe(requests.length)
    expect(done.out.includes(token)).toBe(false)
    expect(JSON.parse(lines[0] ?? '{}').h).toEqual({ 'github-token': 1 })
    expect(done.out.includes(password)).toBe(false)
    expect(JSON.parse(lines[6] ?? '{}').h).toEqual({ assignment: 1 })
    expect(JSON.parse(lines[7] ?? '{}')).toEqual({ t: JSON.stringify({ c: `git show ${hex}; deploy-tool [JANITOR-REDACTED:unlabeled-token]` }), h: { 'unlabeled-token': 1 } })
    expect(JSON.parse(lines[5] ?? '{}')).toEqual({ t: `\u001b[31m${'*'.repeat(token.length)}\u001b[0m`, h: { 'github-token': 1 } })
  })
  test('the last line needs no final newline, and a bad line gives one fixed error line and exit 2', async () => {
    const noNewline = await run(['bun', BRIDGE], requests[0] ?? '')
    expect(noNewline.code).toBe(0)
    expect(noNewline.out.trimEnd().split('\n').length).toBe(1)
    const bad = await run(['bun', BRIDGE], `${requests[0]}\nnot json\n${requests[1]}\n`)
    expect(bad.code).toBe(2)
    expect(bad.out.trimEnd().split('\n').pop()).toBe('{"error":"request line is not valid JSON"}')
  })
  test('a card number stored as a JSON number is hidden by the cards pass and the line stays JSON, also in a document carried as a string', async () => {
    const card = ['41111111', '11111111'].join('')
    const plain = { id: 1234567890123, ratio: -1.5e-7, list: [1, 2], note: `n ${card.slice(0, 8)}` }
    const line = (passes: string[], value: string): string => JSON.stringify({ op: 'jsonl', t: value, homes: [], passes })
    const inner = `{"card":${card},"n":2}`
    const done = await run(['bun', BRIDGE], [line(['cards'], `{"card":${card},"n":[7,${card}]}`), line(['cards'], JSON.stringify({ body: inner })), line(['cards'], JSON.stringify(plain)), line(['email'], `{"card":${card}}`)].join('\n') + '\n')
    expect(done.code).toBe(0)
    const [direct, nested, same, off] = done.out.trimEnd().split('\n').map((l) => JSON.parse(l) as { t: string; h: Record<string, number> })
    const hidden = '[JANITOR-REDACTED:payment-card]'
    expect([JSON.parse(direct!.t), direct!.h]).toEqual([{ card: hidden, n: [7, hidden] }, { 'payment-card': 2 }])
    expect([JSON.parse(JSON.parse(nested!.t).body), nested!.h]).toEqual([{ card: hidden, n: 2 }, { 'payment-card': 1 }])
    expect(same).toEqual({ t: JSON.stringify(plain), h: {} })
    expect(off).toEqual({ t: `{"card":${card}}`, h: {} })
  })
  test('a reader that goes away gives exit 3, not 0', { timeoutMs: 60000 }, async () => {
    const built2 = join(mkdtempSync(join(tmpdir(), 'bridge-')), 'redact_bridge.mjs')
    expect((await run(['bun', 'build', BRIDGE, '--target=node', '--format=esm', '--outfile', built2], '')).code).toBe(0)
    // WHY a shell: it closes the reading end before the bridge writes. bun reports a reader that leaves in the middle of a write as success, so only this case can be tested under both.
    for (const command of [`bun '${BRIDGE}'`, `node '${built2}'`]) {
      const done = await run(['bash', '-c', `(sleep 1; echo '{"t":"a b"}') | ${command} | (exec 0<&-; sleep 3); exit \${PIPESTATUS[1]}`], '')
      expect([command.slice(0, 4), done.code]).toEqual([command.slice(0, 4), 3])
    }
  })
  test('the file built with --target=node gives the same bytes under node', { timeoutMs: 60000 }, async () => {
    // WHY a failure and not an early return: a machine with no node would report this leg as passed without running it.
    expect(Bun.which('node') !== null).toBe(true)
    try {
      const build = await run(['bun', 'build', BRIDGE, '--target=node', '--format=esm', '--outfile', built], '')
      expect(build.code).toBe(0)
      // Node 20 and 22 refuse a group with flags of its own, `(?i:...)`, when they parse the file (secrets-shield-core#41).
      const scopedFlags = /\(\?(?:[ims]+(?:-[ims]*)?|-[ims]+):/
      expect(scopedFlags.test('/(?' + 'i:a)/')).toBe(true)
      expect(scopedFlags.exec(await Bun.file(built).text())?.[0]).toBeUndefined()
      const input = requests.join('\n') + '\n'
      const viaBun = await run(['bun', BRIDGE], input)
      const viaNode = await run(['node', built], input)
      expect(viaNode.code).toBe(0)
      expect(viaNode.out).toBe(viaBun.out)
      // SSC_OLD_NODE: the path of an older node, for the run before a release.
      if (process.env.SSC_OLD_NODE) expect(await run([process.env.SSC_OLD_NODE, built], input)).toEqual(viaNode)
      const bad = `${requests[0]}\nnot json\n`
      expect(await run(['node', built], bad)).toEqual(await run(['bun', BRIDGE], bad))
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
  test('passes ["secrets"] on jsonl hides the token and keeps the path', async () => {
    const done = await run(['bun', BRIDGE], JSON.stringify({ op: 'jsonl', t: `see ${token} /Users/someone/x`, homes: [], passes: ['secrets'] }))
    expect(done.code).toBe(0)
    const res = JSON.parse(done.out.trimEnd())
    expect(res.t.includes(token)).toBe(false)
    expect(res.t).toContain('/Users/someone/x')
  })
  test('passes ["home"] on jsonl still hides the token and rewrites the path', async () => {
    const done = await run(['bun', BRIDGE], JSON.stringify({ op: 'jsonl', t: `see ${token} /Users/someone/x`, homes: ['/Users/someone'], passes: ['home'] }))
    expect(done.code).toBe(0)
    const res = JSON.parse(done.out.trimEnd())
    expect(res.t.includes(token)).toBe(false)
    expect(res.t.includes('/Users/someone')).toBe(false)
  })
  test('passes ["secrets"] on jsonl hides a password value of a JSON line', async () => {
    const secretWord = ['horse', '42', 'battery'].join('')
    const done = await run(['bun', BRIDGE], JSON.stringify({ op: 'jsonl', t: JSON.stringify({ password: secretWord }), homes: [], passes: ['secrets'] }))
    expect(done.code).toBe(0)
    const res = JSON.parse(done.out.trimEnd())
    expect(res.t.includes(secretWord)).toBe(false)
    expect(JSON.parse(res.t).password).not.toBe(secretWord)
  })
  test('passes ["secrets", "home"] on jsonl gives the same t and h as no passes', async () => {
    const t = JSON.stringify({ k: `tok ${token}`, p: '/Users/someone/x' })
    const plain = await run(['bun', BRIDGE], JSON.stringify({ op: 'jsonl', t, homes: ['/Users/someone'] }))
    const passed = await run(['bun', BRIDGE], JSON.stringify({ op: 'jsonl', t, homes: ['/Users/someone'], passes: ['secrets', 'home'] }))
    expect(passed.code).toBe(0)
    expect(JSON.parse(passed.out.trimEnd()).t).toBe(JSON.parse(plain.out.trimEnd()).t)
    expect(JSON.parse(passed.out.trimEnd()).h).toEqual(JSON.parse(plain.out.trimEnd()).h)
  })
  test('passes [] on jsonl gives exit 2 and one fixed error line', async () => {
    const done = await run(['bun', BRIDGE], JSON.stringify({ op: 'jsonl', t: `see ${token}`, homes: [], passes: [] }))
    expect(done.code).toBe(2)
    expect(done.out.trimEnd()).toBe('{"error":"passes is not a non-empty array of passes"}')
  })
  test('passes ["secrets"] on jsonl hides the token in text that is not JSON', async () => {
    const done = await run(['bun', BRIDGE], JSON.stringify({ op: 'jsonl', t: `see ${token} here`, homes: [], passes: ['secrets'] }))
    expect(done.code).toBe(0)
    expect(JSON.parse(done.out.trimEnd()).t.includes(token)).toBe(false)
  })
  test('passes ["cards", "email"] on jsonl hides a card and an address inside a JSON line', async () => {
    const card = ['4111', '1111', '1111', '1111'].join('')
    const address = ['jane.doe', '@', 'acmecorp', '.io'].join('')
    const t = JSON.stringify({ c: `card ${card}`, e: `mail ${address}` })
    const done = await run(['bun', BRIDGE], JSON.stringify({ op: 'jsonl', t, homes: [], passes: ['cards', 'email'] }))
    expect(done.code).toBe(0)
    const res = JSON.parse(done.out.trimEnd())
    expect(res.t.includes(card)).toBe(false)
    expect(res.t.includes(address)).toBe(false)
    expect(() => JSON.parse(res.t)).not.toThrow()
    expect(res.h).toEqual({ 'payment-card': 1, email: 1 })
  })
})

// secrets-shield-core#23
describe('op files: which paths name a file that usually holds secrets', () => {
  test('one answer per path, in order, and the next request is still answered', async () => {
    const paths = ['/w/.env', '/w/.env.example', '/w/src/a.ts', '/h/.ssh/id_ed25519', '/h/.aws/credentials', '']
    const done = await run(['bun', BRIDGE], [JSON.stringify({ op: 'files', paths }), JSON.stringify({ op: 'files', paths: [] }), JSON.stringify({ t: 'x' })].join('\n') + '\n')
    expect(done.code).toBe(0)
    expect(done.out.trimEnd().split('\n').map(line => JSON.parse(line) as unknown)).toEqual([{ files: [true, false, false, true, true, false] }, { files: [] }, { t: 'x', h: {} }])
  })
  test('a path written in a longer way is the same file', async () => {
    const paths = ['/h/.ssh//work_key', '/h/.aws//config', '/h/.kube/./config', '/h/.aws/x/../credentials', '/h/.aws/x/../config', '/h/.docker/config.json/', 'C:\\Users\\u\\.ssh\\\\work_key', '/h/.ssh/../notes', '/h/.ssh//known_hosts', '../a.ts', '/']
    const done = await run(['bun', BRIDGE], JSON.stringify({ op: 'files', paths }) + '\n')
    expect(JSON.parse(done.out)).toEqual({ files: [true, true, true, true, true, true, true, false, false, false, false] })
  })
  test('paths that are no array of strings are refused', async () => {
    for (const paths of [undefined, 'x', [1], null, ['a', null]]) {
      const done = await run(['bun', BRIDGE], JSON.stringify({ op: 'files', paths }) + '\n')
      expect([done.code, done.out]).toEqual([2, '{"error":"paths is not an array of strings"}\n'])
    }
  })
})
