import {createLayout, stepLayout} from './graph-layout.ts';

type Node = {id: string; title: string};
type Edge = {from: string; to: string; kind?: string};

// Strength measures recorded graph structure, not semantic similarity.
// Reference=1, prerequisite=1.5; reverse links accumulate. Shared neighbors
// contribute Jaccard overlap only to pairs that already have a recorded edge.
export function createHeroGraph(source: Node[], relations: Edge[]) {
  const ids = new Set(source.map((node) => node.id));
  const neighbors = new Map(source.map((node) => [node.id, new Set<string>()]));
  const pairs = new Map<string, {from: string; to: string; evidence: number}>();
  for (const edge of relations) {
    if (edge.from === edge.to || !ids.has(edge.from) || !ids.has(edge.to))
      continue;
    const [from, to] = [edge.from, edge.to].sort();
    const key = JSON.stringify([from, to]);
    const pair = pairs.get(key) || {from, to, evidence: 0};
    pair.evidence += edge.kind === 'prerequisite' ? 1.5 : 1;
    pairs.set(key, pair);
    neighbors.get(from)!.add(to);
    neighbors.get(to)!.add(from);
  }
  const weighted = [...pairs.values()].map((edge) => {
    const a = neighbors.get(edge.from)!,
      b = neighbors.get(edge.to)!;
    const common = [...a].filter((id) => b.has(id)).length;
    const overlap = common / Math.max(1, new Set([...a, ...b]).size);
    return {...edge, weight: edge.evidence + overlap};
  });
  const score = new Map(source.map((node) => [node.id, 0]));
  weighted.forEach((edge) => {
    score.set(edge.from, score.get(edge.from)! + edge.weight);
    score.set(edge.to, score.get(edge.to)! + edge.weight);
  });
  const selected = [...source]
    .filter((node) => score.get(node.id)! > 0)
    .sort(
      (a, b) => score.get(b.id)! - score.get(a.id)! || a.id.localeCompare(b.id),
    )
    .slice(0, 16);
  const selectedIds = new Set(selected.map((node) => node.id));
  const edges = weighted
    .filter((edge) => selectedIds.has(edge.from) && selectedIds.has(edge.to))
    .sort(
      (a, b) =>
        b.weight - a.weight ||
        a.from.localeCompare(b.from) ||
        a.to.localeCompare(b.to),
    );
  // Repeated spring constraints pull stronger relationships closer together.
  const springs = edges.flatMap((edge) =>
    Array.from({length: Math.round(edge.weight * 3)}, () => edge),
  );
  const layout = createLayout(
    [...selected].sort((a, b) => a.id.localeCompare(b.id)),
    springs,
  );
  for (let i = 0; i < 450; i++) stepLayout(layout, springs);
  const xs = layout.map((node) => node.x),
    ys = layout.map((node) => node.y);
  const minX = Math.min(...xs),
    minY = Math.min(...ys);
  const width = Math.max(1, Math.max(...xs) - minX),
    height = Math.max(1, Math.max(...ys) - minY);
  const strongest = Math.max(1, ...score.values());
  const nodes = layout.map((node) => ({
    ...node,
    label: node.title.replace(/\.html$/, ''),
    x: 160 + ((node.x - minX) / width) * 780,
    y: 360 + ((node.y - minY) / height) * 400,
    active: node.id === selected[0]?.id,
    importance: score.get(node.id)! / strongest,
  }));
  const lookup = new Map(nodes.map((node) => [node.id, node]));
  const maxWeight = Math.max(1, ...edges.map((edge) => edge.weight));
  return {
    nodes,
    edges: edges.map((edge, index) => ({
      ...edge,
      a: lookup.get(edge.from)!,
      b: lookup.get(edge.to)!,
      strength: edge.weight / maxWeight,
      duration: 18 / Math.sqrt(edge.weight),
      delay: -index * 2.3,
    })),
  };
}
