// secrets-shield release (TRDD-Q1TE8HH4, issue 19): undoes a false positive. One call, given the id of a [REDACTED-BY-SECRET-SHIELD. Type: <kind>. ID: <uuid>] marker, puts the value back in every file under the given roots that holds that marker, records that the value is not a secret in those files (so the next scan --redact leaves it there and still hides it everywhere else) and then deletes the vault row.
// Unlike restore.ts this is made for an agent, whatever rule found the value (owner, 2026-12-19): the value goes back into the files and nowhere else. It is never in the result, in stdout or stderr, or in an error (every error is fixed text).
// CLI, one JSON line on stdout: bun release.ts <uuid> <root>... [--apply] [--reason text]  (a dry run without --apply) · bun release.ts --list · bun release.ts --forget <origin> <sha256>  (both as --list prints them; the next scan --redact hides the value in that file again).
// Exit: 0 released and the row deleted (dry run: --apply would do that), or the list was printed, or the release was forgotten · 1 the vault row is kept (rowKept says why), or there was no such release to forget · 2 usage or fatal error.
// The vault is the one of vault.ts, and a test moves it the same way (SECRETS_SHIELD_VAULT_DIR, only inside the system temp folder); no option names another one, on purpose.

import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs'
import { dirname, isAbsolute, join, resolve, sep } from 'node:path'
import { headHasNul, newTotals, restoreUnder, type Context } from './restore.ts'
import { openVault, resolveVaultDir, UUID_RE, VAULT_FILE, valueSha256, VaultError, type ReleasedRow, type Vault } from './vault.ts'

const USAGE = 'usage: bun release.ts <uuid> <root>... [--apply] [--reason text] | bun release.ts --list | bun release.ts --forget <origin> <sha256>'
const INTERNAL = 'the release stopped on an internal error'
// The size limit of restore.ts: a text file over it is not read, and the run is then incomplete.
const MAX_BYTES = 1024 * 1024 * 1024
const SHA256_RE = /^[0-9a-f]{64}$/
// The skips that keep no row. WHY: the redact never writes to a binary file and never follows a symlink, so neither held a marker when it was written, and a tree with one image would otherwise never be complete. A file can become either later: for the origin file isLeftOutByWalk looks again, a copy in another file is not looked for. Any other reason keeps the vault row.
const HARMLESS_SKIPS: ReadonlySet<string> = new Set(['binary', 'symlink', 'special', 'missing'])

/** A refused or failed release: its message is fixed text. A vault failure is a VaultError, also fixed text. */
export class ReleaseError extends Error {
  override name = 'ReleaseError'
}

export interface ReleaseOptions {
  /** The id in the marker. */
  id: string
  /** Absolute paths of the folders (gitignored and hidden files included) or files to search. */
  roots: readonly string[]
  /** Default true: every check runs and the counts are what a real run would restore, but no file and no vault row is written. */
  dryRun?: boolean
  /** Kept with the release and shown by the list; the value is cut out of it when it is there. */
  reason?: string
}

/** Why the vault row is still there. dry-run means nothing else keeps it: a real run would delete it. delete-unconfirmed: the vault could not confirm the delete (a scan was running); run vault.ts delete with the id again. */
export type RowKept = 'dry-run' | 'markers-left' | 'files-skipped' | 'origin-holds-marker' | 'no-marker-found' | 'delete-unconfirmed'

export interface ReleaseResult {
  id: string
  dryRun: boolean
  filesRestored: number
  markersRestored: number
  /** Markers of this id that were found and could not be restored. */
  markersLeft: number
  /** Skip reason to number of files. */
  skipped: Record<string, number>
  /** Files the value is now released for (0 in a dry run). */
  releasedPaths: number
  deleted: boolean
  rowKept: RowKept | null
  /** Rows of other files (or of other ids) that hold the same value: each needs its own release. */
  otherIdsWithSameValue: number
}

// WHY the vault file is checked first: openVault creates a missing vault, and a release, a dry run above all, must not.
function openExisting(): { vault: Vault; vaultReal: string } {
  const folder = resolveVaultDir()
  if (!existsSync(join(folder, VAULT_FILE))) throw new ReleaseError('no vault: nothing to release')
  return { vault: openVault(), vaultReal: realpathSync(folder) }
}

