import {
  createLayout,
  stepLayout,
  type GraphNode,
  type GraphEdge,
} from './graph-layout';
const centers = [
  [200, 200],
  [480, 140],
  [560, 390],
  [800, 210],
  [790, 600],
  [460, 650],
  [180, 560],
];
const topicIds = [
  'algorithms',
  'fundamentals',
  'frontend',
  'languages',
  'backend',
  'ai',
  'engineering',
];
export function createConstellation<T extends GraphNode & {topic: string}>(
  source: T[],
  edges: GraphEdge[],
) {
  const nodes = createLayout(source, edges);
  for (let i = 0; i < 400; i++) stepLayout(nodes, edges);
  for (const n of nodes) {
    const [x, y] = centers[Math.max(0, topicIds.indexOf(n.topic))];
    n.x = x + (n.x - 500) * 0.42;
    n.y = y + (n.y - 400) * 0.42;
  }
  // Resolve labels without pulling the independent star clusters to a center.
  for (let t = 0; t < 180; t++) {
    for (let i = 0; i < nodes.length; i++)
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i],
          b = nodes[j],
          dx = b.x - a.x,
          dy = b.y - a.y;
        const w =
          (Math.min(a.title.length, 16) + Math.min(b.title.length, 16)) * 3.2 +
          22;
        if (Math.abs(dx) < w && Math.abs(dy) < 44) {
          const shift = (44 - Math.abs(dy)) * 0.24,
            sign = dy >= 0 ? 1 : -1;
          a.y -= shift * sign;
          b.y += shift * sign;
        }
      }
    nodes.forEach((n) => {
      n.x = Math.max(90, Math.min(910, n.x));
      n.y = Math.max(70, Math.min(730, n.y));
    });
  }
  return nodes;
}
export function neighborhood(id: string, edges: GraphEdge[]) {
  const first = new Set<string>(),
    second = new Set<string>();
  for (const e of edges) {
    if (e.from === id) first.add(e.to);
    if (e.to === id) first.add(e.from);
  }
  for (const e of edges) {
    if (first.has(e.from) && e.to !== id && !first.has(e.to)) second.add(e.to);
    if (first.has(e.to) && e.from !== id && !first.has(e.from))
      second.add(e.from);
  }
  return {first, second};
}
export function gravityPositions(id: string, edges: GraphEdge[]) {
  const {first, second} = neighborhood(id, edges);
  const positions = new Map([[id, {x: 500, y: 400}]]);
  for (const [set, rx, ry] of [
    [first, 190, 170],
    [second, 350, 310],
  ] as const) {
    [...set].sort().forEach((key, i) => {
      const angle = -Math.PI / 2 + (i / set.size) * Math.PI * 2;
      positions.set(key, {
        x: 500 + Math.cos(angle) * rx,
        y: 400 + Math.sin(angle) * ry,
      });
    });
  }
  return positions;
}
