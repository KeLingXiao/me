export interface TextOffset {
  node: Text;
  start: number;
  end: number;
}
export function findOffset(
  nodes: TextOffset[],
  offset: number,
  inclusive = false,
) {
  let low = 0,
    high = nodes.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (inclusive ? nodes[middle].end < offset : nodes[middle].end <= offset)
      low = middle + 1;
    else high = middle;
  }
  return nodes[low];
}
export function createTextIndex(article: Element) {
  const nodes: TextOffset[] = [];
  const pieces: string[] = [];
  let length = 0;
  const walker = document.createTreeWalker(article, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      return !parent ||
        parent.closest(
          'script,style,textarea,button,.code-lab,.header-anchor,.line-numbers-wrapper,[aria-hidden="true"]',
        ) ||
        !parent.getClientRects().length
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT;
    },
  });
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const start = length;
    length += node.data.length;
    pieces.push(node.data);
    nodes.push({node, start, end: length});
  }
  return {text: pieces.join(''), nodes};
}
