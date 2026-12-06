export interface DiagramPlayback {
  total: number;
  phase: string;
  selected: string;
  connections: string[];
}
export const emptyPlayback = (): DiagramPlayback => ({
  total: 0,
  phase: '',
  selected: '',
  connections: [],
});

const NS = 'http://www.w3.org/2000/svg';
const timing = {
  lead: 250,
  travel: 2200,
  round: 1100,
  back: 1800,
  interval: 1500,
  receive: 900,
};
const streamPacketCount = 3;
interface NodeRecord {
  id: string;
  name: string;
  element: SVGGElement;
  bounds: DOMRect;
  reception?: SVGGElement;
  ring?: SVGRectElement;
  badge?: SVGGElement;
}
interface EdgeRecord {
  path: SVGPathElement;
  track: SVGPathElement;
  label?: SVGGElement;
  layer: SVGGElement;
  from?: NodeRecord;
  to?: NodeRecord;
  particles: {element: SVGCircleElement; reverse: boolean}[];
  length: number;
  name: string;
  bidirectional: boolean;
  stream: boolean;
  duration: number;
}

// One playhead per diagram. Hover/focus only affect emphasis, never scheduling.
export function createDiagramPlayer(
  svg: SVGSVGElement,
  viewport: HTMLElement,
  publish: (state: DiagramPlayback) => void,
) {
  const abort = new AbortController();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let time = 0,
    playing = !reduced.matches,
    visible = true,
    disposed = false;
  let selected = '',
    hovered = '',
    phase = '',
    lastEmission = '',
    frame = 0,
    previous = 0;
  const listen = (element: EventTarget, name: string, handler: EventListener) =>
    element.addEventListener(name, handler, {signal: abort.signal});
  const shape = <K extends keyof SVGElementTagNameMap>(
    tag: K,
    attrs: Record<string, string> = {},
  ) => {
    const element = document.createElementNS(NS, tag);
    for (const [key, value] of Object.entries(attrs))
      element.setAttribute(key, value);
    return element;
  };
  const nodes: NodeRecord[] = [
    ...svg.querySelectorAll<SVGGElement>('.node, .rough-node'),
  ].map((element) => {
    element.classList.add('md-node');
    return {
      element,
      id: element.id.replace(`${svg.id}-flowchart-`, '').replace(/-\d+$/, ''),
      name:
        element.querySelector('.nodeLabel')?.textContent?.trim() ||
        element.textContent?.trim() ||
        '节点',
      bounds: element.getBBox(),
    };
  });
  const handDrawn = nodes.some((node) =>
    node.element.classList.contains('rough-node'),
  );
  const nearest = (
    path: SVGPathElement,
    distance: number,
    endpoint?: {x: number; y: number},
  ) => {
    const matrix = path.getScreenCTM();
    if (!matrix) return undefined;
    const point = endpoint || path.getPointAtLength(distance);
    const screen = new DOMPoint(point.x, point.y).matrixTransform(matrix);
    let closest: NodeRecord | undefined,
      minimum = Infinity;
    for (const node of nodes) {
      const box = node.element.getBoundingClientRect();
      const delta = Math.hypot(
        Math.max(box.left - screen.x, 0, screen.x - box.right),
        Math.max(box.top - screen.y, 0, screen.y - box.bottom),
      );
      if (delta < minimum) {
        minimum = delta;
        closest = node;
      }
    }
    return closest;
  };
  const labels = [...svg.querySelectorAll<SVGGElement>('.edgeLabel')];
  const edges: EdgeRecord[] = [
    ...svg.querySelectorAll<SVGPathElement>('.flowchart-link'),
  ].map((path) => {
    const label = labels.find(
      (item) =>
        item.querySelector('[data-id]')?.getAttribute('data-id') ===
        path.getAttribute('data-id'),
    );
    let points: {x: number; y: number}[] = [];
    try {
      const decoded = JSON.parse(atob(path.getAttribute('data-points') || ''));
      if (
        Array.isArray(decoded) &&
        decoded.every(
          (point) => Number.isFinite(point.x) && Number.isFinite(point.y),
        )
      )
        points = decoded;
    } catch {
      /* Fall back to SVG geometry for diagrams without layout metadata. */
    }
    let track = path;
    if (handDrawn && points.length > 1) {
      // Rough strokes retrace each segment. Follow the layout centerline instead.
      track = shape('path', {
        d: points
          .map((point, index) => `${index ? 'L' : 'M'}${point.x},${point.y}`)
          .join(' '),
        visibility: 'hidden',
        'aria-hidden': 'true',
      });
      path.after(track);
    }
    const length = track.getTotalLength(),
      name = label?.textContent?.trim() || '';
    const end =
      !!path.getAttribute('marker-end') &&
      path.getAttribute('marker-end') !== 'none';
    const start =
      !!path.getAttribute('marker-start') &&
      path.getAttribute('marker-start') !== 'none';
    const layer = shape('g', {class: 'md-flow', 'aria-hidden': 'true'});
    path.after(layer);
    const directions = [...(end ? [false] : []), ...(start ? [true] : [])];
    const particles = directions.map((reverse) => {
      const element = shape('circle', {
        r: '3.5',
        visibility: 'hidden',
        'data-direction': reverse ? 'reverse' : 'forward',
      });
      layer.append(element);
      return {element, reverse};
    });
    return {
      path,
      track,
      label,
      length,
      name,
      layer,
      particles,
      from: nearest(path, 0, points[0]),
      to: nearest(path, path.getTotalLength(), points.at(-1)),
      bidirectional: start && end,
      stream: /SSE/i.test(name),
      duration: /SSE/i.test(name) ? 5400 : 3600,
    };
  });
  // Preserve the explanatory order for the original architecture; other diagrams use source order.
  const story = [
    ['Client', 'Server', /REST/i],
    ['Server', 'Database', /Prisma/i],
    ['Server', 'Provider', /Model SDK/i],
    ['Server', 'Client', /SSE/i],
  ] as const;
  const matched = story.map(([from, to, label]) =>
    edges.find(
      (edge) =>
        edge.from?.id === from && edge.to?.id === to && label.test(edge.name),
    ),
  );
  const ordered = matched.every(Boolean)
    ? [
        ...(matched as EdgeRecord[]),
        ...edges.filter((edge) => !matched.includes(edge)),
      ]
    : edges;
  const playable = ordered.filter((edge) => edge.particles.length);
  const total = playable.reduce((sum, edge) => sum + edge.duration, 0);
  const locate = () => {
    let local = Math.min(time, total);
    for (let index = 0; index < playable.length; index++) {
      if (local < playable[index].duration || index === playable.length - 1)
        return {index, local};
      local -= playable[index].duration;
    }
    return {index: -1, local: 0};
  };
  const snapshot = (): DiagramPlayback => {
    const active = nodes.find((node) => node.id === (hovered || selected));
    const related = active
      ? edges.filter((item) => item.from === active || item.to === active)
      : [];
    return {
      total,
      phase,
      selected: active?.name || '',
      connections: related.map(
        (item) =>
          `${item.name || '连接'} ${item.bidirectional ? '↔' : item.from === active ? '→' : '←'} ${(item.from === active ? item.to : item.from)?.name || ''}`,
      ),
    };
  };
  function emit(force = false) {
    const state = snapshot();
    const key = `${state.phase}:${hovered}:${selected}`;
    if (force || key !== lastEmission) {
      lastEmission = key;
      publish(state);
    }
  }
  function emphasize() {
    const active = hovered || selected;
    const related = edges.filter(
      (edge) => edge.from?.id === active || edge.to?.id === active,
    );
    const connected = new Set(
      related.flatMap((edge) => [edge.from?.id, edge.to?.id]),
    );
    connected.add(active);
    const focused = !!active;
    nodes.forEach((node) => {
      node.element.classList.toggle(
        'md-muted',
        focused && !connected.has(node.id),
      );
      node.element.classList.toggle('md-selected', node.id === selected);
      node.element.setAttribute('aria-pressed', String(node.id === selected));
    });
    edges.forEach((edge) =>
      [edge.path, edge.label, edge.layer].forEach((element) =>
        element?.classList.toggle(
          'md-muted',
          focused && !related.includes(edge),
        ),
      ),
    );
  }
  function paint() {
    edges.forEach((edge) =>
      edge.particles.forEach((particle) =>
        particle.element.setAttribute('visibility', 'hidden'),
      ),
    );
    const strengths = new Map<NodeRecord, number>();
    const {index, local} = locate(),
      edge = playable[index];
    phase = !total ? 'Mermaid 图表' : time >= total ? '等待下一轮' : '';
    if (edge && time < total) {
      phase = `${edge.name || '连接'} · 间隔`;
      let moving = false,
        recipientName = '';
      for (const particle of edge.particles) {
        const count =
          edge.stream && !edge.bidirectional ? streamPacketCount : 1;
        for (let packet = 0; packet < count; packet++) {
          const start = edge.bidirectional
            ? particle.reverse
              ? timing.back
              : timing.lead
            : timing.lead + (edge.stream ? packet * timing.interval : 0);
          const duration =
            edge.bidirectional || edge.stream ? timing.round : timing.travel;
          const age = local - start - duration;
          const recipient = particle.reverse ? edge.from : edge.to;
          if (recipient && age >= 0 && age < timing.receive) {
            strengths.set(
              recipient,
              Math.max(strengths.get(recipient) || 0, 1 - age / timing.receive),
            );
            recipientName = recipient.name;
          }
          const progress = (local - start) / duration;
          if (progress < 0 || progress >= 1 || reduced.matches) continue;
          const point = edge.track.getPointAtLength(
            edge.length * (particle.reverse ? 1 - progress : progress),
          );
          particle.element.setAttribute('cx', String(point.x));
          particle.element.setAttribute('cy', String(point.y));
          particle.element.setAttribute('visibility', 'visible');
          moving = true;
          phase = `${edge.name || '连接'} · ${edge.stream ? `分片 ${packet + 1}/${count}` : particle.reverse ? '返回' : '发出'}`;
        }
      }
      if (!moving && recipientName) phase = `${recipientName} · 已接收`;
    }
    for (const node of nodes) {
      const strength = strengths.get(node) || 0;
      node.element.classList.toggle('md-receiving', strength > 0);
      node.reception!.style.opacity = strength
        ? String(reduced.matches ? 1 : 0.45 + strength * 0.55)
        : '0';
      const expansion = 5 + (reduced.matches ? 0 : (1 - strength) * 4);
      for (const [key, value] of Object.entries({
        x: node.bounds.x - expansion,
        y: node.bounds.y - expansion,
        width: node.bounds.width + expansion * 2,
        height: node.bounds.height + expansion * 2,
      }))
        node.ring!.setAttribute(key, String(value));
    }
  }
  function clock() {
    cancelAnimationFrame(frame);
    if (
      disposed ||
      !playing ||
      !visible ||
      document.hidden ||
      !total ||
      reduced.matches
    )
      return;
    previous = performance.now();
    frame = requestAnimationFrame(tick);
  }
  function tick(now: number) {
    time += Math.min(100, now - previous);
    previous = now;
    if (time >= total + 600) time %= total + 600;
    paint();
    emit();
    if (playing && visible && !document.hidden && !disposed)
      frame = requestAnimationFrame(tick);
  }
  function refresh() {
    emphasize();
    paint();
    emit(true);
    clock();
  }
  nodes.forEach((node) => {
    const {element, bounds} = node;
    element.setAttribute('tabindex', '0');
    element.setAttribute('role', 'button');
    element.setAttribute('aria-label', `${node.name}，查看关联连接`);
    const reception = shape('g', {
      class: 'md-reception',
      'aria-hidden': 'true',
    });
    const ring = shape('rect', {class: 'md-reception-ring', rx: '7'});
    const badge = shape('g', {
      class: 'md-reception-badge',
      transform: `translate(${bounds.x + bounds.width - 52},${bounds.y - 22})`,
    });
    const background = shape('rect', {width: '56', height: '20', rx: '5'});
    const text = shape('text', {x: '28', y: '14', 'text-anchor': 'middle'});
    text.textContent = '已接收';
    badge.append(background, text);
    reception.append(ring, badge);
    element.append(reception);
    node.reception = reception;
    node.ring = ring;
    node.badge = badge;
    const focus = () => {
      hovered = node.id;
      emphasize();
      emit(true);
    };
    const blur = () => {
      hovered = '';
      emphasize();
      emit(true);
    };
    const select = () => {
      selected = selected === node.id ? '' : node.id;
      hovered = '';
      refresh();
    };
    listen(element, 'pointerenter', focus);
    listen(element, 'pointerleave', blur);
    listen(element, 'focus', focus);
    listen(element, 'blur', blur);
    listen(element, 'click', ((event: MouseEvent) => {
      event.stopPropagation();
      select();
    }) as EventListener);
    listen(element, 'keydown', ((event: KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        event.stopPropagation();
        select();
      }
    }) as EventListener);
  });
  // Make room for reception badges, including nodes against the SVG's top edge.
  const box = svg.viewBox.baseVal;
  if (box.width && box.height)
    svg.setAttribute(
      'viewBox',
      `${box.x - 16} ${box.y - 30} ${box.width + 32} ${box.height + 46}`,
    );
  const observer = new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    clock();
  });
  observer.observe(viewport);
  listen(document, 'visibilitychange', clock);
  listen(reduced, 'change', () => {
    playing = !reduced.matches;
    paint();
    clock();
  });
  refresh();
  return {
    leave() {
      selected = hovered = '';
      refresh();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      abort.abort();
    },
  };
}
