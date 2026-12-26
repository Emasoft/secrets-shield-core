// Real-bun tests of the release of a false positive (TRDD-Q1TE8HH4, issue 19): real files, the real scan --redact and the real CLI in child processes, a real SQLite vault, no mock.
// Every secret below is an obviously fake string assembled from fragments at run time. Everything lives in one fresh folder under the system temp folder, and every vault is named by SECRETS_SHIELD_VAULT_DIR inside it: the real vault is never opened.

import { createHash } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { buildKnownIndex, redactKnown } from '../../core/known.ts'
import { chmodSync, existsSync, linkSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Database } from 'bun:sqlite'
import { dropReleased, type Plan } from '../redact.ts'
import { forgetRelease, listReleases, releaseFalsePositive, ReleaseError, type ReleaseOptions, type ReleaseResult } from '../release.ts'
import { openVault, VAULT_DIR_ENV, VaultError, type Vault } from '../vault.ts'

const SCAN_TS = join(import.meta.dir, '..', 'scan.ts')
const RELEASE_TS = join(import.meta.dir, '..', 'release.ts')
const RESTORE_TS = join(import.meta.dir, '..', 'restore.ts')
const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000'
// WHY so long: each test starts several bun processes, and the host can be busy.
const SLOW = 300_000

const ghToken = (seed: string): string => 'gh' + 'p_' + seed.repeat(12).slice(0, 36)
const FALSE_POSITIVE = ghToken('aB3dE5gH7jK9')
const OTHER_SECRET = ghToken('Zy8xW6vU4tS2')

let base: string
let root: string

const at = (name: string): string => join(root, name)
const read = (name: string): string => readFileSync(at(name), 'utf8')
const childEnv = (): Record<string, string | undefined> => ({ PATH: process.env.PATH, TMPDIR: process.env.TMPDIR, HOME: base, [VAULT_DIR_ENV]: process.env[VAULT_DIR_ENV] })

async function run(script: string, args: string[]): Promise<{ code: number; out: string; err: string }> {
  const child = Bun.spawn(['bun', script, ...args], { cwd: base, env: childEnv(), stdout: 'pipe', stderr: 'pipe' })
  const [out, err] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text()])
  return { code: await child.exited, out, err }
}

/** One scan --redact of the root; min age 0 because the files were just written. */
async function redact(): Promise<{ code: number; summary: Record<string, unknown> }> {
  const done = await run(SCAN_TS, ['--redact', '--min-age-minutes', '0', '--jobs', '1', '--out', join(base, 'findings.jsonl'), root])
  expect(done.err).toBe('')
  return { code: done.code, summary: JSON.parse(done.out.split('\n')[0]) as Record<string, unknown> }
}

function withVault<T>(use: (vault: Vault) => T): T {
  const vault = openVault()
  try {
    return use(vault)
  } finally {
    vault.close()
  }
}

/** The id of the row that holds `value` for a file of the root. */
function idOf(name: string, value: string): string {
  const [id] = withVault((vault) => vault.lookup(at(name), [{ value, type: 'any', encoding: 'raw' }]))
  if (id === null) throw new Error('no vault row for this file')
  return id
}

const hasRow = (id: string): boolean => withVault((vault) => vault.byUuid(id) !== null)

/** Releases and checks on every call that the result does not hold the value. */
async function release(options: ReleaseOptions): Promise<ReleaseResult> {
  const result = await releaseFalsePositive(options)
  expect(JSON.stringify(result)).not.toContain(FALSE_POSITIVE)
  return result
}

beforeEach(() => {
  // The real path: the vault keeps the real path of each file, and the temp folder of macOS is behind a symlink.
  base = realpathSync(mkdtempSync(join(tmpdir(), 'shield-release-test-')))
  root = join(base, 'project')
  mkdirSync(root)
  process.env[VAULT_DIR_ENV] = join(base, 'vault')
})

