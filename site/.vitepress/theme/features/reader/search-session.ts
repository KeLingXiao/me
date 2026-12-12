interface SearchInput {
  version: number;
  text: string;
  keyword: string;
}
type SearchRequest = (
  input: {version: number; keyword: string; text?: string},
  signal?: AbortSignal,
) => Promise<string>;
// Retain the article in the Worker, not in each keyword message. A missing
// version is expected after idle retirement and transparently uploads it again.
export function createSearchSession(request: SearchRequest) {
  let uploadedVersion: number | undefined;
  return async (
    {version, text, keyword}: SearchInput,
    signal?: AbortSignal,
  ): Promise<number[][]> => {
    const check = () => {
      if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
    };
    check();
    const input = {version, keyword};
    let result = JSON.parse(
      await request(
        uploadedVersion === version ? input : {...input, text},
        signal,
      ),
    );
    check();
    if (!Array.isArray(result) && result.missing === true) {
      result = JSON.parse(await request({...input, text}, signal));
      check();
    }
    if (!Array.isArray(result)) throw new Error('Invalid search response');
    uploadedVersion = version;
    return result;
  };
}
