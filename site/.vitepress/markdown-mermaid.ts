import type { MarkdownRenderer } from 'vitepress'

export function mermaidDiagrams(md: MarkdownRenderer) {
  const renderFence = md.renderer.rules.fence!
  md.renderer.rules.fence = (tokens, index, options, env, renderer) => {
    if (tokens[index].info.trim().split(/\s+/)[0] === 'mermaid') {
      const source = md.utils.escapeHtml(JSON.stringify(tokens[index].content))
      return `<MermaidDiagram :source="${source}" />\n`
    }
    return renderFence(tokens, index, options, env, renderer)
  }
}
