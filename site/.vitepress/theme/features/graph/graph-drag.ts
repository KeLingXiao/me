import type {LayoutNode, GraphEdge} from './graph-layout.ts';
export function createDragSimulation(nodes: LayoutNode[], edges: GraphEdge[]) {
  const anchors = new Map(nodes.map((n) => [n.id, {x: n.x, y: n.y}]));
  const lookup = new Map(nodes.map((n) => [n.id, n]));
  const springs = edges.flatMap((e) => {
    const a = lookup.get(e.from),
      b = lookup.get(e.to);
    return a && b
      ? [{a, b, length: Math.max(40, Math.hypot(b.x - a.x, b.y - a.y))}]
      : [];
  });
  nodes.forEach((n) => {
    n.vx = n.vy = 0;
  });
  const forces = new Map(nodes.map((n) => [n.id, {x: 0, y: 0}]));
  return {
    step(dt: number, pinned?: string) {
      const step = Math.max(0.1, Math.min(2, dt * 60));
      for (const force of forces.values()) force.x = force.y = 0;
      for (const {a, b, length} of springs) {
        const dx = b.x - a.x,
          dy = b.y - a.y,
          d = Math.max(1, Math.hypot(dx, dy));
        const f = (d - length) * 0.045,
          ax = (dx / d) * f,
          ay = (dy / d) * f;
        forces.get(a.id)!.x += ax;
        forces.get(a.id)!.y += ay;
        forces.get(b.id)!.x -= ax;
        forces.get(b.id)!.y -= ay;
      }
      const cells = new Map<string, number[]>();
      nodes.forEach((node, index) => {
        const key = `${Math.floor(node.x / 75)},${Math.floor(node.y / 75)}`;
        const cell = cells.get(key);
        if (cell) cell.push(index);
        else cells.set(key, [index]);
      });
      for (let i = 0; i < nodes.length; i++) {
        const cx = Math.floor(nodes[i].x / 75),
          cy = Math.floor(nodes[i].y / 75);
        const nearby: number[] = [];
        for (let x = cx - 1; x <= cx + 1; x++)
          for (let y = cy - 1; y <= cy + 1; y++)
            for (const j of cells.get(`${x},${y}`) || [])
              if (j > i) nearby.push(j);
        nearby.sort((a, b) => a - b);
        for (const j of nearby) {
          const a = nodes[i],
            b = nodes[j],
            dx = b.x - a.x,
            dy = b.y - a.y;
          // Most nodes are far apart; avoid square roots for rejected pairs.
          if (dx * dx + dy * dy > 75 * 75) continue;
          const d = Math.max(1, Math.hypot(dx, dy));
          const force = (75 - d) * 0.012,
            fx = ((dx || 0.1) / d) * force,
            fy = ((dy || 0.1) / d) * force;
          forces.get(a.id)!.x -= fx;
          forces.get(a.id)!.y -= fy;
          forces.get(b.id)!.x += fx;
          forces.get(b.id)!.y += fy;
        }
      }
      let movement = 0;
      for (const n of nodes) {
        if (n.id === pinned) {
          n.vx = n.vy = 0;
          continue;
        }
        const anchor = anchors.get(n.id)!,
          f = forces.get(n.id)!;
        // A weak positional force preserves the independent constellations.
        n.vx =
          (n.vx + (f.x + (anchor.x - n.x) * 0.004) * step) *
          Math.pow(0.84, step);
        n.vy =
          (n.vy + (f.y + (anchor.y - n.y) * 0.004) * step) *
          Math.pow(0.84, step);
        n.x = Math.max(
          35,
          Math.min(965, n.x + Math.max(-12, Math.min(12, n.vx * step))),
        );
        n.y = Math.max(
          35,
          Math.min(765, n.y + Math.max(-12, Math.min(12, n.vy * step))),
        );
        movement = Math.max(movement, Math.abs(n.vx) + Math.abs(n.vy));
      }
      return movement;
    },
  };
}
