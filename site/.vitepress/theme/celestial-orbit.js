import {OrbitLayout} from './orbit-layout.js';
// Adapted from the supplied reference page.
export class CelestialOrbit extends OrbitLayout {
  constructor(canvas, articles, onPositions, staticCanvas, environment) {
    super();
    this.environment = environment || {window, document};
    this.canvas = canvas;
    this.articles = articles;
    this.onPositions = onPositions;
    this.controller = new AbortController();
    this.held = false;
    this.context = canvas.getContext('2d');
    this.tau = Math.PI * 2;
    this.scrollZoom = 1;
    this.targetScrollZoom = 1;
    this.mobile = this.environment.window.matchMedia(
      '(max-width: 767px), (pointer: coarse)',
    ).matches;
    this.layered = !!staticCanvas;
    this.staticLayer =
      staticCanvas || this.environment.document.createElement('canvas');
    this.worldScratch = {};
    this.pointScratch = {};
    this.staticKey = '';
    this.destroyed = false;

    this.config = {
      orbitCount: 36,
      particleCount: articles.length,
      backgroundStarCount: this.mobile ? 64 : 500,
      dustCount: this.mobile ? 64 : 480,
      cameraDistance: 6,
      orbitSegments: this.mobile ? 48 : 96,
      trailSegments: this.mobile ? 8 : 16,
      maxPixelRatio: this.mobile ? 1 : 2,
      colors: [
        '143,175,255',
        '163,181,239',
        '168,149,240',
        '130,208,243',
        '247,220,169',
      ],
    };

    this.camera = {
      yaw: -0.37,
      pitch: 0.59,
      targetYaw: -0.37,
      targetPitch: 0.59,
    };

    this.seed = 643;
    this.layoutSeed = 643;
    this.time = 0;
    this.lastTime = null;
    this.frameId = null;
    this.drag = null;
    this.visible = true;

    this.paused = this.environment.window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    this.createScene();
    this.bindEvents();
    this.resize();
    this.start();
  }

  random() {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }

  placeArticles() {
    if (this.articlesPlaced || this.width < 2 || this.height < 2) return;
    if (this.environment.worker || typeof Worker === 'undefined')
      return this.solveArticles();
    this.articlesPlaced = true;
    try {
      const worker = new Worker(
        new URL('./workers/orbit-layout.worker.js', import.meta.url),
        {type: 'module'},
      );
      this.layoutWorker = worker;
      const finish = () => {
        clearTimeout(this.layoutTimeout);
        worker.terminate();
        this.layoutWorker = null;
      };
      const fallback = () => {
        finish();
        if (this.destroyed) return;
        this.articlesPlaced = false;
        this.solveArticles();
        this.start();
      };
      worker.onerror = fallback;
      worker.onmessage = ({data}) => {
        finish();
        if (this.destroyed) return;
        data.forEach((placement, index) => {
          Object.assign(this.particles[index], placement, {
            orbit: this.orbits[placement.orbit],
          });
        });
        this.start();
      };
      this.layoutTimeout = setTimeout(fallback, 5000);
      worker.postMessage({
        width: this.width,
        height: this.height,
        centerX: this.centerX,
        centerY: this.centerY,
        focalLength: this.focalLength,
        camera: this.camera,
        config: this.config,
        mobile: this.mobile,
        layoutSeed: this.layoutSeed,
        tau: this.tau,
        particles: this.particles,
        orbits: this.orbits,
      });
    } catch {
      this.layoutWorker?.terminate();
      clearTimeout(this.layoutTimeout);
      this.articlesPlaced = false;
      this.solveArticles();
    }
  }

