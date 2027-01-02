# Vault / restore map for releaseFalsePositive(id, roots) (issue 19)

WT = .claude/worktrees/v050. Read-only. Line numbers from tldr search hits (exact) or counted from tldr body (marked ~).

## 1. Vault schema, storage, lookup
- File: `<accountHome>/.secrets_shield/vault.db` (scan/vault.ts resolveVaultDir L123-127); only override SECRETS_SHIELD_VAULT_DIR, honoured only inside os.tmpdir (checkedTestDir L87-93). Home from dscl/getent by uid, never HOME (accountHome ~L95-120).
- One table `secrets` (vault.ts:164-174): uuid TEXT PRIMARY KEY, type TEXT, origin TEXT, value TEXT (plaintext), encoding TEXT CHECK IN (raw), first_seen TEXT, last_seen TEXT, count INTEGER, UNIQUE (origin, value, encoding) (L173).
- id = lowercase v4 uuid from randomUUID (UUID_RE vault.ts:21; UUID_V4 core/marker.ts:6). One uuid per (origin file realpath, value). Same value in another file = another row + another uuid.
- Pragmas: WAL (hard check), busy_timeout 10000, secure_delete=ON read back (vault.ts:158-160). First-open setup retried on SQLITE_BUSY (retryBusy L60-71). No explicit file mode (umask).
- Write: upsert INSERT ... ON CONFLICT (origin,value,encoding) DO UPDATE last_seen,count+1 RETURNING uuid (vault.ts:199-203); type NOT updated on repeat.
- Read by id: selectOne `WHERE uuid = ?` returns value (L205) -> byUuid (L253-259).
- Read by value: selectKey `WHERE origin = ? AND value = ? AND encoding = ?` (L206) -> lookup (L224-231). NO query by value alone (across origins). list() (L260-266) never selects value (L208).

## 2. Marker and restore.ts
- Marker: `[REDACTED-BY-SECRET-SHIELD. Type: <kind>. ID: <uuid>]` (core/marker.ts:12 shieldMarker; regex SHIELD_MARKER L9, group1 kind, group2 uuid). Re-exported by scan/redact.ts:13. Core marker `[JANITOR-REDACTED:<kind>]` has no id (redact.ts:11 CORE_MARKER).
- restore.ts is CLI only. Its only export is the terminal guard restoreAllowed (L25-27); restoreFile (L138-214) and run (L216-286) are internal, so no restore function is callable as a library.
- Guard: with the real vault, stdin must be a TTY (main L288-294, check L292; GUARD_TEXT L15 "agents never run it"). Docs: API.md:157, restore.ts:1.
- run: refuses if vault.db missing (L224, does not create one); openVault (L228); target file or root; walkFiles all:true, exclude empty (~L246); skips anything with a `.git` path segment and the vault folder (L259); too-large lane skipped (~L260).
- restoreFile: readWithStat (fd stat, NUL probe, length check); quick prefix test MARKER_PREFIX (L17, used ~L154); strict UTF-8 decode; for each SHIELD_MARKER match: byUuid (L174) -> left unknown (no row) / left unknown-encoding (non-raw) / left moved (row.origin !== abs, L185, unless --any-origin) / note type-mismatch (row.type !== marker kind, L192, still restored). Then write guards: nlink>1 hardlinked (L201), gitOperation operation|failed, checkWriteTarget, writeAtomic(before stat) (~L202-208).
- Skip reasons emitted by restoreFile/run: read-error, changed-during-restore, binary, not-utf8, hardlinked, git-operation, git-check-failed, not-regular-at-write, outside-root, write-error, too-large; plus walker skips from fileset.ts (unreadable-dir etc.; SkipReason type in fileset.ts not read). Exit 3 incomplete, 1 marker left/skipped with markers, 0 ok, 2 fatal.
- Does NOT delete or touch vault rows: "restore writes no vault row" (restore.ts:5); no remove call in restoreFile/run (read L138-286). Per-file atomic, whole-run not atomic.

## 3. scan/ exports touching the vault
- vault.ts: VAULT_DIR_ENV, VAULT_FILE, VaultError, accountHome, resolveVaultDir, openVault -> {lookupOrInsert (L213-223), lookup (L224-231), insertPlanned (L232-252), byUuid (L253-259), list (L260-266), remove (L267-278), close (L279-283)}; types Encoding, VaultEntry, VaultMeta, VaultRow, Vault (interface L129-140). CLI `list`, `delete <uuid>` (main L297-318, removeOrFatal L329-335).
- restore.ts: restoreAllowed only (rest internal).
- redact.ts (pure, no vault I/O): vaultEntries, finalText, finalTextAligned, restoreCheck, sweepPlan (L152-181), SHIELD_MARKER/shieldMarker.
- worker.ts (internal): redactFile L77-192 calls openVault (L119, L181), lookup (L120), insertPlanned (L184).
- scan.ts main L334: openVault().close() (setup only).
- API.md:125 says scan/ has NO documented library API; internals may change.
- Completeness: built from a regex search over WT/scan for openVault/byUuid/lookup/insertPlanned/lookupOrInsert/remove call sites; jsonl.ts and fileset.ts showed no vault calls in it.

