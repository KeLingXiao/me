import {getHighlighter} from '../highlighter';
import {createHighlightDocuments} from '../highlight-documents';
const documents = createHighlightDocuments();
const latest = new Map<string, number>();
self.onmessage = async ({data}) => {
  const channel = data.input.channel;
  latest.set(channel, data.id);
  try {
    const engine = await getHighlighter(data.input.language);
    if (latest.get(channel) !== data.id) return;
    const result = documents(data.input, (code, language) =>
      engine.codeToHtml(code + '\n', {
        lang: language,
        themes: {light: 'github-light', dark: 'github-dark'},
      }),
    );
    self.postMessage({id: data.id, result});
    latest.delete(channel);
  } catch (error) {
    self.postMessage({id: data.id, error: String(error)});
  } finally {
    if (latest.get(channel) === data.id) latest.delete(channel);
  }
};