afterEach(() => {
  delete process.env[VAULT_DIR_ENV]
  // Own scratch folder under the system temp folder, created by beforeEach.
  rmSync(base, { recursive: true, force: true })
})

describe('release of a redacted value', () => {
  test(
    'a dry run counts and changes nothing; a real run restores the file byte for byte, deletes the row, and the next redact keeps the value there and hides it elsewhere',
    async () => {
      const original = `\uFEFF# caf\u00e9\r\nid=${FALSE_POSITIVE}\r\nlog: again ${FALSE_POSITIVE} end\r\n`
      writeFileSync(at('a.env'), original)
      writeFileSync(at('b.env'), `id=${FALSE_POSITIVE}\n`)
      const first = await redact()
      expect(first.code).toBe(0)
      // Without a release the summary has no new key.
      expect(Object.keys(first.summary)).not.toContain('findings_released')
      const redacted = read('a.env')
      const redactedB = read('b.env')
      expect(redacted).not.toContain(FALSE_POSITIVE)
      const id = idOf('a.env', FALSE_POSITIVE)
      const rows = withVault((vault) => vault.list())

      const dry = await release({ id, roots: [root], reason: 'a build id' })
      expect(dry).toEqual({ id, dryRun: true, filesRestored: 1, markersRestored: 2, markersLeft: 0, skipped: {}, releasedPaths: 0, deleted: false, rowKept: 'dry-run', otherIdsWithSameValue: 1 })
      expect(read('a.env')).toBe(redacted)
      expect(withVault((vault) => vault.list())).toEqual(rows)
      expect(await listReleases()).toEqual([])

      const real = await release({ id, roots: [root], dryRun: false, reason: `a build id, ${FALSE_POSITIVE}` })
      expect(real).toEqual({ id, dryRun: false, filesRestored: 1, markersRestored: 2, markersLeft: 0, skipped: {}, releasedPaths: 1, deleted: true, rowKept: null, otherIdsWithSameValue: 1 })
      expect(readFileSync(at('a.env')).equals(Buffer.from(original, 'utf8'))).toBe(true)
      expect(read('b.env')).toBe(redactedB)
      expect(hasRow(id)).toBe(false)
      const releases = await listReleases()
      expect(releases).toHaveLength(1)
      expect(releases[0]).toMatchObject({ origin: at('a.env'), reason: 'a build id, [value]' })
      expect(JSON.stringify(releases)).not.toContain(FALSE_POSITIVE)

      // The released value is the only finding of a.env: nothing to write, and the run is clean.
      writeFileSync(at('c.env'), `id=${FALSE_POSITIVE}\n`)
      const second = await redact()
      expect(second.code).toBe(0)
      expect(second.summary).toMatchObject({ findings_released: 2, findings_not_redacted: 0, residual: 0, files_redacted: 1 })
      expect(read('a.env')).toBe(original)
      expect(read('c.env')).not.toContain(FALSE_POSITIVE)

      // A different secret in the same file is still hidden, and the released value is not vaulted for this file again.
      writeFileSync(at('a.env'), original + `key=${OTHER_SECRET}\n`)
      const third = await redact()
      expect(third.code).toBe(0)
      expect(third.summary).toMatchObject({ findings_released: 2, findings_not_redacted: 0, residual: 0, files_redacted: 1 })
      expect(read('a.env').startsWith(original)).toBe(true)
      expect(read('a.env')).not.toContain(OTHER_SECRET)
      expect(() => idOf('a.env', FALSE_POSITIVE)).toThrow('no vault row for this file')
      expect(hasRow(idOf('a.env', OTHER_SECRET))).toBe(true)

      // Forgotten, the value is hidden again.
      expect(await forgetRelease(releases[0].origin, releases[0].value_sha256)).toBe(true)
      expect(await forgetRelease(releases[0].origin, releases[0].value_sha256)).toBe(false)
      await redact()
      expect(read('a.env')).not.toContain(FALSE_POSITIVE)
    },
    SLOW,
  )

  test(
    'a JSONL file: the released value stays, another secret on the same line is hidden',
    async () => {
      const line = (extra: string): string => JSON.stringify({ msg: `one\n${FALSE_POSITIVE}`, extra }) + '\n'
      writeFileSync(at('log.jsonl'), line('none'))
      await redact()
      expect(read('log.jsonl')).not.toContain(FALSE_POSITIVE)
      const result = await release({ id: idOf('log.jsonl', FALSE_POSITIVE), roots: [at('log.jsonl')], dryRun: false })
      expect(result.deleted).toBe(true)
      expect(read('log.jsonl')).toBe(line('none'))
      writeFileSync(at('log.jsonl'), line(OTHER_SECRET))
      const again = await redact()
      expect(again.code).toBe(0)
      expect(again.summary).toMatchObject({ findings_released: 1, residual: 0, files_redacted: 1 })
      expect(read('log.jsonl')).toContain(FALSE_POSITIVE)
      expect(read('log.jsonl')).not.toContain(OTHER_SECRET)
    },
    SLOW,
  )

  test(
    'a release holds for the exact text that was redacted: after an edit that changes what the rule captures the value is hidden again',
    async () => {
      const name = ['PASS', 'WORD'].join('')
      const value = ['Zq7Lm4', 'Rt9Wx2', 'kVb8'].join('')
      writeFileSync(at('a.env'), `DB_${name}=${value}\n`)
      await redact()
      expect(await release({ id: idOf('a.env', value), roots: [root], dryRun: false })).toMatchObject({ filesRestored: 1, deleted: true })
      expect((await redact()).summary).toMatchObject({ findings_released: 1, files_redacted: 0 })
      expect(read('a.env')).toContain(value)
      writeFileSync(at('a.env'), `DB_${name}=${value}-2\n`)
      expect((await redact()).summary).toMatchObject({ files_redacted: 1 })
      expect(read('a.env')).not.toContain(value)
    },
    SLOW,
  )
})

