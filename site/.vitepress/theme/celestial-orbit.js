// Adapted from the supplied reference page.
    export class CelestialOrbit {
      constructor(canvas, articles, onPositions) {
        this.canvas = canvas;
        this.articles = articles; this.onPositions = onPositions; this.controller = new AbortController(); this.held = false;
        this.context = canvas.getContext("2d");
        this.tau = Math.PI * 2;
        this.scrollZoom = 1; this.targetScrollZoom = 1;
        this.mobile = window.matchMedia('(max-width: 767px), (pointer: coarse)').matches;
        this.staticLayer = document.createElement('canvas');
        this.staticKey = '';
        this.destroyed = false;

        this.config = {
          orbitCount: 36,
          particleCount: articles.length,
          backgroundStarCount: this.mobile ? 160 : 500,
          dustCount: this.mobile ? 160 : 480,
          cameraDistance: 6,
          orbitSegments: this.mobile ? 48 : 96,
          trailSegments: this.mobile ? 8 : 16,
          maxPixelRatio: this.mobile ? 1.25 : 2,
          colors: [
            "143,175,255",
            "163,181,239",
            "168,149,240",
            "130,208,243",
            "247,220,169",
          ],
        };

        this.camera = {
          yaw: -0.37,
          pitch: 0.59,
          targetYaw: -0.37,
          targetPitch: 0.59,
        };

        this.seed = 643;
        this.layoutSeed = Math.floor(Math.random() * 2147483646) + 1;
        this.time = 0;
        this.lastTime = null;
        this.frameId = null;
        this.drag = null;
        this.visible = true;

        this.paused = window.matchMedia(
          "(prefers-reduced-motion: reduce)"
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

      layoutRandom() {
        this.layoutSeed = this.layoutSeed * 16807 % 2147483647;
        return this.layoutSeed / 2147483647;
      }

      placeArticles() {
        // Choose positions once. Never resolve label collisions during animation:
        // each caption must stay attached to the same moving article star.
        if (this.articlesPlaced || this.width < 2 || this.height < 2) return;
        this.articlesPlaced = true;
        this.cosYaw = Math.cos(this.camera.yaw); this.sinYaw = Math.sin(this.camera.yaw);
        this.cosPitch = Math.cos(this.camera.pitch); this.sinPitch = Math.sin(this.camera.pitch);
        const order = [...this.particles];
        for (let i = order.length - 1; i > 0; i--) {
          const j = Math.floor(this.layoutRandom() * (i + 1));
          [order[i], order[j]] = [order[j], order[i]];
        }
        const placed = [], uses = new Map();
        const bands = [this.orbits.slice(10, 19), this.orbits.slice(19, 29), this.orbits.slice(29)];
        for (let index = 0; index < order.length; index++) {
          const particle = order[index];
          // Outer, inclined paths occupy more screen area than the central disc.
          const band = index / order.length < .1 ? bands[0] : index / order.length < .45 ? bands[1] : bands[2];
          const fontSize = this.mobile ? 10 : 11;
          const width = Math.min(this.mobile ? 112 : 180,
            Array.from(particle.article.title).reduce((sum, char) => sum + (char.charCodeAt(0) > 255 ? 1 : .58) * fontSize, 10));
          let best;
          for (let sample = 0; sample < 96; sample++) {
            const orbit = band[Math.floor(this.layoutRandom() * band.length)];
            const phase = this.layoutRandom() * this.tau;
            const position = this.project(orbit, phase);
            const { x, y } = position;
            const captions = [
              { side:'right', left:x+14, top:y-10 },
              { side:'left', left:x-14-width, top:y-10 },
              { side:'below', left:x-width/2, top:y+14 },
            ];
            for (const caption of captions) {
              const rect = { ...caption, right:caption.left+width, bottom:caption.top+24 };
              const clipped = Math.max(0, 8-rect.left) + Math.max(0, rect.right-this.width+8)
                + Math.max(0, 12-rect.top) + Math.max(0, rect.bottom-this.height+16);
              let cost = clipped * 200 + (uses.get(orbit) || 0) * 40;
              let nearest = Math.min(this.width, this.height);
              for (const previous of placed) {
                const overlapX = Math.max(0, Math.min(rect.right+5, previous.rect.right+5)-Math.max(rect.left-5, previous.rect.left-5));
                const overlapY = Math.max(0, Math.min(rect.bottom+3, previous.rect.bottom+3)-Math.max(rect.top-3, previous.rect.top-3));
                cost += overlapX * overlapY;
                nearest = Math.min(nearest, Math.hypot(x-previous.position.x, y-previous.position.y));
              }
              cost += Math.max(0, 32-Math.hypot(x-this.centerX, y-this.centerY)) * 30;
              cost -= Math.min(nearest, 120) * 3;
              if (!best || cost < best.cost) best = { orbit, phase, position, rect, cost };
            }
          }
          particle.orbit = best.orbit;
          particle.phase = best.phase;
          particle.caption = best.rect.side;
          uses.set(best.orbit, (uses.get(best.orbit) || 0) + 1);
          placed.push(best);
        }
      }

      createScene() {
        const { colors } = this.config;

        this.orbits = Array.from(
          { length: this.config.orbitCount },
          (_, index) => ({
            radius: 0.5 + index * 0.081,
            inclination:
              index < 29
                ? (this.random() - 0.5) * 0.21
                : 0.45 + this.random() * 1.1,
            rotation: this.random() * this.tau,
            color: colors[index % colors.length],
          })
        );

        this.particles = Array.from(
          { length: this.config.particleCount },
          (_, index) => ({
            article: this.articles[index],
            orbit: this.orbits[index % this.orbits.length],
            phase: this.random() * this.tau,
            speed:
              // Let distributed article captions remain readable as they orbit.
              (0.026 + this.random() * 0.055) *
              (index % 13 === 0 ? -1 : 1),
            radius: 0.4 + this.random() * 1.3,
            trail: 0.15 + this.random() * 0.52,
            pulse: this.random() * this.tau,
            color: colors[index % 11 === 0 ? 4 : index % 4],
          })
        );

        this.backgroundStars = Array.from(
          { length: this.config.backgroundStarCount },
          () => ({
            x: this.random(),
            y: this.random(),
            size: 0.2 + this.random() * 0.85,
            opacity: 0.03 + this.random() * 0.31,
            phase: this.random() * this.tau,
          })
        );

        this.dust = Array.from(
          { length: this.config.dustCount },
          () => ({
            radius: 0.8 + this.random() * 2.9,
            inclination: (this.random() - 0.5) * 0.35,
            rotation: this.random() * this.tau,
            angle: this.random() * this.tau,
            opacity: 0.02 + this.random() * 0.19,
          })
        );

        // World-space ring samples never change; camera projection is cached separately.
        this.orbits.forEach(orbit => {
          orbit.points = Array.from({ length: this.config.orbitSegments + 1 }, (_, i) =>
            this.worldPosition(orbit, i / this.config.orbitSegments * this.tau));
        });
        this.bodies = this.particles.map(particle => ({particle, angle:0, position:null}));

        // Cache particle textures to reduce per-frame drawing cost.
        this.glowTextures = new Map(
          colors.map((color) => [
            color,
            this.createGlowTexture(color),
          ])
        );
      }

      createGlowTexture(color) {
        const texture = document.createElement("canvas");

        texture.width = 64;
        texture.height = 64;

        const context = texture.getContext("2d");

        const gradient = context.createRadialGradient(
          32, 32, 0,
          32, 32, 32
        );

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
          window.devicePixelRatio || 1,
          this.config.maxPixelRatio
        );

        this.width = bounds.width || 1;
        this.height = bounds.height || 1;

        const nextWidth = Math.round(this.width * pixelRatio), nextHeight = Math.round(this.height * pixelRatio);
        if (this.canvas.width === nextWidth && this.canvas.height === nextHeight && this.pixelRatio === pixelRatio) return;
        this.pixelRatio = pixelRatio;
        this.staticLayer.width = nextWidth; this.staticLayer.height = nextHeight;
        this.staticKey = '';
        this.canvas.width = nextWidth;
        this.canvas.height = Math.round(this.height * pixelRatio);

        this.context.setTransform(
          pixelRatio, 0,
          0, pixelRatio,
          0, 0
        );

        this.centerX = this.width / 2;
        this.centerY = this.height * 0.34;

        this.baseFocalLength = Math.min(
          this.width * 0.76,
          this.height * 1.04
        );

        this.focalLength = this.baseFocalLength * this.scrollZoom;
        this.placeArticles();
        this.render();
      }

      worldPosition(orbit, angle) {
        const x = orbit.radius * Math.cos(angle);
        const a = orbit.radius * Math.sin(angle);
        const y = a * Math.sin(orbit.inclination), z = a * Math.cos(orbit.inclination);
        const c = Math.cos(orbit.rotation), d = Math.sin(orbit.rotation);
        return { x:x*c+z*d, y, z:-x*d+z*c };
      }

      projectWorld(point) {
        const x=point.x*this.cosYaw+point.z*this.sinYaw;
        const z=-point.x*this.sinYaw+point.z*this.cosYaw;
        const y=point.y*this.cosPitch-z*this.sinPitch;
        const depth=point.y*this.sinPitch+z*this.cosPitch;
        const perspective=this.focalLength/(this.config.cameraDistance-depth);
        return {x:this.centerX+x*perspective,y:this.centerY-y*perspective,depth,
          scale:this.config.cameraDistance/(this.config.cameraDistance-depth)};
      }

      project(orbit, angle) { return this.projectWorld(this.worldPosition(orbit, angle)); }

      drawGlow(x, y, radius, color, opacity) {
        const context = this.context;

        const gradient = context.createRadialGradient(
          x, y, 0,
          x, y, Math.max(radius, 0.01)
        );

        gradient.addColorStop(0, `rgba(${color},${opacity})`);
        gradient.addColorStop(
          0.22,
          `rgba(${color},${opacity * 0.42})`
        );
        gradient.addColorStop(1, `rgba(${color},0)`);

        context.fillStyle = gradient;

        context.fillRect(
          x - radius,
          y - radius,
          radius * 2,
          radius * 2
        );
      }

      drawBackground() {
        const context = this.context;

        context.clearRect(0, 0, this.width, this.height);
        context.globalCompositeOperation = "source-over";

        this.drawGlow(
          this.centerX,
          this.centerY,
          this.focalLength * 0.86,
          "36,51,105",
          0.28
        );

        this.drawGlow(
          this.centerX + this.focalLength * 0.27,
          this.centerY - this.focalLength * 0.08,
          this.focalLength * 0.55,
          "70,44,103",
          0.09
        );

        for (const star of this.backgroundStars) {
          const twinkle =
            0.8 + Math.sin(this.time * 0.7 + star.phase) * 0.2;

          context.fillStyle =
            `rgba(190,207,247,${star.opacity * twinkle})`;

          context.fillRect(
            star.x * this.width,
            star.y * this.height,
            star.size,
            star.size
          );
        }
      }

      drawTwinkle() {
        const context=this.context;
        for(let i=0;i<Math.min(24,this.backgroundStars.length);i++) {
          const star=this.backgroundStars[i];
          context.fillStyle=`rgba(190,207,247,${star.opacity*(.25+.25*Math.sin(this.time*.7+star.phase))})`;
          context.fillRect(star.x*this.width,star.y*this.height,star.size,star.size);
        }
      }

      drawDust() {
        const context = this.context;

        for (const dust of this.dust) {
          const point = this.project(
            dust,
            dust.angle + this.time * 0.024
          );

          context.fillStyle =
            `rgba(143,164,230,${dust.opacity})`;

          context.fillRect(
            point.x,
            point.y,
            point.scale * 0.9,
            point.scale * 0.9
          );
        }
      }

      drawOrbits() {
        const context = this.context;
        const segments = this.config.orbitSegments;

        for (const orbit of this.orbits) {
          context.beginPath();

          for (let index = 0; index <= segments; index++) {
            const point = this.projectWorld(orbit.points[index]);

            if (index === 0) {
              context.moveTo(point.x, point.y);
            } else {
              context.lineTo(point.x, point.y);
            }
          }

          context.strokeStyle = `rgba(${orbit.color},0.115)`;
          context.lineWidth = 0.6;
          context.stroke();
        }
      }

      drawCoreGlow() {
        const { centerX, centerY, focalLength } = this;

        this.drawGlow(
          centerX,
          centerY,
          focalLength * 0.28,
          "76,112,255",
          0.19
        );

        this.drawGlow(
          centerX,
          centerY,
          focalLength * 0.09,
          "150,188,255",
          0.51
        );

        this.drawGlow(
          centerX,
          centerY,
          focalLength * 0.023,
          "221,237,255",
          0.95
        );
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

          const gradient = context.createRadialGradient(
            0, 0, 0,
            0, 0, 1
          );

          gradient.addColorStop(
            0,
            "rgba(224,237,255,0.85)"
          );

          gradient.addColorStop(
            1,
            "rgba(158,180,255,0)"
          );

          context.fillStyle = gradient;
          context.fillRect(-1, -1, 2, 2);
          context.restore();
        }

        context.restore();

        context.beginPath();
        context.arc(
          this.centerX,
          this.centerY,
          3.2,
          0,
          this.tau
        );

        context.fillStyle = "#f3f7ff";
        context.fill();
      }

      drawParticle(particle, angle, head) {
        const context = this.context;
        const direction = Math.sign(particle.speed);

        const tail = this.project(
          particle.orbit,
          angle - particle.trail * direction
        );

        const gradient = context.createLinearGradient(
          tail.x, tail.y,
          head.x, head.y
        );

        const opacity = Math.min(0.9, 0.72 * head.scale);

        gradient.addColorStop(
          0,
          `rgba(${particle.color},0)`
        );

        gradient.addColorStop(
          0.5,
          `rgba(${particle.color},0.11)`
        );

        gradient.addColorStop(
          1,
          `rgba(${particle.color},${opacity})`
        );

        context.beginPath();

        // Sample the orbital curve instead of drawing a straight trail.
        for (
          let index = 0;
          index <= this.config.trailSegments;
          index++
        ) {
          const progress = index / this.config.trailSegments;

          const trailAngle =
            angle -
            particle.trail * direction * (1 - progress);

          const point = this.project(
            particle.orbit,
            trailAngle
          );

          if (index === 0) {
            context.moveTo(point.x, point.y);
          } else {
            context.lineTo(point.x, point.y);
          }
        }

        context.strokeStyle = gradient;
        context.lineWidth = Math.max(
          0.45,
          particle.radius * head.scale * 0.8
        );

        context.lineCap = "round";
        context.stroke();

        const pulse =
          0.9 +
          Math.sin(this.time * 1.8 + particle.pulse) * 0.1;

        const radius = particle.radius * head.scale * pulse;
        const glowSize = radius * 17;

        context.globalAlpha = 0.75;

        context.drawImage(
          this.glowTextures.get(particle.color),
          head.x - glowSize / 2,
          head.y - glowSize / 2,
          glowSize,
          glowSize
        );

        context.globalAlpha = 1;

        context.fillStyle = "#edf3ff";
        context.beginPath();

        context.arc(
          head.x,
          head.y,
          Math.max(0.38, radius * 0.67),
          0,
          this.tau
        );

        context.fill();
      }

      drawParticles() {
        const bodies = this.bodies;
        for (const body of bodies) {
          body.angle = body.particle.phase + this.time * body.particle.speed;
          body.position = this.project(body.particle.orbit, body.angle);
        }
        // Keep label and particle positions in the same rendered frame (no detached captions).
        this.onPositions?.(bodies);
        // Render distant particles first to preserve spatial depth.
        bodies.sort(
          (first, second) =>
            first.position.depth - second.position.depth
        );

        for (const body of bodies) {
          this.drawParticle(
            body.particle,
            body.angle,
            body.position
          );
        }
      }

      setScrollZoom(value, immediate = false) {
        this.targetScrollZoom = Math.max(1, Math.min(1.65, value));
        if (immediate) { this.scrollZoom = this.targetScrollZoom; this.focalLength = this.baseFocalLength * this.scrollZoom; this.render(); }
        this.start();
      }

      updateCamera(deltaTime) {
        const smoothing = 1 - Math.exp(-deltaTime * 4);
        this.scrollZoom += (this.targetScrollZoom - this.scrollZoom) * (1 - Math.exp(-deltaTime * 8));
        if (Math.abs(this.targetScrollZoom - this.scrollZoom) < 0.0001) this.scrollZoom = this.targetScrollZoom;
        this.focalLength = this.baseFocalLength * this.scrollZoom;

        this.camera.yaw +=
          (this.camera.targetYaw - this.camera.yaw) *
          smoothing;

        this.camera.pitch +=
          (this.camera.targetPitch - this.camera.pitch) *
          smoothing;
      }

      render() {
        this.cosYaw=Math.cos(this.camera.yaw); this.sinYaw=Math.sin(this.camera.yaw);
        this.cosPitch=Math.cos(this.camera.pitch); this.sinPitch=Math.sin(this.camera.pitch);
        const context = this.context;
        const key = `${this.camera.yaw.toFixed(4)}:${this.camera.pitch.toFixed(4)}:${this.focalLength.toFixed(2)}`;
        if (key !== this.staticKey) {
          this.staticKey=key;
          const cached=this.staticLayer.getContext('2d');
          cached.setTransform(this.pixelRatio,0,0,this.pixelRatio,0,0);
          this.context=cached;
          this.drawBackground();
          cached.globalCompositeOperation='lighter';
          this.drawOrbits();this.drawCoreGlow();this.drawCore();
          cached.globalCompositeOperation='source-over';
          this.context=context;
        }
        context.clearRect(0,0,this.width,this.height);
        context.drawImage(this.staticLayer,0,0,this.width,this.height);
        context.globalCompositeOperation='lighter';
        this.drawTwinkle();this.drawDust();this.drawParticles();
        context.globalCompositeOperation='source-over';
      }

      animate = (timestamp) => {
        this.frameId = null;
        if (this.destroyed || !this.visible || document.hidden) { this.lastTime=null; return; }
        // Stable 30 fps on touch devices leaves time for scrolling and input.
        if (this.mobile && this.lastTime !== null && timestamp-this.lastTime < 1000/30-1) {
          this.start(); return;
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

        if ((!this.paused && !this.held) || cameraMoving || Math.abs(this.targetScrollZoom - this.scrollZoom) > 0.0001) {
          this.start();
        }
      };

      start() {
        if (
          this.destroyed || this.frameId !== null ||
          !this.visible ||
          document.hidden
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

        const listen = (type, handler) => canvas.addEventListener(type, handler, { signal:this.controller.signal });
        listen("pointerdown", (event) => {
          this.drag = {
            x: event.clientX,
            y: event.clientY,
          };

          canvas.setPointerCapture(event.pointerId);
        });

        listen("pointermove", (event) => {
          if (this.drag) {
            const deltaX = event.clientX - this.drag.x;
            const deltaY = event.clientY - this.drag.y;

            this.camera.targetYaw += deltaX * 0.007;

            this.camera.targetPitch = Math.max(
              -1.4,
              Math.min(
                1.4,
                this.camera.targetPitch + deltaY * 0.007
              )
            );

            this.drag = {
              x: event.clientX,
              y: event.clientY,
            };
          } else if (event.pointerType === "mouse") {
            const bounds = canvas.getBoundingClientRect();

            const normalizedX =
              (event.clientX - bounds.left) / this.width - 0.5;

            const normalizedY =
              (event.clientY - bounds.top) / this.height - 0.5;

            this.camera.targetYaw = -0.37 + normalizedX * 0.55;
            this.camera.targetPitch = 0.59 + normalizedY * 0.22;
          }

          this.start();
        });

        listen("pointerup", () => {
          this.drag = null;
        });

        listen("pointercancel", () => {
          this.drag = null;
        });

        listen("pointerleave", () => {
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
          { threshold: 0 }
        );

        this.intersectionObserver.observe(canvas);

        this.resizeObserver = new ResizeObserver(() => {
          this.resize();
        });

        this.resizeObserver.observe(canvas);

        document.addEventListener("visibilitychange", () => {
          if (document.hidden) {
            this.stop();
          } else {
            this.start();
          }
        }, { signal: this.controller.signal });
      }
      destroy() { this.destroyed=true; this.stop(); this.controller.abort(); this.intersectionObserver?.disconnect(); this.resizeObserver?.disconnect(); }
    }
