self.onmessage = ({data}) => {
  try {
    const {text, keyword} = data.input;
    const pattern = new RegExp(
      keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      'gi',
    );
    const offsets: number[][] = [];
    for (const match of text.matchAll(pattern)) {
      offsets.push([match.index, match.index + match[0].length]);
      if (offsets.length === 500) break;
    }
    self.postMessage({id: data.id, result: JSON.stringify(offsets)});
  } catch (error) {
    self.postMessage({id: data.id, error: String(error)});
  }
};
