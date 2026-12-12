import {splitHighlightedLines} from './editor-window.ts';
export interface HighlightWindowRequest {
  document: string;
  language: string;
  channel: string;
  start: number;
  end: number;
  code?: string;
}
// Retain grammar-correct whole-document output in the Worker; only viewport
// HTML crosses the Worker boundary. LRU limits both document count and strings.
export function createHighlightDocuments(budget = 16 * 1024 * 1024) {
  const documents = new Map<
    string,
    {
      lines: NonNullable<ReturnType<typeof splitHighlightedLines>>;
      bytes: number;
    }
  >();
  let bytes = 0;
  return (
    input: HighlightWindowRequest,
    render: (code: string, language: string) => string,
  ) => {
    let document = documents.get(input.document);
    if (!document) {
      if (input.code === undefined) return JSON.stringify({missing: true});
      const html = render(input.code, input.language);
      const lines = splitHighlightedLines(html);
      if (!lines) throw new Error('Invalid highlight output');
      document = {lines, bytes: html.length * 2};
      if (document.bytes <= budget) {
        while (
          documents.size &&
          (documents.size >= 6 || bytes + document.bytes > budget)
        ) {
          const key = documents.keys().next().value!;
          bytes -= documents.get(key)!.bytes;
          documents.delete(key);
        }
        documents.set(input.document, document);
        bytes += document.bytes;
      }
    } else {
      documents.delete(input.document);
      documents.set(input.document, document);
    }
    const start = Math.max(0, Math.floor(input.start));
    const end = Math.max(start, Math.floor(input.end));
    const {prefix, lines, suffix} = document.lines;
    return JSON.stringify({
      html: prefix + lines.slice(start, end).join('\n') + suffix,
    });
  };
}
