let sequence = 0;
type RenderJob = {
  promise: Promise<{svg: string}>;
  consumers: (() => boolean)[];
  settled: boolean;
};
const cache = new Map<string, RenderJob>();
let pending: Promise<unknown> = Promise.resolve();

export type DiagramStyle = 'modern' | 'classic' | 'sketch';

export function diagramPalette(element: HTMLElement) {
  const style = getComputedStyle(element);
  const token = (name: string) => style.getPropertyValue(name).trim();
  return {
    brand: token('--vp-c-brand-1'),
    background: token('--vp-c-bg'),
    surface: token('--vp-c-bg-soft'),
    border: token('--vp-c-border'),
    text: token('--vp-c-text-1'),
    muted: token('--vp-c-text-2'),
    font: token('--vp-font-family-base'),
  };
}

// Mermaid shares its configuration, so render diagrams in order when themes change.
export function renderMermaid(
  source: string,
  dark: boolean,
  look: DiagramStyle,
  palette: ReturnType<typeof diagramPalette>,
  isCurrent: () => boolean = () => true,
) {
  const key = JSON.stringify([source, dark, look, palette]);
  const cached = cache.get(key);
  if (cached) {
    if (!cached.settled) cached.consumers.push(isCurrent);
    return cached.promise.then((result) => ({
      svg: result.svg.replace(
        /site-mermaid-\d+/g,
        `site-mermaid-${++sequence}`,
      ),
    }));
  }
  const consumers = [isCurrent];
  const checkCurrent = () => {
    if (!consumers.some((current) => current()))
      throw new Error('Diagram render superseded');
  };
  const result = pending.then(async () => {
    checkCurrent();
    const {default: mermaid} = await import('mermaid');
    checkCurrent();
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      suppressErrorRendering: true,
      theme: 'base',
      look: look === 'sketch' ? 'handDrawn' : 'classic',
      fontFamily: palette.font,
      themeVariables: {
        darkMode: dark,
        background: palette.background,
        primaryColor: palette.surface,
        primaryBorderColor: palette.brand,
        primaryTextColor: palette.text,
        secondaryColor: palette.background,
        secondaryBorderColor: palette.border,
        secondaryTextColor: palette.text,
        tertiaryColor: palette.surface,
        tertiaryTextColor: palette.text,
        lineColor: palette.muted,
        textColor: palette.text,
        edgeLabelBackground: palette.background,
        mainBkg: palette.surface,
        nodeBorder: palette.brand,
        clusterBkg: palette.background,
        clusterBorder: palette.border,
        titleColor: palette.text,
        fontSize: '14px',
      },
      flowchart: {
        htmlLabels: false,
        curve: look === 'modern' ? 'basis' : 'linear',
        nodeSpacing: 48,
        rankSpacing: 64,
      },
      themeCSS:
        look === 'modern' ? '.node rect.basic { rx: 10px; ry: 10px; }' : '',
    });
    // Mermaid measures SVG text in the DOM. Keep its temporary drawing out of
    // the page flow and invisible until the finished SVG replaces the graph.
    const container = document.createElement('div');
    container.setAttribute('aria-hidden', 'true');
    Object.assign(container.style, {
      position: 'fixed',
      top: '0',
      left: '0',
      width: '100%',
      visibility: 'hidden',
      pointerEvents: 'none',
      zIndex: '-1',
    });
    document.body.append(container);
    try {
      return await mermaid.render(
        `site-mermaid-${++sequence}`,
        source,
        container,
      );
    } finally {
      container.remove();
    }
  });
  const job = {promise: result, consumers, settled: false};
  cache.set(key, job);
  if (cache.size > 32) cache.delete(cache.keys().next().value!);
  void result.catch(() => {
    if (cache.get(key) === job) cache.delete(key);
  });
  void result.then(
    () => {
      job.settled = true;
      consumers.length = 0;
    },
    () => {
      job.settled = true;
      consumers.length = 0;
    },
  );
  pending = result.catch(() => {});
  return result;
}
