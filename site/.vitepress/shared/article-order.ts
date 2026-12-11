export const articleCollator = new Intl.Collator('zh-CN', {numeric: true});
export const displayTitle = (title: string) =>
  title.replace(/^\d+[.、_\s-]+/, '');
export function articleSource(url: string) {
  return decodeURIComponent(url)
    .replace(/^\/me(?=\/)/, '')
    .replace(/^\/notes\//, '')
    .replace(/\.(?:html|md|markdown)$/, '');
}
export const isOpening = (source: string) =>
  /(?:^|\/)readme(?:\.(?:md|markdown))?$/i.test(source);
export function compareArticles(a: {source: string}, b: {source: string}) {
  const left = a.source.split('/').at(-1)!,
    right = b.source.split('/').at(-1)!;
  if (isOpening(left) !== isOpening(right)) return isOpening(left) ? -1 : 1;
  const number = (name: string) => name.match(/^(\d+)[.、_\s-]/)?.[1];
  const first = number(left),
    second = number(right);
  if (first !== undefined && second !== undefined)
    return (
      Number(first) - Number(second) || articleCollator.compare(left, right)
    );
  if (first !== undefined) return -1;
  if (second !== undefined) return 1;
  return articleCollator.compare(left, right);
}
