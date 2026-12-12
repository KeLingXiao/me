export const searchExcludedSelector =
  'script,style,textarea,button,.code-lab,.header-anchor,.line-numbers-wrapper,[aria-hidden="true"]';
const excludedClasses = ['code-lab', 'header-anchor', 'line-numbers-wrapper'];
// Attribute changes on the exclusion boundary still matter: making previously
// indexed text hidden (or visible again) must invalidate its ranges.
export function affectsSearchIndex(records: MutationRecord[]) {
  return records.some((record) => {
    const element =
      record.target.nodeType === 1
        ? (record.target as Element)
        : record.target.parentElement;
    if (!element) return record.type !== 'attributes';
    const excluded = element.closest(searchExcludedSelector);
    if (excluded) {
      if (excluded !== element || record.type !== 'attributes') return false;
      if (element.matches('script,style,textarea,button')) return false;
      if (record.attributeName === 'class') {
        const oldClasses = new Set((record.oldValue || '').split(/\s+/));
        return (
          element.getAttribute('aria-hidden') !== 'true' &&
          !excludedClasses.some((name) => oldClasses.has(name))
        );
      }
      if (record.attributeName === 'aria-hidden')
        return (
          record.oldValue !== 'true' &&
          !excludedClasses.some((name) => element.classList.contains(name))
        );
      return false;
    }
    if (record.type === 'childList')
      return [...record.addedNodes, ...record.removedNodes].some((node) =>
        node.nodeType === 3
          ? !!node.textContent
          : node.nodeType === 1 &&
            !(node as Element).matches(searchExcludedSelector),
      );
    return true;
  });
}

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
          !parent.closest(searchExcludedSelector) &&
          !!parent.getClientRects().length;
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
