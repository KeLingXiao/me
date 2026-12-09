import {CelestialOrbit as Renderer} from './celestial-orbit.js';
import {bindOrbitInteractions} from './orbit-interactions.js';

// Keep input/DOM on the main thread; transfer both drawing surfaces only after
// the worker confirms it can render. A failed transfer uses replacement canvases.
export class CelestialOrbit {
  constructor(canvas, articles, onPositions, staticCanvas) {
    this.canvas = canvas;
    this.staticLayer = staticCanvas;
    this.articles = articles;
    this.onPositions = onPositions;
    this.environment = {window, document};
    this.controller = new AbortController();
    this.camera = {targetYaw: -0.37, targetPitch: 0.59};
    this.paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.visible = true;
    this.held = false;
    this.zoom = 1;
    this.frameId = null;
    this.pending = false;
    this.bodies = articles.map((article) => ({
      particle: {article},
      position: {x: 0, y: 0},
    }));
    if (
      !canvas.transferControlToOffscreen ||
      !staticCanvas?.transferControlToOffscreen ||
      typeof Worker === 'undefined'
    ) {
      this.fallback();
      return;
    }
    try {
      this.worker = new Worker(
        new URL('./workers/orbit-render.worker.js', import.meta.url),
        {type: 'module'},
      );
      this.timer = setTimeout(() => this.fallback(), 5000);
      this.worker.onerror = () => this.fallback();
      this.worker.onmessage = ({data}) => this.message(data);
      this.unbindEvents = bindOrbitInteractions({
        canvas,
        camera: this.camera,
        document,
        signal: this.controller.signal,
        onChange: () => this.start(),
        onResize: () => this.resize(),
        onVisibility: (visible) => {
          this.visible = visible;
          this.start();
        },
        onHidden: () => this.start(),
      });
      this.resize();
    } catch {
      this.fallback();
    }
  }
  message(data) {
    if (this.destroyed) return;
    if (data.type === 'capability') {
      if (!data.capable) return this.fallback();
      try {
        const canvas = this.canvas.transferControlToOffscreen();
        this.transferred = true;
        const staticCanvas = this.staticLayer.transferControlToOffscreen();
        this.worker.postMessage(
          {
            type: 'init',
            canvas,
            staticCanvas,
            articles: this.articles,
            bounds: this.bounds,
            dpr: devicePixelRatio,
            mobile: matchMedia('(max-width: 767px), (pointer: coarse)').matches,
            paused: this.paused,
          },
          [canvas, staticCanvas],
        );
      } catch {
        this.fallback();
      }
    } else if (data.type === 'ready') {
      clearTimeout(this.timer);
      this.ready = true;
      this.start();
    } else if (data.type === 'positions') {
      // One transferable buffer in flight provides backpressure and bounds memory.
      if (this.positionsFrame) cancelAnimationFrame(this.positionsFrame);
      this.positionsFrame = requestAnimationFrame(() => {
        this.positionsFrame = 0;
        if (this.destroyed || !this.worker) return;
        const values = data.buffer;
        this.bodies.forEach((body, index) => {
          body.position.x = values[index * 3];
          body.position.y = values[index * 3 + 1];
          body.particle.caption =
            values[index * 3 + 2] === 1
              ? 'left'
              : values[index * 3 + 2] === 2
                ? 'below'
                : 'right';
        });
        const width = this.bounds.width,
          height = this.bounds.height;
        this.onPositions(this.bodies, width, height);
        if (
          this.staticZoom !== data.zoom ||
          this.staticWidth !== width ||
          this.staticHeight !== height
        ) {
          this.staticLayer.style.transform = `translate(${(width / 2) * (1 - data.zoom)}px,${height * 0.34 * (1 - data.zoom)}px) scale(${data.zoom})`;
          this.staticZoom = data.zoom;
          this.staticWidth = width;
          this.staticHeight = height;
        }
        this.worker.postMessage({type: 'recycle', buffer: values}, [
          values.buffer,
        ]);
      });
    }
  }
  fallback() {
    if (this.destroyed || this.delegate) return;
    clearTimeout(this.timer);
    this.worker?.terminate();
    this.worker = null;
    this.controller.abort();
    this.unbindEvents?.();
    cancelAnimationFrame(this.positionsFrame || 0);
    if (this.transferred) {
      for (const key of ['canvas', 'staticLayer']) {
        const replacement = this[key].cloneNode(false);
        this[key].replaceWith(replacement);
        this[key] = replacement;
      }
    }
    this.delegate = new Renderer(
      this.canvas,
      this.articles,
      this.onPositions,
      this.staticLayer,
    );
    this.delegate.paused = this.paused;
    this.delegate.held = this.held;
    this.delegate.setScrollZoom(this.zoom);
  }
  resize() {
    if (this.delegate) return this.delegate.resize();
    const bounds = this.canvas.getBoundingClientRect();
    this.bounds = {width: bounds.width, height: bounds.height};
    this.width = bounds.width;
    this.height = bounds.height;
    this.boundsDirty = true;
    this.start();
  }
  setScrollZoom(zoom, immediate = false) {
    this.zoom = zoom;
    this.immediate = immediate;
    if (this.delegate) return this.delegate.setScrollZoom(zoom, immediate);
    this.start();
  }
  setHeld(held) {
    if (this.held === held) return;
    this.held = held;
    this.start();
  }
  setPaused(paused) {
    this.paused = paused;
    this.start();
  }
  start() {
    if (this.destroyed) return;
    if (this.delegate) {
      this.delegate.paused = this.paused;
      this.delegate.held = this.held;
      return this.delegate.start();
    }
    if (!this.ready || (this.pending && !document.hidden)) return;
    if (this.pending) cancelAnimationFrame(this.stateFrame);
    this.pending = true;
    const flush = () => {
      this.pending = false;
      this.worker?.postMessage({
        type: 'state',
        state: {
          camera: this.camera,
          paused: this.paused,
          held: this.held,
          visible: this.visible,
          hidden: document.hidden,
          zoom: this.zoom,
          immediate: this.immediate,
          bounds: this.boundsDirty ? this.bounds : undefined,
          dpr: devicePixelRatio,
        },
      });
      this.boundsDirty = false;
    };
    if (document.hidden) flush();
    else this.stateFrame = requestAnimationFrame(flush);
  }
  stop() {
    this.start();
  }
  togglePause() {
    this.paused = !this.paused;
    this.start();
    return this.paused;
  }
  destroy() {
    this.destroyed = true;
    clearTimeout(this.timer);
    cancelAnimationFrame(this.stateFrame || 0);
    cancelAnimationFrame(this.positionsFrame || 0);
    this.worker?.terminate();
    this.delegate?.destroy();
    this.controller.abort();
    this.unbindEvents?.();
  }
}