// These cases need a redacted file and its row only, so they write both by hand instead of running a scan.
describe('what keeps the row', () => {
  const marker = (id: string): string => `[REDACTED-BY-SECRET-SHIELD. Type: github-token. ID: ${id}]`
  const vaulted = (name: string, value: string): string => withVault((vault) => vault.lookupOrInsert(at(name), [{ value, type: 'github-token', encoding: 'raw' }]))[0]

  test('a marker in a file that cannot be written keeps the row; every other copy is restored and released', async () => {
    const id = vaulted('a.env', FALSE_POSITIVE)
    const other = vaulted('a.env', OTHER_SECRET)
    writeFileSync(at('a.env'), `x=${marker(id)} y=${marker(other)}\n`)
    writeFileSync(at('copy.txt'), `z=${marker(id)}\n`)
    writeFileSync(at('linked.txt'), `z=${marker(id)}\n`)
    linkSync(at('linked.txt'), join(base, 'second-name'))
    // A binary file never holds a marker of the redact, so it does not count against the run.
    writeFileSync(at('image.bin'), Buffer.from([0, 1, 2]))
    const partial = await release({ id, roots: [root, at('a.env')], dryRun: false })
    expect(partial).toMatchObject({ filesRestored: 2, markersRestored: 2, skipped: { hardlinked: 1, binary: 1 }, releasedPaths: 2, deleted: false, rowKept: 'files-skipped' })
    expect(hasRow(id)).toBe(true)
    expect(read('linked.txt')).toContain(id)
    expect(read('a.env')).toBe(`x=${FALSE_POSITIVE} y=${marker(other)}\n`)
    expect((await listReleases()).map((entry) => entry.origin).sort()).toEqual([at('a.env'), at('copy.txt')])

    rmSync(join(base, 'second-name'))
    const complete = await release({ id, roots: [root], dryRun: false })
    expect(complete).toMatchObject({ filesRestored: 1, deleted: true, rowKept: null })
    expect(hasRow(id)).toBe(false)
    expect(hasRow(other)).toBe(true)
  })

  test('a root that does not hold the marker, or leaves the origin with its marker, keeps the row', async () => {
    const id = vaulted('a.env', FALSE_POSITIVE)
    writeFileSync(at('a.env'), marker(id))
    const elsewhere = join(base, 'elsewhere')
    mkdirSync(elsewhere)
    writeFileSync(join(elsewhere, 'copy.txt'), marker(id))
    expect(await release({ id, roots: [elsewhere], dryRun: false })).toMatchObject({ filesRestored: 1, deleted: false, rowKept: 'origin-holds-marker' })
    writeFileSync(at('a.env'), 'nothing here\n')
    expect(await release({ id, roots: [root], dryRun: false })).toMatchObject({ filesRestored: 0, deleted: false, rowKept: 'no-marker-found' })
    expect(hasRow(id)).toBe(true)
  })

  // Found by reading the code (TRDD-JUCQD6QL): the walk skips a binary file as one that no redact ever wrote to, and the origin can become one later.
  test(
    'a reader of the vault that is not done keeps the delete unconfirmed; vault.ts delete with the same id finishes it',
    async () => {
      writeFileSync(at('a.env'), `id=${FALSE_POSITIVE}\n`)
      await redact()
      const id = idOf('a.env', FALSE_POSITIVE)
      // What a scan that is still running does: a read transaction, so the log of the database cannot be emptied.
      const reader = new Database(join(process.env[VAULT_DIR_ENV]!, 'vault.db'), { readonly: true })
      reader.run('BEGIN')
      reader.query('SELECT count(*) FROM sqlite_master').get()
      try {
        expect(await release({ id, roots: [root], dryRun: false })).toMatchObject({ filesRestored: 1, releasedPaths: 1, deleted: false, rowKept: 'delete-unconfirmed' })
      } finally {
        reader.run('COMMIT')
        reader.close()
      }
      expect(read('a.env')).toBe(`id=${FALSE_POSITIVE}\n`)
      // The log still holds the page with the value: the second delete is needed.
      expect(readFileSync(join(process.env[VAULT_DIR_ENV]!, 'vault.db-wal')).includes(FALSE_POSITIVE) || readFileSync(join(process.env[VAULT_DIR_ENV]!, 'vault.db')).includes(FALSE_POSITIVE)).toBe(true)
      const again = await run(join(import.meta.dir, '..', 'vault.ts'), ['delete', id])
      expect({ code: again.code, out: again.out, err: again.err }).toEqual({ code: 1, out: 'not found\n', err: '' })
      // The row went with the first delete. The second one empties the log, which still held the page with the value.
      expect(readFileSync(join(process.env[VAULT_DIR_ENV]!, 'vault.db')).includes(FALSE_POSITIVE)).toBe(false)
      expect(existsSync(join(process.env[VAULT_DIR_ENV]!, 'vault.db-wal')) && readFileSync(join(process.env[VAULT_DIR_ENV]!, 'vault.db-wal')).includes(FALSE_POSITIVE)).toBe(false)
      expect(hasRow(id)).toBe(false)
    },
    SLOW,
  )

  test('an origin file that became binary after the redaction keeps the row while it holds the marker', async () => {
    const id = vaulted('a.env', FALSE_POSITIVE)
    writeFileSync(at('copy.txt'), marker(id))
    writeFileSync(at('a.env'), '\0' + marker(id))
    for (const dryRun of [true, false]) expect(await release({ id, roots: [root], dryRun })).toMatchObject({ filesRestored: 1, deleted: false, rowKept: 'origin-holds-marker', skipped: { binary: 1 } })
    expect(hasRow(id)).toBe(true)
    // The same for an origin that is a symlink now: the walk does not follow it.
    writeFileSync(join(base, 'moved.env'), marker(id))
    rmSync(at('a.env'))
    symlinkSync(join(base, 'moved.env'), at('a.env'))
    writeFileSync(at('copy.txt'), marker(id))
    expect(await release({ id, roots: [root], dryRun: false })).toMatchObject({ filesRestored: 1, deleted: false, rowKept: 'origin-holds-marker', skipped: { symlink: 1 } })
    rmSync(at('a.env'))
    // As text again, the marker can be put back, and then the row goes.
    writeFileSync(at('a.env'), marker(id))
    expect(await release({ id, roots: [root], dryRun: false })).toMatchObject({ filesRestored: 1, deleted: true, rowKept: null })
    expect(read('a.env')).toContain(FALSE_POSITIVE)
  }, SLOW)

  test('a wrong root records no release for the origin file; a release that was there before stays', async () => {
    const id = vaulted('a.env', FALSE_POSITIVE)
    writeFileSync(at('a.env'), marker(id))
    const elsewhere = join(base, 'elsewhere')
    mkdirSync(elsewhere)
    writeFileSync(join(elsewhere, 'other.txt'), 'nothing here\n')
    expect(await release({ id, roots: [elsewhere], dryRun: false })).toMatchObject({ filesRestored: 0, releasedPaths: 0, deleted: false, rowKept: 'origin-holds-marker' })
    expect(await listReleases()).toEqual([])
    // A copy that is put back is released where it stands, and only there.
    writeFileSync(join(elsewhere, 'copy.txt'), marker(id))
    expect(await release({ id, roots: [elsewhere], dryRun: false })).toMatchObject({ filesRestored: 1, releasedPaths: 1 })
    expect((await listReleases()).map((row) => row.origin)).toEqual([join(elsewhere, 'copy.txt')])
    withVault((vault) => vault.release([at('a.env')], FALSE_POSITIVE, 'before'))
    await release({ id, roots: [elsewhere], dryRun: false })
    expect((await listReleases()).map((row) => row.origin)).toContain(at('a.env'))
  })

  test('a wrong root never puts the origin on record, not even while the run is going on', async () => {
    const id = vaulted('a.env', FALSE_POSITIVE)
    writeFileSync(at('a.env'), marker(id))
    const elsewhere = join(base, 'elsewhere')
    mkdirSync(elsewhere)
    // Each copy costs the child a git call, so the run is long enough to be watched from here.
    for (let i = 0; i < 40; i++) writeFileSync(join(elsewhere, `copy${i}.txt`), marker(id))
    const child = Bun.spawn(['bun', RELEASE_TS, id, elsewhere, '--apply'], { cwd: base, env: childEnv(), stdout: 'ignore', stderr: 'ignore' })
    let isRunning = true
    void child.exited.then(() => (isRunning = false))
    let looks = 0
    while (isRunning) {
      expect((await listReleases()).map((row) => row.origin)).not.toContain(at('a.env'))
      looks++
      await Bun.sleep(2)
    }
    expect(await child.exited).toBe(1)
    expect(looks).toBeGreaterThan(5)
    expect(await listReleases()).toHaveLength(40)
  }, SLOW)

  test('a vault that cannot be written stops a run with a wrong root too, before any file is touched', async () => {
    const id = vaulted('a.env', FALSE_POSITIVE)
    writeFileSync(at('a.env'), marker(id))
    const elsewhere = join(base, 'elsewhere')
    mkdirSync(elsewhere)
    writeFileSync(join(elsewhere, 'copy.txt'), marker(id))
    const folder = process.env[VAULT_DIR_ENV]!
    for (const name of readdirSync(folder)) chmodSync(join(folder, name), 0o444)
    chmodSync(folder, 0o555)
    try {
      await expect(releaseFalsePositive({ id, roots: [elsewhere], dryRun: false })).rejects.toBeInstanceOf(VaultError)
    } finally {
      chmodSync(folder, 0o755)
      for (const name of readdirSync(folder)) chmodSync(join(folder, name), 0o644)
    }
    expect(readFileSync(join(elsewhere, 'copy.txt'), 'utf8')).toBe(marker(id))
  })

  test('an empty root argument is refused and does not mean the current folder', async () => {
    const id = vaulted('a.env', FALSE_POSITIVE)
    writeFileSync(at('a.env'), marker(id))
    expect((await run(RELEASE_TS, [id, '', '--apply'])).code).toBe(2)
    expect(read('a.env')).toContain(id)
    expect(hasRow(id)).toBe(true)
  }, SLOW)

  test('a recorded release answers isReleased of buildKnownIndex, for its file only', async () => {
    writeFileSync(at('a.txt'), `id=${FALSE_POSITIVE}\n`)
    withVault((vault) => vault.release([at('a.txt')], FALSE_POSITIVE, 'a build id'))
    const releases = await listReleases()
    const indexFor = (file: string) => buildKnownIndex([{ uuid: UNKNOWN_ID, kind: 'assignment', value: FALSE_POSITIVE }], {
      isReleased: (secret) => releases.some((row) => row.origin === file && row.value_sha256 === createHash('sha256').update(secret.value, 'utf8').digest('hex')),
    }).index
    expect(redactKnown(FALSE_POSITIVE, indexFor(at('a.txt'))).text).toBe(FALSE_POSITIVE)
    expect(redactKnown(FALSE_POSITIVE, indexFor(at('b.txt'))).text).not.toContain(FALSE_POSITIVE)
  })

  test('a malformed id, an unknown id, a bad root and a missing vault are refused with fixed text', async () => {
    await expect(releaseFalsePositive({ id: UNKNOWN_ID, roots: [root] })).rejects.toThrow('no vault: nothing to release')
    expect(existsSync(join(base, 'vault'))).toBe(false)
    const id = vaulted('a.env', FALSE_POSITIVE)
    writeFileSync(at('a.env'), marker(id))
    await expect(releaseFalsePositive({ id: FALSE_POSITIVE, roots: [root], dryRun: false })).rejects.toThrow(new ReleaseError('the id is not a uuid'))
    await expect(releaseFalsePositive({ id: UNKNOWN_ID, roots: [root], dryRun: false })).rejects.toThrow(new ReleaseError('the id is not in the vault'))
    await expect(releaseFalsePositive({ id, roots: [], dryRun: false })).rejects.toThrow('no root to search')
    await expect(releaseFalsePositive({ id, roots: ['relative'], dryRun: false })).rejects.toThrow('a root is not an absolute path')
    await expect(releaseFalsePositive({ id, roots: [at('absent')], dryRun: false })).rejects.toThrow('a root could not be read')
    expect(read('a.env')).toBe(marker(id))
    expect(await listReleases()).toEqual([])
  })

  test(
    'the CLI is a dry run without --apply, prints one JSON line and never the value',
    async () => {
      const id = vaulted('a.env', FALSE_POSITIVE)
      writeFileSync(at('a.env'), marker(id))
      const outputs: string[] = []
      const cli = async (...args: string[]): Promise<{ code: number; line: Record<string, unknown> }> => {
        const done = await run(RELEASE_TS, args)
        outputs.push(done.out, done.err)
        expect(done.out.trimEnd().split('\n')).toHaveLength(1)
        return { code: done.code, line: done.out === '' ? {} : (JSON.parse(done.out) as Record<string, unknown>) }
      }
      expect(await cli(id, root)).toMatchObject({ code: 0, line: { dryRun: true, rowKept: 'dry-run' } })
      expect(read('a.env')).toBe(marker(id))
      expect(await cli(id, root, '--apply', '--reason', `not a secret: ${FALSE_POSITIVE}`)).toMatchObject({ code: 0, line: { deleted: true } })
      expect(read('a.env')).toBe(FALSE_POSITIVE)
      const listed = await cli('--list')
      const [entry] = listed.line.releases as Array<{ origin: string; value_sha256: string }>
      expect(entry.origin).toBe(at('a.env'))
      expect(await cli('--forget', entry.origin, entry.value_sha256)).toEqual({ code: 0, line: { forgotten: true } })
      expect(await cli('--forget', entry.origin, entry.value_sha256)).toEqual({ code: 1, line: { forgotten: false } })
      for (const bad of [[id, root], [FALSE_POSITIVE, root], [id], ['--forget', FALSE_POSITIVE, FALSE_POSITIVE], [`--${FALSE_POSITIVE}`]]) expect((await cli(...bad)).code).toBe(2)
      expect(outputs.join('')).not.toContain(FALSE_POSITIVE)
    },
    SLOW,
  )
})

