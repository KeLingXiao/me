let sequence = 0;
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
) {
  const result = pending.then(async () => {
    const {default: mermaid} = await import('mermaid');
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
    return mermaid.render(`site-mermaid-${++sequence}`, source);
  });
  pending = result.catch(() => {});
  return result;
}
