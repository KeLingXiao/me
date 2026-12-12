import type {HighlightInput} from './highlight-cache';
import type {HighlightWindowRequest} from './highlight-documents';
export function createHighlightWindowRequest(
  request: (
    input: HighlightWindowRequest,
    signal?: AbortSignal,
  ) => Promise<string>,
) {
  let sequence = 0;
  const documents: {id: string; code: string; language: string}[] = [];
  return async (input: HighlightInput, signal?: AbortSignal) => {
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
    const found = documents.findIndex(
      (item) => item.code === input.code && item.language === input.language,
    );
    const known = found >= 0;
    const document = known
      ? documents.splice(found, 1)[0]
      : {id: String(++sequence), code: input.code, language: input.language};
    documents.push(document);
    while (
      documents.length > 6 ||
      (documents.length > 1 &&
        documents.reduce((sum, item) => sum + item.code.length * 2, 0) >
          4 * 1024 * 1024)
    )
      documents.shift();
    const message = {
      document: document.id,
      channel: input.channel,
      language: input.language,
      start: input.start ?? 0,
      end: input.end ?? Number.MAX_SAFE_INTEGER,
    };
    let reply = JSON.parse(
      await request({...message, ...(known ? {} : {code: input.code})}, signal),
    );
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
    if (reply.missing)
      reply = JSON.parse(await request({...message, code: input.code}, signal));
    if (typeof reply.html !== 'string')
      throw new Error('Missing highlight result');
    return reply.html as string;
  };
}
