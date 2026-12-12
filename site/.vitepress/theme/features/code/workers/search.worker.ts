let articleVersion: number | undefined;
let articleText = '';
self.onmessage = ({data}) => {
  try {
    const {text, keyword, version} = data.input;
    if (typeof text === 'string') {
      articleVersion = version;
      articleText = text;
    } else if (version !== articleVersion) {
      self.postMessage({id: data.id, result: JSON.stringify({missing: true})});
      return;
    }
    const pattern = new RegExp(
      keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      'gi',
    );
    const offsets: number[][] = [];
    for (const match of articleText.matchAll(pattern)) {
      offsets.push([match.index, match.index + match[0].length]);
      if (offsets.length === 500) break;
    }
    self.postMessage({id: data.id, result: JSON.stringify(offsets)});
  } catch (error) {
    self.postMessage({id: data.id, error: String(error)});
  }
};
