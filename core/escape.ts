// WHY: one shared definition so the redaction pass and its tests cannot disagree on what counts as a terminal code.
export const TERMINAL_CODE = /\x1b\[[0-9;:]*m|\x1b\[[0-9]*K|\x1b\][^\r\n\x07\x1b\x9c]*(?:\x07|\x1b\\|\x9c)/g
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
export function hasTerminalCode(text: string): boolean {
  return text.includes(String.fromCharCode(27)) && text.search(TERMINAL_CODE) >= 0
}
