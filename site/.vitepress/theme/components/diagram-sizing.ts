export interface DiagramSize {
  width: number;
  height: number;
  smallestText: number;
}

export function measureDiagram(svg: SVGSVGElement): DiagramSize {
  const box = svg.viewBox.baseVal;
  const rootMatrix = svg.getScreenCTM();
  const rootScale = rootMatrix
    ? Math.hypot(rootMatrix.c, rootMatrix.d) || 1
    : 1;
  const sizes = [
    ...svg.querySelectorAll<SVGElement>(
      'text, tspan, foreignObject span, foreignObject p, foreignObject div',
    ),
  ]
    .filter(
      (element) =>
        element.textContent?.trim() && !element.closest('.md-reception'),
    )
    .map((element) => {
      const graphics =
        element instanceof SVGGraphicsElement
          ? element
          : element.closest('foreignObject');
      const matrix = graphics?.getScreenCTM();
      const localScale = matrix
        ? Math.hypot(matrix.c, matrix.d) / rootScale
        : 1;
      return parseFloat(getComputedStyle(element).fontSize) * localScale;
    })
    .filter((size) => Number.isFinite(size) && size >= 8);
  return {
    width: box.width,
    height: box.height,
    smallestText: sizes.length ? Math.min(...sizes) : 14,
  };
}

export function readableDiagramLayout(
  size: DiagramSize,
  availableWidth: number,
) {
  const widthFit = Math.max(1, availableWidth - 48) / size.width;
  // Fit ordinary diagrams completely; only exceptionally wide diagrams need panning.
  // A hard 14px floor cropped normal flowcharts even when a small reduction was readable.
  const fitted = Math.min(1.2, widthFit);
  const readableFloor = availableWidth < 640 ? 12 : 10;
  const scale =
    fitted * size.smallestText >= readableFloor
      ? fitted
      : readableFloor / size.smallestText;
  return {
    scale,
    height: Math.max(240, Math.min(1600, Math.ceil(size.height * scale + 96))),
  };
}
