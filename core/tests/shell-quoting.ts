// Generates command lines that give a password to a tool, with the password written plain, in single or double quotes, in the two dollar forms, with backslashes, or in pieces of these. Used by tool-contexts-generated.test.ts.
// WHY generated (TRDD-ZY42VOQ1): each hand-written list of shapes missed a way to quote. Here the shapes come from the grammar: a password is cut into pieces, and each piece is written plain, in single quotes,
// in double quotes or with backslashes. The sequence is fixed by a seed, so a failure repeats.

/** `words`: the parts of the password, none of which may stay visible. `before` and `after`: the text around the argument that holds the password, which must not change. */
export type Case = { command: string; words: string[]; before: string; after: string }

/** A small fixed pseudo-random sequence (mulberry32). */
export const sequence = (seed: number): (() => number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const SIGNS = "!@#%^&*()-_=+[]{};:,.<>/?|~ $\x22\x27\x60\\"
const EDGE_SIGNS = "!@#^&*()-_=+[]};:,.>/?|~\x22\x27\x60\\"
// Not the letters of the placeholders U, W and C below.
const LETTERS = "BDFGHJKLMPQVXZ"

const plain = (piece: string): string | undefined => (/^[A-Za-z0-9_.\/+=@%^:,~-]+$/.test(piece) ? piece : undefined)
const single = (piece: string): string | undefined => (piece.includes("\x27") ? undefined : `\x27${piece}\x27`)
const double = (piece: string): string => `"${piece.replace(/[\\"$\x60]/g, "\\$&")}"`
const escaped = (piece: string): string => piece.replace(/[^A-Za-z0-9]/g, "\\$&")
const ansi = (piece: string): string => `$\x27${piece.replace(/[\\\x27]/g, "\\$&")}\x27`
const translated = (piece: string): string => "$" + double(piece)

/** Every option that takes a password, with W for the written password and U for the written user and password. */
export const TEMPLATES = [
  "sshpass -p W ssh host", "sshpass -pW ssh host", "sshpass -v -p W scp a b", "docker login -u me -p W reg.example", "docker login -u me --password W reg.example", "docker login --password=W -u me", "docker login -u me -pW",
  // @ is the user and its colon, added below: written out here, the line looks like a real login to a secrets scanner.
  "curl -u @W https://h.example", "curl -u@W https://h.example", "curl -sS --user @W https://h.example", "curl --user=@W https://h.example", "curl https://h.example -x p:80 --proxy-user @W", "curl \x22-u\x22 @W https://h.example",
  "curl -u U https://h.example", "curl --user=U https://h.example", "openssl enc -aes-256-cbc -k W -in a.txt", "openssl rsa -in k.pem -passin pass:W", "mysql -uroot -pW app", "mysqldump --password=W app", "docker exec db mysql -uroot -pW app",
]
/** The text around the command; C! stands for it. Half of them hold a quote before the command: a reader must not take it for one that is still open. */
const FRAMES = [
  "C!", "cd /srv/app && C!", "$ C!", "C!; echo done", "C! && echo done", "C! | tee log.txt", "(C!)", "first line\nC!\nlast line", "C! > out.txt 2>&1",
  "echo \x22it\x27s up\x22 && C!", "echo \x27say \x22hi\x22\x27; C!", "it\x27s this: C!", "echo \x22a\x22 \x27b\x27 && C! && echo \x22c\x22", "A=\x22x y\x22 C!", "git commit -m \x22don\x27t\x22; C!; echo \x27it is\x27", "\x60date\x60; C!",
]

/** One command line. `words` are the parts of the password that must not be left visible: each is found nowhere else in the line. */
export function makeCase(random: () => number): Case {
  const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)]!
  // Half of the words are letters only or end in digits, as ordinary passwords do (`Summer24`): a rule that looks for a digit in the middle must not be what hides them.
  const word = (): string => Array.from({ length: 4 }, () => pick([...LETTERS])).join("")
  const letters = (): string => {
    const kind = random()
    return kind < 0.25 ? word() : kind < 0.5 ? word() + Math.floor(random() * 90 + 10) : pick([...LETTERS]) + "q" + Math.floor(random() * 10) + pick([...LETTERS])
  }
  const words = Array.from({ length: 2 + Math.floor(random() * 3) }, letters)
  // Signs stand between the words and at both ends. Not first: $, {, % and <, and not at an end: a blank; those are bounds of the pass (KNOWN-MISSES tool-argument-list).
  const signs = (from: string): string => Array.from({ length: Math.floor(random() * 3) }, () => pick([...from])).join("")
  const parts = [signs(EDGE_SIGNS), ...words.flatMap((word, i) => (i === 0 ? [word] : [signs(SIGNS), word])), signs(EDGE_SIGNS)].filter((part) => part !== "")
  const write = (piece: string): string => pick([plain(piece), single(piece), double(piece), escaped(piece), ansi(piece), translated(piece)].filter((style) => style !== undefined))
  const joined = parts.join("")
  const written = random() < 0.4 ? write(joined) : parts.map(write).join("")
  const template = pick(TEMPLATES).replace("@", "admin:")
  const at = template.search(/[UW]/)
  const argument = template.charAt(at) === "W" ? written : write(`${pick(["admin", "o\x27brien", "DOM\\bob"])}:${joined}`)
  const [before = "", after = ""] = pick(FRAMES).split("C!")
  const start = before + template.slice(0, at)
  const end = template.slice(at + 1) + after
  return { command: start + argument + end, words, before: start, after: end }
}

/** The command of `makeCase` as a string inside another text: an argument of `sh -c`, a string of source code, or a JSON field. The string is closed by the quote that opened it. */
export function makeNested(random: () => number): Case {
  const inner = makeCase(random)
  const styles: Array<[string, (text: string) => string, string]> = [
    ["sh -c ", double, "; echo done"],
    ["run(", JSON.stringify, "); f(\x22x\x22, \x27y\x27)"],
    ["{\x22note\x22:\x22it\x27s\x22,\x22command\x22:", JSON.stringify, ",\x22next\x22:\x22x:y\x22}"],
    ["[", JSON.stringify, ", \x22k:v\x22]"],
  ]
  const [before, write, after] = styles[Math.floor(random() * styles.length)]!
  return { command: before + write(inner.command) + after, words: inner.words, before, after }
}
