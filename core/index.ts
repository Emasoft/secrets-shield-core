// The entry point of the library: `import { redact } from "secrets-shield-core"`. It holds no code, only the exports that docs/API.md describes as meant for consumers.
// The bridge (redact_bridge.ts) is a script and the folder scan/ needs bun, so neither is here. Helpers that are exported for tests only are left out too; each module can still be imported by its own path.
export { addHits, countOf, isSecretFile, keepDocuments, label, mapJsonLineNumbers, mapJsonLineStrings, mapStrings, mark, MARK_BODY, openKeyChars, redact, redactBlocks, redactDeep, redactJsonLine, redactText, withhold, type Hits } from './patterns.ts'
export { redactAnsi } from './ansi.ts'
export { ALL_PASSES, isPass, PASS_ORDER, redactAll, type Pass, type PassOptions } from './pipeline.ts'
export { redactUnlabeled, UNLABELED_KIND } from './unlabeled.ts'
export { isGitHash } from './git-hash.ts'
export { findCards, redactCards, type CardSpan } from './cards.ts'
export { DEFAULT_EMAIL_OPTIONS, findEmails, redactEmails, type EmailOptions, type EmailSpan } from './email.ts'
export { redactHome, type HomeHits } from './home.ts'
export { buildKnownIndex, KnownIndexError, MIN_KNOWN_LENGTH, redactKnown, redactKnownDeep, type KnownIndex, type KnownOptions, type KnownSecret } from './known.ts'
export { shieldMarker, SHIELD_MARKER, UUID_V4 } from './marker.ts'
export { isScanned, shieldRow, WITHHELD, withheldRow } from './rows.ts'
