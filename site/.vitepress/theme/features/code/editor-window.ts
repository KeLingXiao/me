// Must match the editor's fixed 24px line height and 12px padding.
export const editorLineHeight = 24;
export function editorWindow(count: number, scrollTop: number, height: number) {
  const start = Math.max(
    0,
    Math.min(
      count - 1,
      Math.floor(Math.max(0, scrollTop - 12) / editorLineHeight) - 8,
    ),
  );
  const end = Math.min(
    count,
    start + Math.ceil(Math.max(24, height) / editorLineHeight) + 17,
  );
  return {
    start,
    end,
    offset: start * editorLineHeight,
    numbers: Array.from({length: end - start}, (_, index) => start + index + 1),
  };
}
export function splitHighlightedLines(html: string) {
  const match = html.match(
    /^([\s\S]*?<code[^>]*>)([\s\S]*?)(<\/code>[\s\S]*)$/,
  );
  if (!match) return undefined;
  // Shiki emits one balanced span per line. Tokenization stays whole-document
  // so multiline strings/comments keep their grammar state across the window.
  return {prefix: match[1], lines: match[2].split('\n'), suffix: match[3]};
}