  createScene() {
    const {colors} = this.config;

    this.orbits = Array.from({length: this.config.orbitCount}, (_, index) => ({
      radius: 0.5 + index * 0.081,
      inclination:
        index < 29 ? (this.random() - 0.5) * 0.21 : 0.45 + this.random() * 1.1,
      rotation: this.random() * this.tau,
      color: colors[index % colors.length],
    }));

    this.particles = Array.from(
      {length: this.config.particleCount},
      (_, index) => ({
        article: this.articles[index],
        transportIndex: index,
        orbit: this.orbits[index % this.orbits.length],
        phase: this.random() * this.tau,
        speed:
          // Let distributed article captions remain readable as they orbit.
          (0.026 + this.random() * 0.055) * (index % 13 === 0 ? -1 : 1),
        radius: 0.4 + this.random() * 1.3,
        trail: 0.15 + this.random() * 0.52,
        pulse: this.random() * this.tau,
        color: colors[index % 11 === 0 ? 4 : index % 4],
      }),
    );
    // Trail sample spacing is constant for each particle, even as its phase
    // advances. Reuse this rotation instead of two trig calls per trail/frame.
    for (const particle of this.particles) {
      const increment =
        (particle.trail * Math.sign(particle.speed)) /
        this.config.trailSegments;
      particle.trailCos = Math.cos(increment);
      particle.trailSin = Math.sin(increment);
    }

    this.backgroundStars = Array.from(
      {length: this.config.backgroundStarCount},
      () => ({
        x: this.random(),
        y: this.random(),
        size: 0.2 + this.random() * 0.85,
        opacity: 0.03 + this.random() * 0.31,
        phase: this.random() * this.tau,
      }),
    );

    this.dust = Array.from({length: this.config.dustCount}, () => ({
      radius: 0.8 + this.random() * 2.9,
      inclination: (this.random() - 0.5) * 0.35,
      rotation: this.random() * this.tau,
      angle: this.random() * this.tau,
      opacity: 0.02 + this.random() * 0.19,
    }));

    // World-space ring samples never change; camera projection is cached separately.
    this.orbits.forEach((orbit) => {
      orbit.points = Array.from(
        {length: this.config.orbitSegments + 1},
        (_, i) =>
          this.worldPosition(orbit, (i / this.config.orbitSegments) * this.tau),
      );
    });
    this.bodies = this.particles.map((particle) => ({
      particle,
      angle: 0,
      position: {},
      trailPoints: new Float32Array((this.config.trailSegments + 1) * 2),
    }));
    for (const dust of this.dust) this.prepareOrbit(dust);
    this.orbitGroups = colors.map((color) => ({
      style: `rgba(${color},0.115)`,
      orbits: this.orbits.filter((orbit) => orbit.color === color),
    }));
    this.trailStyles = new Map(
      colors.map((color) => [
        color,
        [0.035, 0.14, 0.45].map((alpha) => `rgba(${color},${alpha})`),
      ]),
    );

    // Cache particle textures to reduce per-frame drawing cost.
    this.glowTextures = new Map(
      colors.map((color) => [color, this.createGlowTexture(color)]),
    );
  }

  createGlowTexture(color) {
    const texture = this.environment.document.createElement('canvas');

    texture.width = 64;
    texture.height = 64;

    const context = texture.getContext('2d');

    const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);