// release.ts shares the per-file code of restore.ts, so the output of that command is pinned here.
describe('the restore command is as it was', () => {
  test(
    'one file and one folder: the same records, summary and exit code',
    async () => {
      const marker = (id: string, type = 'github-token'): string => `[REDACTED-BY-SECRET-SHIELD. Type: ${type}. ID: ${id}]`
      const [mine, elsewhere] = withVault((vault) => [
        vault.lookupOrInsert(at('a.env'), [{ value: FALSE_POSITIVE, type: 'github-token', encoding: 'raw' }])[0],
        vault.lookupOrInsert(at('gone.env'), [{ value: OTHER_SECRET, type: 'github-token', encoding: 'raw' }])[0],
      ])
      writeFileSync(at('a.env'), `${marker(mine, 'other-kind')} ${marker(elsewhere)} ${marker(UNKNOWN_ID)}\n`)
      const records = (out: string): unknown[] => out.trimEnd().split('\n').map((line) => JSON.parse(line) as unknown)
      const summary = { type: 'summary', files_with_markers: 1, files_restored: 1, markers_restored: 1, markers_moved_restored: 0, markers_left: 2, type_mismatch: 1, skipped: {}, complete: true }
      const one = await run(RESTORE_TS, [at('a.env')])
      expect({ code: one.code, err: one.err, records: records(one.out) }).toEqual({
        code: 1,
        err: '',
        records: [{ type: 'left', path: 'a.env', uuid: elsewhere, reason: 'moved' }, { type: 'left', path: 'a.env', uuid: UNKNOWN_ID, reason: 'unknown' }, { type: 'note', path: 'a.env', uuid: mine, reason: 'type-mismatch' }, summary],
      })
      expect(read('a.env')).toBe(`${FALSE_POSITIVE} ${marker(elsewhere)} ${marker(UNKNOWN_ID)}\n`)

      writeFileSync(at('a.env'), marker(elsewhere))
      const folder = await run(RESTORE_TS, ['--any-origin', root])
      expect({ code: folder.code, records: records(folder.out) }).toEqual({ code: 0, records: [{ ...summary, markers_moved_restored: 1, markers_left: 0, type_mismatch: 0 }] })
      const large = await run(RESTORE_TS, ['--max-large-mb', '0', root])
      expect({ code: large.code, records: records(large.out) }).toEqual({ code: 3, records: [{ type: 'skip', path: 'a.env', reason: 'too-large' }, { ...summary, files_with_markers: 0, files_restored: 0, markers_restored: 0, markers_left: 0, type_mismatch: 0, skipped: { 'too-large': 1 }, complete: false }] })
      // Restore records no release and keeps the rows.
      expect(await listReleases()).toEqual([])
      expect(hasRow(mine)).toBe(true)
    },
    SLOW,
  )
})
describe('the released table', () => {
  // The schema of the vault before the table existed, made by hand.
  function oldVault(): string {
    const dir = join(base, 'vault')
    mkdirSync(dir)
    const db = new Database(join(dir, 'vault.db'))
    db.exec('PRAGMA journal_mode = WAL')
    db.exec("CREATE TABLE secrets (uuid TEXT PRIMARY KEY, type TEXT NOT NULL, origin TEXT NOT NULL, value TEXT NOT NULL, encoding TEXT NOT NULL CHECK (encoding IN ('raw')), first_seen TEXT NOT NULL, last_seen TEXT NOT NULL, count INTEGER NOT NULL, UNIQUE (origin, value, encoding))")
    const put = db.query('INSERT INTO secrets VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    put.run(UNKNOWN_ID, 'github-token', at('a.env'), FALSE_POSITIVE, 'raw', '2026-01-01', '2026-01-02', 3)
    put.run('00000000-0000-4000-8000-000000000001', 'github-token', at('b.env'), OTHER_SECRET, 'raw', '2026-01-01', '2026-01-02', 1)
    put.finalize()
    db.close()
    return join(dir, 'vault.db')
  }
  const dump = (file: string, table: string): unknown => {
    const db = new Database(file)
    try {
      return [db.query(`SELECT * FROM ${table}`).all(), db.query('SELECT sql FROM sqlite_master WHERE tbl_name = ?').all(table)]
    } finally {
      db.close()
    }
  }

  test('a vault of the old shape opens, gains the table and keeps every row and its schema', () => {
    const file = oldVault()
    const before = dump(file, 'secrets')
    withVault((vault) => {
      expect(vault.listReleased()).toEqual([])
      expect(vault.isReleased(at('a.env'), FALSE_POSITIVE)).toBe(false)
      vault.release([at('a.env')], FALSE_POSITIVE, 'why')
      expect(vault.isReleased(at('a.env'), FALSE_POSITIVE)).toBe(true)
      expect(vault.isReleased(at('b.env'), FALSE_POSITIVE)).toBe(false)
      expect(vault.isReleased(at('a.env'), OTHER_SECRET)).toBe(false)
    })
    expect(dump(file, 'secrets')).toEqual(before)
    expect(JSON.stringify(dump(file, 'released'))).not.toContain(FALSE_POSITIVE)
  })

  test('a read-only vault without the table still opens and reads as nothing released; a release is refused before any file is touched', async () => {
    const file = oldVault()
    writeFileSync(at('a.env'), `[REDACTED-BY-SECRET-SHIELD. Type: github-token. ID: ${UNKNOWN_ID}]`)
    const redacted = read('a.env')
    chmodSync(file, 0o444)
    withVault((vault) => {
      expect(vault.byUuid(UNKNOWN_ID)).not.toBeNull()
      expect(vault.listReleased()).toEqual([])
      expect(vault.isReleased(at('a.env'), FALSE_POSITIVE)).toBe(false)
      expect(vault.forgetReleased(at('a.env'), '0'.repeat(64))).toBe(false)
    })
    await expect(releaseFalsePositive({ id: UNKNOWN_ID, roots: [root], dryRun: false })).rejects.toThrow(VaultError)
    expect(read('a.env')).toBe(redacted)
    expect(readdirSync(root)).toEqual(['a.env'])
  })

  test('dropReleased gives the same plan back when nothing is released, and keeps the other stretches with their markers', () => {
    const plan: Plan = { parts: [{ t: 'new', stretch: 0 }, { t: 'lit', text: ' ' }, { t: 'new', stretch: 1 }], stretches: [{ value: FALSE_POSITIVE, kind: 'k1' }, { value: OTHER_SECRET, kind: 'k2' }] }
    expect(dropReleased(plan, () => false).plan).toBe(plan)
    expect(dropReleased(plan, (value) => value === FALSE_POSITIVE)).toEqual({
      plan: { parts: [{ t: 'lit', text: FALSE_POSITIVE }, { t: 'lit', text: ' ' }, { t: 'new', stretch: 0 }], stretches: [{ value: OTHER_SECRET, kind: 'k2' }] },
      dropped: 1,
    })
  })
})