interface Root {
  real: string
  isDir: boolean
}

// The real path of each root, without the ones inside another root (their files would be counted twice).
function checkedRoots(roots: readonly string[]): Root[] {
  if (roots.length === 0) throw new ReleaseError('no root to search')
  const found = new Map<string, Root>()
  for (const root of roots) {
    if (!isAbsolute(root)) throw new ReleaseError('a root is not an absolute path')
    let isDir: boolean
    let real: string
    try {
      real = realpathSync(root)
      const st = statSync(real)
      isDir = st.isDirectory()
      if (!isDir && !st.isFile()) throw new ReleaseError('a root is not a file or a folder')
    } catch (error) {
      if (error instanceof ReleaseError) throw error
      throw new ReleaseError('a root could not be read')
    }
    found.set(real, { real, isDir })
  }
  const all = [...found.values()]
  return all.filter((root) => !all.some((other) => other !== root && isUnder(root.real, other)))
}

const isUnder = (path: string, root: Root): boolean => path === root.real || (root.isDir && path.startsWith(root.real.endsWith(sep) ? root.real : root.real + sep))

// WHY the origin is looked at even when no root covers it: it is the file the marker was written to, and deleting the row while the marker is still there would lose the only copy of the value (a wrong root is enough). A file that cannot be read may hold it.
function mayHoldMarker(origin: string, id: string): boolean {
  try {
    return statSync(origin).size > MAX_BYTES || readFileSync(origin).includes(id)
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code
    return code !== 'ENOENT' && code !== 'ENOTDIR'
  }
}

// Whether the walk of a root leaves out the origin file although the root covers its path. WHY: a binary file and a symlink are harmless skips because no redact writes to one, but the origin was a plain text file when the marker was written and can have become either since; its marker is then still there, and the row must stay.
function isLeftOutByWalk(origin: string): boolean {
  try {
    return realpathSync(origin) !== origin || headHasNul(origin) !== false
  } catch {
    return true
  }
}

async function release(options: ReleaseOptions): Promise<ReleaseResult> {
  const { id, dryRun = true, reason = '' } = options
  // WHY the id is never echoed: a malformed one can be pasted text that holds a secret.
  if (!UUID_RE.test(id)) throw new ReleaseError('the id is not a uuid')
  const roots = checkedRoots(options.roots)
  const { vault, vaultReal } = openExisting()
  let undo = (): void => {}
  try {
    const row = vault.byUuid(id)
    if (row === null) throw new ReleaseError('the id is not in the vault')
    const otherIdsWithSameValue = vault.othersWithSameValue(id)
    // WHY before any file is touched: a vault that cannot record the release (read-only, locked) then stops the run with every file as it was, and a scan running at the same time does not hide the value again.
    const isCovered = roots.some((root) => isUnder(row.origin, root))
    const wasReleased = vault.isReleased(row.origin, row.value)
    if (!dryRun) vault.release([row.origin], row.value, reason)
    // WHY it is taken back at the end: a root that does not hold the origin file says nothing about it. Left on record, a mistyped root would make the next scan --redact leave the value readable there.
    if (!dryRun && !isCovered && !wasReleased) undo = () => void vault.forgetReleased(row.origin, valueSha256(row.value))
    const totals = newTotals()
    const skipped: Record<string, number> = totals.skipped
    const restoredPaths: string[] = []
    for (const { real, isDir } of roots) {
      // WHY anyOrigin: a marker of this id in another file is a copy of the wrongly redacted text, and the owner asked for every such file to be put back.
      const ctx: Context = { vault, root: isDir ? real : dirname(real), anyOrigin: true, totals, emit: () => {}, onlyUuid: id, dryRun, restoredPaths }
      const stats = await restoreUnder(ctx, real, isDir, MAX_BYTES, vaultReal)
      for (const [name, count] of Object.entries(stats.skipped)) if (count > 0) skipped[name] = (skipped[name] ?? 0) + count
    }
    const paths = [...new Set([...(isCovered || wasReleased ? [row.origin] : []), ...restoredPaths])]
    if (!dryRun && paths.length > 0) vault.release(paths, row.value, reason)
    let rowKept: RowKept | null = null
    if (totals.markersLeft > 0) rowKept = 'markers-left'
    else if (Object.keys(skipped).some((name) => !HARMLESS_SKIPS.has(name))) rowKept = 'files-skipped'
    else if ((!isCovered || isLeftOutByWalk(row.origin)) && mayHoldMarker(row.origin, id)) rowKept = 'origin-holds-marker'
    // WHY a run that restored nothing keeps the row: it cannot tell a value that is already back from a wrong root, and the row may be the only copy.
    else if (totals.markersRestored === 0) rowKept = 'no-marker-found'
    else if (dryRun) rowKept = 'dry-run'
    else {
      try {
        vault.remove(id)
      } catch (error) {
        if (!(error instanceof VaultError)) throw error
        rowKept = 'delete-unconfirmed'
      }
    }
    return {
      id,
      dryRun,
      filesRestored: totals.filesRestored,
      markersRestored: totals.markersRestored,
      markersLeft: totals.markersLeft,
      skipped,
      releasedPaths: dryRun ? 0 : paths.length,
      deleted: rowKept === null,
      rowKept,
      otherIdsWithSameValue,
    }
  } finally {
    try {
      undo()
    } finally {
      vault.close()
    }
  }
}

