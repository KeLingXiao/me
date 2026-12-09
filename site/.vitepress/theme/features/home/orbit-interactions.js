// Browser input belongs here; the renderer and worker controller supply callbacks.
export function bindOrbitInteractions({
  canvas,
  camera,
  document,
  signal,
  onChange,
  onResize,
  onVisibility,
  onHidden,
}) {
  let drag = null;
  const listen = (type, handler) =>
    canvas.addEventListener(type, handler, {signal});
  listen('pointerdown', (event) => {
    drag = {x: event.clientX, y: event.clientY};
    canvas.setPointerCapture(event.pointerId);
  });
  listen('pointermove', (event) => {
    if (drag) {
      camera.targetYaw += (event.clientX - drag.x) * 0.007;
      camera.targetPitch = Math.max(
        -1.4,
        Math.min(1.4, camera.targetPitch + (event.clientY - drag.y) * 0.007),
      );
      drag = {x: event.clientX, y: event.clientY};
    } else if (event.pointerType === 'mouse') {
      const bounds = canvas.getBoundingClientRect();
      camera.targetYaw =
        -0.37 +
        ((event.clientX - bounds.left) / (bounds.width || 1) - 0.5) * 0.55;
      camera.targetPitch =
        0.59 +
        ((event.clientY - bounds.top) / (bounds.height || 1) - 0.5) * 0.22;
    }
    onChange();
  });
  listen('pointerup', () => {
    drag = null;
  });
  listen('pointercancel', () => {
    drag = null;
  });
  listen('pointerleave', () => {
    if (!drag) {
      camera.targetYaw = -0.37;
      camera.targetPitch = 0.59;
      onChange();
    }
  });
  const intersection = new IntersectionObserver(
    ([entry]) => onVisibility(entry.isIntersecting),
    {threshold: 0},
  );
  intersection.observe(canvas);
  const resize = new ResizeObserver(onResize);
  resize.observe(canvas);
  document.addEventListener(
    'visibilitychange',
    () => onHidden(document.hidden),
    {signal},
  );
  return () => {
    intersection.disconnect();
    resize.disconnect();
  };
}
