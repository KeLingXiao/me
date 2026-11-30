export interface DiagramSize { width: number; height: number; smallestText: number }

export function measureDiagram(svg: SVGSVGElement): DiagramSize {
  const box = svg.viewBox.baseVal
  const rootMatrix = svg.getScreenCTM()
  const rootScale = rootMatrix ? Math.hypot(rootMatrix.c, rootMatrix.d) || 1 : 1
  const sizes = [...svg.querySelectorAll<SVGElement>('text, tspan, foreignObject span, foreignObject p, foreignObject div')]
    .filter(element => element.textContent?.trim() && !element.closest('.md-reception'))
    .map(element => {
      const graphics = element instanceof SVGGraphicsElement ? element : element.closest('foreignObject')
      const matrix = graphics?.getScreenCTM()
      const localScale = matrix ? Math.hypot(matrix.c, matrix.d) / rootScale : 1
      return parseFloat(getComputedStyle(element).fontSize) * localScale
    })
    .filter(size => Number.isFinite(size) && size >= 8)
  return { width: box.width, height: box.height, smallestText: sizes.length ? Math.min(...sizes) : 14 }
}

export function readableDiagramLayout(size: DiagramSize, availableWidth: number) {
  const widthFit = Math.max(1, availableWidth - 48) / size.width
  // Prefer readable labels over shrinking a large diagram to fit a fixed box.
  const minimumScale = 14 / size.smallestText
  const scale = Math.max(minimumScale, Math.min(1.2, widthFit))
  return { scale, height: Math.max(240, Math.min(1600, Math.ceil(size.height * scale + 96))) }
}