    gradient.addColorStop(0, `rgba(${color},0.98)`);
    gradient.addColorStop(0.12, `rgba(${color},0.55)`);
    gradient.addColorStop(0.38, `rgba(${color},0.10)`);
    gradient.addColorStop(1, `rgba(${color},0)`);

    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);

    return texture;
  }

  resize() {
    const bounds = this.canvas.getBoundingClientRect();

    const pixelRatio = Math.min(
      this.environment.window.devicePixelRatio || 1,
      this.config.maxPixelRatio,
    );

    this.width = bounds.width || 1;
    this.height = bounds.height || 1;

    const nextWidth = Math.round(this.width * pixelRatio),
      nextHeight = Math.round(this.height * pixelRatio);
    if (
      this.canvas.width === nextWidth &&
      this.canvas.height === nextHeight &&
      this.pixelRatio === pixelRatio
    )
      return;
    this.pixelRatio = pixelRatio;
    this.staticLayer.width = nextWidth;
    this.staticLayer.height = nextHeight;
    this.staticKey = '';
    this.canvas.width = nextWidth;
    this.canvas.height = Math.round(this.height * pixelRatio);

    this.context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    this.centerX = this.width / 2;
    this.centerY = this.height * 0.34;

    this.baseFocalLength = Math.min(this.width * 0.76, this.height * 1.04);

    this.focalLength = this.baseFocalLength * this.scrollZoom;
    this.placeArticles();
    this.render();
  }

  drawGlow(x, y, radius, color, opacity) {
    const context = this.context;

    const gradient = context.createRadialGradient(
      x,
      y,
      0,
      x,
      y,
      Math.max(radius, 0.01),
    );

    gradient.addColorStop(0, `rgba(${color},${opacity})`);
    gradient.addColorStop(0.22, `rgba(${color},${opacity * 0.42})`);
    gradient.addColorStop(1, `rgba(${color},0)`);

    context.fillStyle = gradient;

    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  drawBackground() {
    const context = this.context;

    context.clearRect(0, 0, this.width, this.height);
    context.globalCompositeOperation = 'source-over';

    this.drawGlow(
      this.centerX,
      this.centerY,
      this.focalLength * 0.86,
      '36,51,105',
      0.28,
    );

    this.drawGlow(
      this.centerX + this.focalLength * 0.27,
      this.centerY - this.focalLength * 0.08,
      this.focalLength * 0.55,
      '70,44,103',
      0.09,
    );

    for (const star of this.backgroundStars) {
      const twinkle = 0.8 + Math.sin(this.time * 0.7 + star.phase) * 0.2;

      context.fillStyle = `rgba(190,207,247,${star.opacity * twinkle})`;

      context.fillRect(
        star.x * this.width,
        star.y * this.height,
        star.size,
        star.size,
      );
    }
  }

  drawTwinkle() {
    const context = this.context;
    for (let i = 0; i < Math.min(24, this.backgroundStars.length); i++) {
      const star = this.backgroundStars[i];
      context.fillStyle = `rgba(190,207,247,${star.opacity * (0.25 + 0.25 * Math.sin(this.time * 0.7 + star.phase))})`;
      context.fillRect(
        star.x * this.width,
        star.y * this.height,
        star.size,
        star.size,
      );
    }
  }

  drawDust() {
    const context = this.context;
    context.fillStyle = 'rgb(143,164,230)';
    for (const dust of this.dust) {
      const point = this.project(
        dust,
        dust.angle + this.time * 0.024,
        this.pointScratch,
        this.worldScratch,
      );
      if (
        point.x < -2 ||
        point.y < -2 ||
        point.x > this.width + 2 ||
        point.y > this.height + 2
      )
        continue;
      context.globalAlpha = dust.opacity;
      context.fillRect(point.x, point.y, point.scale * 0.9, point.scale * 0.9);
    }
    context.globalAlpha = 1;
  }

  drawOrbits() {
    const context = this.context;
    const segments = this.config.orbitSegments;

    for (const group of this.orbitGroups) {
      context.beginPath();
      for (const orbit of group.orbits) {
        for (let index = 0; index <= segments; index++) {
          const point = this.projectWorld(
            orbit.points[index],
            this.pointScratch,
          );

          if (index === 0) {
            context.moveTo(point.x, point.y);
          } else {
            context.lineTo(point.x, point.y);
          }
        }
      }
      context.strokeStyle = group.style;
      context.lineWidth = 0.6;
      context.stroke();
    }
  }

  drawCoreGlow() {
    const {centerX, centerY, focalLength} = this;

    this.drawGlow(centerX, centerY, focalLength * 0.28, '76,112,255', 0.19);

    this.drawGlow(centerX, centerY, focalLength * 0.09, '150,188,255', 0.51);

    this.drawGlow(centerX, centerY, focalLength * 0.023, '221,237,255', 0.95);
  }

  drawCore() {
    const context = this.context;

    context.save();
    context.translate(this.centerX, this.centerY);

    const diffractionAxes = [
      [this.focalLength * 0.17, 1.4],
      [1.3, this.focalLength * 0.08],
    ];

    for (const [radiusX, radiusY] of diffractionAxes) {
      context.save();
      context.scale(radiusX, radiusY);

      const gradient = context.createRadialGradient(0, 0, 0, 0, 0, 1);

      gradient.addColorStop(0, 'rgba(224,237,255,0.85)');

      gradient.addColorStop(1, 'rgba(158,180,255,0)');

      context.fillStyle = gradient;
      context.fillRect(-1, -1, 2, 2);
      context.restore();
    }

    context.restore();

    context.beginPath();
    context.arc(this.centerX, this.centerY, 3.2, 0, this.tau);

    context.fillStyle = '#f3f7ff';
    context.fill();
  }

  drawParticle(particle, angle, head, points) {
    const context = this.context;
    const direction = Math.sign(particle.speed);

    // Conservative screen-space envelope: the maximum projected arc length
    // bounds every trail point, including curves whose head is offscreen.
    const reach =
      ((this.focalLength * particle.orbit.radius * particle.trail) /
        (this.config.cameraDistance - particle.orbit.radius)) *
      (1 +
        particle.orbit.radius /
          (this.config.cameraDistance - particle.orbit.radius));
    const margin = Math.max(20, particle.radius * head.scale * 18);
    if (
      head.x + reach + margin < 0 ||
      head.x - reach - margin > this.width ||
      head.y + reach + margin < 0 ||
      head.y - reach - margin > this.height
    )
      return;

    const orbit = particle.orbit;
    const basis = orbit.basis;
    const startAngle = angle - particle.trail * direction;
    let cosine = Math.cos(startAngle),
      sine = Math.sin(startAngle);
    const dc = particle.trailCos,
      ds = particle.trailSin;
    // Equal-angle samples use rotation recurrence, not per-sample sin/cos.
    for (let index = 0; index <= this.config.trailSegments; index++) {
      this.worldScratch.x = basis[0] * cosine + basis[3] * sine;
      this.worldScratch.y = basis[1] * cosine + basis[4] * sine;
      this.worldScratch.z = basis[2] * cosine + basis[5] * sine;
      const point = this.projectWorld(this.worldScratch, this.pointScratch);
      points[index * 2] = point.x;
      points[index * 2 + 1] = point.y;
      const nextCosine = cosine * dc - sine * ds;
      sine = sine * dc + cosine * ds;
      cosine = nextCosine;
    }
    context.lineWidth = Math.max(0.45, particle.radius * head.scale * 0.8);
    context.lineCap = 'round';
    // Reuse a small opacity palette instead of allocating CanvasGradients.
    const styles = this.trailStyles.get(particle.color);
    for (let band = 0; band < 3; band++) {
      const start = Math.floor((band * this.config.trailSegments) / 3);
      const end = Math.floor(((band + 1) * this.config.trailSegments) / 3);
      context.beginPath();
      context.moveTo(points[start * 2], points[start * 2 + 1]);
      for (let i = start + 1; i <= end; i++)
        context.lineTo(points[i * 2], points[i * 2 + 1]);
      context.strokeStyle = styles[band];
      context.globalAlpha = Math.min(1.25, head.scale);
      context.stroke();
    }
    context.globalAlpha = 1;

    const pulse = 0.9 + Math.sin(this.time * 1.8 + particle.pulse) * 0.1;

    const radius = particle.radius * head.scale * pulse;
    const glowSize = radius * 17;

    context.globalAlpha = 0.75;

    context.drawImage(
      this.glowTextures.get(particle.color),
      head.x - glowSize / 2,
      head.y - glowSize / 2,
      glowSize,
      glowSize,
    );

    context.globalAlpha = 1;

    context.fillStyle = '#edf3ff';
    context.beginPath();

    context.arc(head.x, head.y, Math.max(0.38, radius * 0.67), 0, this.tau);

    context.fill();
  }

  drawParticles() {
    const bodies = this.bodies;
    for (const body of bodies) {
      body.angle = body.particle.phase + this.time * body.particle.speed;
      this.project(
        body.particle.orbit,
        body.angle,
        body.position,
        this.worldScratch,
      );
    }
    // Keep label and particle positions in the same rendered frame (no detached captions).
    this.onPositions?.(bodies, this.width, this.height);
    // Render distant particles first to preserve spatial depth.
    bodies.sort(
      (first, second) => first.position.depth - second.position.depth,
    );

    for (const body of bodies) {
      this.drawParticle(
        body.particle,
        body.angle,
        body.position,
        body.trailPoints,
      );
    }
  }

  setScrollZoom(value, immediate = false) {
    this.targetScrollZoom = Math.max(1, Math.min(1.65, value));
    if (immediate) {
      this.scrollZoom = this.targetScrollZoom;
      this.focalLength = this.baseFocalLength * this.scrollZoom;
      this.render();
    }
    this.start();
  }

  updateCamera(deltaTime) {
    const smoothing = 1 - Math.exp(-deltaTime * 4);
    this.scrollZoom +=
      (this.targetScrollZoom - this.scrollZoom) *
      (1 - Math.exp(-deltaTime * 8));
    if (Math.abs(this.targetScrollZoom - this.scrollZoom) < 0.0001)
      this.scrollZoom = this.targetScrollZoom;
    this.focalLength = this.baseFocalLength * this.scrollZoom;

    this.camera.yaw += (this.camera.targetYaw - this.camera.yaw) * smoothing;

    this.camera.pitch +=
      (this.camera.targetPitch - this.camera.pitch) * smoothing;
  }

  render() {
    this.cosYaw = Math.cos(this.camera.yaw);
    this.sinYaw = Math.sin(this.camera.yaw);
    this.cosPitch = Math.cos(this.camera.pitch);
    this.sinPitch = Math.sin(this.camera.pitch);
    const context = this.context;
    const key = `${this.camera.yaw.toFixed(4)}:${this.camera.pitch.toFixed(4)}`;
    if (key !== this.staticKey) {
      this.staticKey = key;
      const cached = this.staticLayer.getContext('2d');
      cached.setTransform(this.pixelRatio, 0, 0, this.pixelRatio, 0, 0);
      this.context = cached;
      const focalLength = this.focalLength;
      this.focalLength = this.baseFocalLength;
      this.drawBackground();
      cached.globalCompositeOperation = 'lighter';
      this.drawOrbits();
      this.drawCoreGlow();
      this.drawCore();
      cached.globalCompositeOperation = 'source-over';
      this.context = context;
      this.focalLength = focalLength;
    }
    context.clearRect(0, 0, this.width, this.height);
    // Projection is linear in focal length: zoom the cached image about the
    // projection origin instead of rebuilding rings and gradients every frame.
    const zoom = this.focalLength / this.baseFocalLength;
    if (this.layered) {
      const transform = `translate(${this.centerX * (1 - zoom)}px,${this.centerY * (1 - zoom)}px) scale(${zoom})`;
      if (this.staticTransform !== transform) {
        this.staticLayer.style.transform = transform;
        this.staticTransform = transform;
      }
    } else
      context.drawImage(
        this.staticLayer,
        this.centerX * (1 - zoom),
        this.centerY * (1 - zoom),
        this.width * zoom,
        this.height * zoom,
      );
    context.globalCompositeOperation = 'lighter';
    this.drawTwinkle();
    this.drawDust();
    this.drawParticles();
    context.globalCompositeOperation = 'source-over';
  }

  animate = (timestamp) => {
    this.frameId = null;
    if (this.destroyed || !this.visible || this.environment.document.hidden) {
      this.lastTime = null;
      return;
    }
    // Stable 30 fps on touch devices leaves time for scrolling and input.
    if (
      this.mobile &&
      this.lastTime !== null &&
      timestamp - this.lastTime < 1000 / 30 - 1
    ) {
      this.start();
      return;
    }
    const deltaTime =
      this.lastTime === null
        ? 0
        : Math.min((timestamp - this.lastTime) / 1000, 0.1);

    this.lastTime = timestamp;

    if (!this.paused && !this.held) {
      this.time += deltaTime;
    }

    this.updateCamera(deltaTime);
    this.render();

    const cameraMoving =
      Math.abs(this.camera.targetYaw - this.camera.yaw) > 0.001 ||
      Math.abs(this.camera.targetPitch - this.camera.pitch) > 0.001;

    if (
      (!this.paused && !this.held) ||
      cameraMoving ||
      Math.abs(this.targetScrollZoom - this.scrollZoom) > 0.0001
    ) {
      this.start();
    }
  };

  start() {
    if (
      this.destroyed ||
      this.frameId !== null ||
      !this.visible ||
      this.environment.document.hidden
    ) {
      return;
    }

    this.frameId = requestAnimationFrame(this.animate);
  }

  stop() {
    if (this.frameId !== null) {
      cancelAnimationFrame(this.frameId);
      this.frameId = null;
    }

    this.lastTime = null;
  }

  togglePause() {
    this.paused = !this.paused;
    this.lastTime = null;
    this.start();

    return this.paused;
  }

  bindEvents() {
    const canvas = this.canvas;

    const listen = (type, handler) =>
      canvas.addEventListener(type, handler, {signal: this.controller.signal});
    listen('pointerdown', (event) => {
      this.drag = {
        x: event.clientX,
        y: event.clientY,
      };

      canvas.setPointerCapture(event.pointerId);
    });

    listen('pointermove', (event) => {
      if (this.drag) {
        const deltaX = event.clientX - this.drag.x;
        const deltaY = event.clientY - this.drag.y;

        this.camera.targetYaw += deltaX * 0.007;

        this.camera.targetPitch = Math.max(
          -1.4,
          Math.min(1.4, this.camera.targetPitch + deltaY * 0.007),
        );

        this.drag = {
          x: event.clientX,
          y: event.clientY,
        };
      } else if (event.pointerType === 'mouse') {
        const bounds = canvas.getBoundingClientRect();

        const normalizedX = (event.clientX - bounds.left) / this.width - 0.5;

        const normalizedY = (event.clientY - bounds.top) / this.height - 0.5;

        this.camera.targetYaw = -0.37 + normalizedX * 0.55;
        this.camera.targetPitch = 0.59 + normalizedY * 0.22;
      }

      this.start();
    });

    listen('pointerup', () => {
      this.drag = null;
    });

    listen('pointercancel', () => {
      this.drag = null;
    });

    listen('pointerleave', () => {
      if (!this.drag) {
        this.camera.targetYaw = -0.37;
        this.camera.targetPitch = 0.59;
        this.start();
      }
    });

    // Suspend rendering when the animation is outside the viewport.
    this.intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        this.visible = entry.isIntersecting;

        if (this.visible) {
          this.start();
        } else {
          this.stop();
        }
      },
      {threshold: 0},
    );

    this.intersectionObserver.observe(canvas);

    this.resizeObserver = new ResizeObserver(() => {
      this.resize();
    });

    this.resizeObserver.observe(canvas);

    this.environment.document.addEventListener(
      'visibilitychange',
      () => {
        if (this.environment.document.hidden) {
          this.stop();
        } else {
          this.start();
        }
      },
      {signal: this.controller.signal},
    );
  }
  destroy() {
    this.destroyed = true;
    clearTimeout(this.layoutTimeout);
    this.layoutWorker?.terminate();
    this.stop();
    this.controller.abort();
    this.intersectionObserver?.disconnect();
    this.resizeObserver?.disconnect();
  }
}
