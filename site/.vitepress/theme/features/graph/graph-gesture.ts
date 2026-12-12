export interface GraphPoint {
  x: number;
  y: number;
}
export function pinchCamera(
  initial: {
    center: GraphPoint;
    distance: number;
    scale: number;
    offset: GraphPoint;
  },
  a: GraphPoint,
  b: GraphPoint,
) {
  const center = {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2};
  const scale = Math.max(
    0.5,
    Math.min(
      3,
      (initial.scale * Math.hypot(a.x - b.x, a.y - b.y)) /
        Math.max(1, initial.distance),
    ),
  );
  const ratio = scale / initial.scale;
  return {
    scale,
    x: center.x - 500 - (initial.center.x - 500 - initial.offset.x) * ratio,
    y: center.y - 400 - (initial.center.y - 400 - initial.offset.y) * ratio,
  };
}
