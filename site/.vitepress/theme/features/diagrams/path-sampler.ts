export function createPathSampler(
  path: Pick<SVGPathElement, 'getPointAtLength'>,
  length: number,
) {
  let points: {x: number; y: number}[] | undefined;
  return (progress: number) => {
    const value = Math.max(0, Math.min(1, progress));
    if (!points) {
      const segments = Math.max(1, Math.min(512, Math.ceil(length / 3)));
      points = Array.from({length: segments + 1}, (_, index) => {
        const point = path.getPointAtLength((length * index) / segments);
        return {x: point.x, y: point.y};
      });
    }
    const position = value * (points.length - 1);
    const index = Math.min(points.length - 2, Math.floor(position));
    const a = points[index],
      b = points[index + 1],
      ratio = position - index;
    return {x: a.x + (b.x - a.x) * ratio, y: a.y + (b.y - a.y) * ratio};
  };
}