## 4. Deleting/marking rows today
- Only Vault.remove(uuid): DELETE by uuid (L209) then PRAGMA wal_checkpoint(TRUNCATE) (L210); busy checkpoint -> VaultError "run it again with no scan running"; checkpoint runs even if no row changed. CLI `bun vault.ts delete <uuid>` exit 0/1/2 (vault.ts:3, API.md:153).
- No status/flag column, no tombstone, no allowlist/false-positive table. Nothing restores files on delete: deleting a row leaves its markers as `left unknown` forever (unrecoverable).
- vault.ts:3 notes values removed by earlier versions may remain in the file.

## 5. Does a stored value get re-hidden regardless of context?
- Scan path: NO. Detection is always the context-aware core passes (planRedaction -> redactAll, redact.ts). Vault is consulted only AFTER detection, via lookup(real, fresh) (worker.ts:120), to reuse the existing uuid for a value already found in the SAME origin file. A value in the vault is not hidden in other files by the scan.
- hideKnown `found` map is per call: new Map in redact (patterns.ts:1051), redactDeep (1142), redactJsonLine (1285), redactBlocks (1401). Not persisted across runs, not fed from the vault.
- sweepPlan (redact.ts:152-181): within one file, every copy of a value found this run is hidden without context, floored by propagates() (no <10 chars, numbers, identifiers, slugs, paths, URLs, emails, host:port).
- core/known.ts IS the context-free re-hider: buildKnownIndex (L41) + redactKnown (L155) / redactKnownDeep (L186) hide every copy of every vault value >= MIN_KNOWN_LENGTH 8 (L14), any context, first row (first_seen) names the marker when two rows share a value. Header L5: "Not wired: register.ts does not call it yet" (later increment TRDD-DSXC9MP9). Only callers: core/tests/known.test.ts, known-misses.test.ts. Public in API.md:84-96 and README.md:66. This is where owner concern (in the db does not mean secret) will bite once wired.
- After a row is deleted, nothing stops the core passes re-finding the same value in the same context on the next --redact run -> new row, new uuid. Inline-exception mechanism exists in core (core/tests/inline-exceptions.test.ts) - ? INFERRED, not read.

## 6. What releaseFalsePositive(id, roots) must touch, and risks
Touch: byUuid(id) for value/origin/type; a walker over roots (fileset walkFiles) + restoreFile-equivalent logic (today unexported, CLI-only); a by-value query across origins (does not exist); Vault.remove; probably a suppression record so the value is not re-redacted (none exists).
Risks:
- Policy conflict: restore is human-only by design (restore.ts:1, L15, API.md:157); values never reach an agent (vault.ts:4-5, restore.ts:5). An agent-callable release writes the plaintext back into files the agent can read = an agent can extract any vault value by declaring it a false positive. Needs an owner decision on the boundary.
- One value, many ids: UNIQUE (origin,value,encoding) -> same string in N files = N rows/uuids. Releasing one id restores only markers of that id; the other files keep markers. "Remove the string from the db" needs a by-value sweep (new query) and a restore per uuid.
- One id, many files: markers copied/moved (logs, reports, copied project) have row.origin !== file -> restore.ts leaves them `moved` unless --any-origin. Once known.ts is wired, file B can carry the marker of A row (first row wins) -> any-origin is mandatory, and deleting A row orphans B.
- Partial restore: any skip (binary, too-large, not-utf8, hardlinked, git-operation, changed-during-restore, write-error, read-error, unreadable-dir, outside roots, .git contents, git history, other machines) leaves markers. Deleting the row after a partial restore makes those markers permanently unrestorable. Row deletion must be gated on a complete run, and completeness can only be claimed for the given roots.
- Files changed since: writeAtomic compares the pre-read stat; concurrent edit -> skip, not overwrite. Restore is per-file atomic, the set is not; a crash mid-run leaves a mixed state (still restorable while the row exists).
- Concurrency: shared ~/.secrets_shield/vault.db, WAL, busy_timeout 10s. remove() fails with VaultError if the WAL checkpoint is busy (any open scan/reader). Race: a concurrent --redact run can lookup() the row, then release deletes it, then insertPlanned re-inserts with the planned uuid (ok) - or the restored file is re-redacted between restore and delete, leaving a fresh marker whose row is then deleted. Order (restore, then delete) and a lock or re-check are needed.
- Other consumers: every tool on the account (janitor scan, future live mod) shares the one vault file; a live mod holding a built KnownIndex keeps hiding the value until rebuilt. No change notification exists.
- Re-detection: without a suppression/allowlist the next --redact re-vaults the same context hit; known.ts once wired would re-hide any remaining row with the same value.
- Kind drift: row keeps first type; markers may carry another kind (type-mismatch note) - id is authoritative.
- Residue: secure_delete + TRUNCATE checkpoint clear current file; values from older versions/backups may remain (vault.ts:3).