/** Releases one wrongly redacted value by its id (see the head of this file). Rejects with a ReleaseError or a VaultError, both fixed text. */
export async function releaseFalsePositive(options: ReleaseOptions): Promise<ReleaseResult> {
  return fixedText(() => release(options))
}

/** Every release on record: the file, the hash of the value, when and why. */
export async function listReleases(): Promise<ReleasedRow[]> {
  return fixedText(() => withVault((vault) => vault.listReleased()))
}

/** Takes one release back: the next scan --redact hides the value in that file again. False when there is no such release. */
export async function forgetRelease(origin: string, sha256: string): Promise<boolean> {
  if (!isAbsolute(origin) || !SHA256_RE.test(sha256)) throw new ReleaseError('the origin is not an absolute path or the hash is not a sha256')
  return fixedText(() => withVault((vault) => vault.forgetReleased(origin, sha256)))
}

function withVault<T>(use: (vault: Vault) => T): T {
  const { vault } = openExisting()
  try {
    return use(vault)
  } finally {
    vault.close()
  }
}

// WHY any other error is replaced and not passed on, its cause included: it can carry text of a file or of a vault statement, and both hold secrets.
async function fixedText<T>(step: () => T | Promise<T>): Promise<T> {
  try {
    return await step()
  } catch (error) {
    throw error instanceof ReleaseError || error instanceof VaultError ? error : new ReleaseError(INTERNAL)
  }
}

function fatal(message: string): never {
  process.stderr.write(`shield-release: ${message}\n`)
  return process.exit(2)
}

async function command(argv: string[]): Promise<{ line: unknown; code: number }> {
  if (argv[0] === '--list' && argv.length === 1) return { line: { releases: await listReleases() }, code: 0 }
  if (argv[0] === '--forget' && argv.length === 3) {
    const forgotten = await forgetRelease(argv[1], argv[2])
    return { line: { forgotten }, code: forgotten ? 0 : 1 }
  }
  const words: string[] = []
  let dryRun = true
  let reason = ''
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--apply') dryRun = false
    else if (argv[i] === '--reason' && argv[i + 1] !== undefined) reason = argv[++i]
    else if (argv[i].startsWith('-')) return fatal(USAGE)
    else words.push(argv[i])
  }
  const [id, ...roots] = words
  if (id === undefined || roots.length === 0) return fatal(USAGE)
  const result = await releaseFalsePositive({ id, roots: roots.map((root) => resolve(root)), dryRun, reason })
  return { line: result, code: result.deleted || result.rowKept === 'dry-run' ? 0 : 1 }
}

function main(argv: string[]): void {
  // WHY these handlers write fixed text and never the error: see fixedText.
  process.on('uncaughtException', () => fatal(INTERNAL))
  process.on('unhandledRejection', () => fatal(INTERNAL))
  command(argv).then(
    ({ line, code }) => process.stdout.write(JSON.stringify(line) + '\n', () => process.exit(code)),
    (error: unknown) => fatal(error instanceof ReleaseError || error instanceof VaultError ? error.message : INTERNAL),
  )
}

if (import.meta.main) main(process.argv.slice(2))
