let sequence = 0
let pending: Promise<unknown> = Promise.resolve()

// Mermaid shares its configuration, so render diagrams in order when themes change.
export function renderMermaid(source: string, dark: boolean) {
  const result = pending.then(async () => {
    const { default: mermaid } = await import('mermaid')
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      suppressErrorRendering: true,
      theme: dark ? 'dark' : 'default',
      fontFamily: 'sans-serif'
    })
    return mermaid.render(`site-mermaid-${++sequence}`, source)
  })
  pending = result.catch(() => {})
  return result
}
