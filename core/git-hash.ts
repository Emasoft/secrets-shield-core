// Tells a git object id from other hex strings by where it stands (TRDD-Q1TE8HH4, secrets-shield-core#19; owner, 2026-12-19: the length of a hex string is a hint that the context must confirm).
// WHY it only ever frees a string that no named rule hides: a word such as commit can be written next to anything, so this answer is a hint for the opt-in rules (unlabeled.ts) and never undoes a provider,
// assignment or header rule. Pure.

// How far back the context is read. The caller can pass a longer text; only its end counts.
const REACH = 200
const OBJECT_ID = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/
// A word that git prints or takes right before an id: `commit <id>`, `parent <id>`, `ref=<id>`, `HEAD is now at <id>`.
const GIT_WORD = /(?:^|[^A-Za-z0-9_-])(?:commit|tree|parent|object|blob|merge|head|revision|rev|ref|now at)[\s:=(\x22\x27\x60\x5c]{0,4}$/i
// The command the string stands in, from the word git to the end of the context.
const GIT_COMMAND = /(?:^|[\s;|&(\x22\x27\x60])git[ \t][^;|&\r\n]*$/
// WHY a list: `git config github.token <v>` and `git -c http.extraHeader=...` take secrets, so not every git command is a context of ids.
const ID_COMMAND = /[ \t](?:show|log|diff|checkout|switch|cherry-pick|revert|reset|rebase|merge|merge-base|branch|tag|rev-parse|rev-list|cat-file|describe|bisect|ls-tree|archive|worktree|blame|fetch|range-diff|format-patch|name-rev|verify-commit)[ \t]/

/** Whether `value` is a full git object id (40 or 64 lowercase hex digits) and `before`, the text in front of it, says so. A length alone is never enough. */
export function isGitHash(value: string, before: string): boolean {
  if (!OBJECT_ID.test(value)) return false
  const context = before.slice(-REACH)
  if (GIT_WORD.test(context)) return true
  const command = GIT_COMMAND.exec(context)?.[0]
  return command !== undefined && ID_COMMAND.test(command)
}
