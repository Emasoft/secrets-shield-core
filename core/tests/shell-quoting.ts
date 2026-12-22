// Generates command lines that give a password to a tool, with the password quoted in every way a POSIX shell allows. Used by tool-contexts-generated.test.ts.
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
// Not the letters of the placeholders U, W and C below.
const LETTERS = "BDFGHJKLMPQVXZ"

const plain = (piece: string): string | undefined => (/^[A-Za-z0-9_.\/+=@%^:,~-]+$/.test(piece) ? piece : undefined)
const single = (piece: string): string | undefined => (piece.includes("\x27") ? undefined : `\x27${piece}\x27`)
const double = (piece: string): string => `"${piece.replace(/[\\"$\x60]/g, "\\$&")}"`
const escaped = (piece: string): string => piece.replace(/[^A-Za-z0-9]/g, "\\$&")

/** Every option that takes a password, with W for the written password and U for the written user and password. */
const TEMPLATES = [
  "sshpass -p W ssh host", "sshpass -pW ssh host", "sshpass -v -p W scp a b", "docker login -u me -p W reg.example", "docker login -u me --password W reg.example", "docker login --password=W -u me", "docker login -u me -pW",
  // @ is the user and its colon, added below: written out here, the line looks like a real login to a secrets scanner.
  "curl -u @W https://h.example", "curl -u@W https://h.example", "curl -sS --user @W https://h.example", "curl --user=@W https://h.example", "curl https://h.example -x p:80 --proxy-user @W", "curl \x22-u\x22 @W https://h.example",
  "curl -u U https://h.example", "curl --user=U https://h.example", "openssl enc -aes-256-cbc -k W -in a.txt", "openssl rsa -in k.pem -passin pass:W", "mysql -uroot -pW app", "mysqldump --password=W app", "docker exec db mysql -uroot -pW app",
]
const FRAMES = ["C", "cd /srv/app && C", "$ C", "C; echo done", "C && echo done", "C | tee log.txt", "(C)", "first line\nC\nlast line", "C > out.txt 2>&1"]

/** One command line. `words` are the parts of the password that must not be left visible: each is found nowhere else in the line. */
export function makeCase(random: () => number): Case {
  const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)]!
  const letters = (): string => pick([...LETTERS]) + "q" + Math.floor(random() * 10) + pick([...LETTERS])
  const words = Array.from({ length: 2 + Math.floor(random() * 3) }, letters)
  // Signs stand between the words only: a password that starts with $ or a blank is a bound of the pass (KNOWN-MISSES tool-argument-list).
  const parts = words.flatMap((word, i) => (i === 0 ? [word] : [Array.from({ length: Math.floor(random() * 3) }, () => pick([...SIGNS])).join(""), word])).filter((part) => part !== "")
  const write = (piece: string): string => pick([plain(piece), single(piece), double(piece), escaped(piece)].filter((style) => style !== undefined))
  const joined = parts.join("")
  const written = random() < 0.4 ? write(joined) : parts.map(write).join("")
  const template = pick(FRAMES).replace("C", () => pick(TEMPLATES)).replace("@", "admin:")
  const at = template.search(/[UW]/)
  const argument = template.charAt(at) === "W" ? written : write(`${pick(["admin", "o\x27brien", "DOM\\bob"])}:${joined}`)
  const before = template.slice(0, at)
  const after = template.slice(at + 1)
  return { command: before + argument + after, words, before, after }
}
