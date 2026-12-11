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
// Yield between batches so first-time indexing cannot monopolize a long article.
export async function createTextIndex(
  article: Element,
  isCurrent: () => boolean = () => true,
) {
  const nodes: TextOffset[] = [];
  const pieces: string[] = [];
  let length = 0;
  let visited = 0;
  let deadline = performance.now() + 4;
  const accepted = new WeakMap<Element, boolean>();
  const walker = document.createTreeWalker(article, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    if (!isCurrent()) return;
    const node = walker.currentNode as Text;
    const parent = node.parentElement;
    if (parent) {
      let visible = accepted.get(parent);
      if (visible === undefined) {
        visible =
          !parent.closest(
            'script,style,textarea,button,.code-lab,.header-anchor,.line-numbers-wrapper,[aria-hidden="true"]',
          ) && !!parent.getClientRects().length;
        accepted.set(parent, visible);
      }
      if (visible) {
        const start = length;
        length += node.data.length;
        pieces.push(node.data);
        nodes.push({node, start, end: length});
      }
    }
    if (++visited % 128 === 0 || performance.now() >= deadline) {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      if (!isCurrent()) return;
      deadline = performance.now() + 4;
    }
  }
  return {text: pieces.join(''), nodes};
}
