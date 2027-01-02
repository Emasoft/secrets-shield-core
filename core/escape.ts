// WHY: one shared definition so the redaction pass and its tests cannot disagree on what counts as a terminal code.
// WHY the written forms (TRDD-Z5T7IXAW, OPEN DEFECTS 2026-12-19 item 1): serialized text carries a colour or erase code as the text backslash-u001b (or U001B), x1b, 033 or e, with no ESC byte,
// so a password value after such a code stayed visible. They are matched like the real codes (same parameters, same m and K endings), so the pass strips and re-appends them the same way.
// WHY the charset switch (TRDD-Z5T7IXAW, ISSUE 18 SPEC 2026-12-19): tput sgr0 in xterm prints ESC ( B, and a second consumer measured a token right after it left visible,
// because the B glues to the token and no word boundary is left. Only that measured shape (a real ESC byte, then ( then B) is stripped and re-appended like a colour code;
// other designators and the written forms of ESC ( B are not matched (scope set by the main agent 2026-12-19). A (B without ESC is ordinary text such as (B) and is never matched.
export const TERMINAL_CODE =
  /\x1b\[[0-9;:]*m|\x1b\[[0-9]*K|\x1b\][^\r\n\x07\x1b\x9c]*(?:\x07|\x1b\\|\x9c)|\x1b\(B|\\(?:[uU]001[bB]|x1[bB]|033|e)\[[0-9;:]*m|\\(?:[uU]001[bB]|x1[bB]|033|e)\[[0-9]*K/g
// WHY: the pass must see the text a reader sees, and the index map is what puts each mark back on the raw input.
export function stripTerminalCodes(text: string): { clean: string; at: number[] } {
  let clean = ''
  const at: number[] = []
  let from = 0
  for (const code of text.matchAll(TERMINAL_CODE)) {
    const start = code.index ?? 0
    for (let i = from; i < start; i++) {
      clean += text[i]
      at.push(i)
    }
    from = start + code[0].length
  }
  for (let i = from; i < text.length; i++) {
    clean += text[i]
    at.push(i)
  }
  return { clean, at }
}
// WHY: a text without ESC cannot hold a terminal code, so the cheap includes test skips the pattern on most lines.
// WHY the backslash too (TRDD-Z5T7IXAW): a written code (backslash-u001b, x1b, 033, e) holds no ESC byte, only a backslash, so a text with either one goes on to the pattern.
export function hasTerminalCode(text: string): boolean {
  return (text.includes(String.fromCharCode(27)) || text.includes(String.fromCharCode(92))) && text.search(TERMINAL_CODE) >= 0
}
