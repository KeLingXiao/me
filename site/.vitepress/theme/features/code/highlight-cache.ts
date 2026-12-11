export interface HighlightInput {
  code: string;
  language: string;
  channel: string;
}
// Cache completed results before the Worker boundary to avoid both computation
// and structured-clone traffic. Bound retained strings to roughly 4 MiB.
export function createHighlightCache(
  request: (input: HighlightInput, signal?: AbortSignal) => Promise<string>,
  budget = 4 * 1024 * 1024,
) {
  const entries: {
    code: string;
    language: string;
    html: string;
    bytes: number;
  }[] = [];
  let bytes = 0;
  return async (input: HighlightInput, signal?: AbortSignal) => {
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
    const index = entries.findIndex(
      (entry) => entry.language === input.language && entry.code === input.code,
    );
    if (index >= 0) {
      const [entry] = entries.splice(index, 1);
      entries.push(entry);
      return entry.html;
    }
    const html = await request(input, signal);
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
    const size = (input.code.length + input.language.length + html.length) * 2;
    // Concurrent requests may have completed the same entry already.
    if (
      size <= budget &&
      !entries.some(
        (entry) =>
          entry.language === input.language && entry.code === input.code,
      )
    ) {
      while (entries.length && (entries.length >= 6 || bytes + size > budget))
        bytes -= entries.shift()!.bytes;
      entries.push({
        code: input.code,
        language: input.language,
        html,
        bytes: size,
      });
      bytes += size;
    }
    return html;
  };
}
