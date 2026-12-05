// Adapted from the supplied reference page.
    export class CelestialOrbit {
      constructor(canvas, articles, onPositions) {
        this.canvas = canvas;
        this.articles = articles; this.onPositions = onPositions; this.controller = new AbortController(); this.held = false;
        this.context = canvas.getContext("2d");
        this.tau = Math.PI * 2;
        this.scrollZoom = 1; this.targetScrollZoom = 1;

        this.config = {
          orbitCount: 36,
          particleCount: articles.length,
          backgroundStarCount: 500,
          dustCount: 720,
          cameraDistance: 6,
          orbitSegments: 96,
          trailSegments: 16,
          maxPixelRatio: 2,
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
              (0.12 + this.random() * 0.32) *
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

        this.canvas.width = Math.round(this.width * pixelRatio);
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
        this.render();
      }

      // Transform an inclined orbital position into camera space.
      project(orbit, angle) {
        const x = orbit.radius * Math.cos(angle);

        const y =
          orbit.radius *
          Math.sin(angle) *
          Math.sin(orbit.inclination);

        const z =
          orbit.radius *
          Math.sin(angle) *
          Math.cos(orbit.inclination);

        const rotation = orbit.rotation + this.camera.yaw;

        const rotatedX =
          x * Math.cos(rotation) + z * Math.sin(rotation);

        const rotatedZ =
          -x * Math.sin(rotation) + z * Math.cos(rotation);

        const rotatedY =
          y * Math.cos(this.camera.pitch) -
          rotatedZ * Math.sin(this.camera.pitch);

        const depth =
          y * Math.sin(this.camera.pitch) +
          rotatedZ * Math.cos(this.camera.pitch);

        const perspective =
          this.focalLength /
          (this.config.cameraDistance - depth);

        return {
          x: this.centerX + rotatedX * perspective,
          y: this.centerY - rotatedY * perspective,
          depth,
          scale:
            perspective /
            (this.focalLength / this.config.cameraDistance),
        };
      }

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
            const angle = index / segments * this.tau;
            const point = this.project(orbit, angle);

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
        const bodies = this.particles.map((particle) => {
          const angle =
            particle.phase + this.time * particle.speed;

          return {
            particle,
            angle,
            position: this.project(particle.orbit, angle),
          };
        });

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
        const context = this.context;

        this.drawBackground();

        context.globalCompositeOperation = "lighter";

        this.drawDust();
        this.drawOrbits();
        this.drawCoreGlow();
        this.drawParticles();
        this.drawCore();

        context.globalCompositeOperation = "source-over";
      }

      animate = (timestamp) => {
        this.frameId = null;

        const deltaTime =
          this.lastTime === null
            ? 0
            : Math.min((timestamp - this.lastTime) / 1000, 0.04);

        this.lastTime = timestamp;

        if (!this.paused && !this.held) {
          this.time += deltaTime;
        }

        this.updateCamera(deltaTime);
        this.render();

        const cameraMoving =
          Math.abs(this.camera.targetYaw - this.camera.yaw) > 0.001 ||
          Math.abs(this.camera.targetPitch - this.camera.pitch) > 0.001;

        if (!this.paused || cameraMoving || Math.abs(this.targetScrollZoom - this.scrollZoom) > 0.0001) {
          this.start();
        }
      };

      start() {
        if (
          this.frameId !== null ||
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

        canvas.addEventListener("pointerdown", (event) => {
          this.drag = {
            x: event.clientX,
            y: event.clientY,
          };

          canvas.setPointerCapture(event.pointerId);
        });

        canvas.addEventListener("pointermove", (event) => {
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

        canvas.addEventListener("pointerup", () => {
          this.drag = null;
        });

        canvas.addEventListener("pointercancel", () => {
          this.drag = null;
        });

        canvas.addEventListener("pointerleave", () => {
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
      destroy() { this.stop(); this.controller.abort(); this.intersectionObserver?.disconnect(); this.resizeObserver?.disconnect(); }
    }
