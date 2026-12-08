export class OrbitLayout {
  layoutRandom() {
    this.layoutSeed = (this.layoutSeed * 16807) % 2147483647;
    return this.layoutSeed / 2147483647;
  }

  solveArticles() {
    // Choose positions once. Never resolve label collisions during animation:
    // each caption must stay attached to the same moving article star.
    if (this.articlesPlaced || this.width < 2 || this.height < 2) return;
    this.articlesPlaced = true;
    this.cosYaw = Math.cos(this.camera.yaw);
    this.sinYaw = Math.sin(this.camera.yaw);
    this.cosPitch = Math.cos(this.camera.pitch);
    this.sinPitch = Math.sin(this.camera.pitch);
    const order = [...this.particles];
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(this.layoutRandom() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const placed = [],
      uses = new Map();
    const bands = [
      this.orbits.slice(10, 19),
      this.orbits.slice(19, 29),
      this.orbits.slice(29),
    ];
    for (let index = 0; index < order.length; index++) {
      const particle = order[index];
      // Outer, inclined paths occupy more screen area than the central disc.
      const band =
        index / order.length < 0.1
          ? bands[0]
          : index / order.length < 0.45
            ? bands[1]
            : bands[2];
      const fontSize = this.mobile ? 10 : 11;
      const width = Math.min(
        this.mobile ? 112 : 180,
        Array.from(particle.article.title).reduce(
          (sum, char) => sum + (char.charCodeAt(0) > 255 ? 1 : 0.58) * fontSize,
          10,
        ),
      );
      let best;
      for (let sample = 0; sample < 96; sample++) {
        const orbit = band[Math.floor(this.layoutRandom() * band.length)];
        const phase = this.layoutRandom() * this.tau;
        const position = this.project(orbit, phase);
        const {x, y} = position;
        const captions = [
          {side: 'right', left: x + 14, top: y - 10},
          {side: 'left', left: x - 14 - width, top: y - 10},
          {side: 'below', left: x - width / 2, top: y + 14},
        ];
        for (const caption of captions) {
          const rect = {
            ...caption,
            right: caption.left + width,
            bottom: caption.top + 24,
          };
          const clipped =
            Math.max(0, 8 - rect.left) +
            Math.max(0, rect.right - this.width + 8) +
            Math.max(0, 12 - rect.top) +
            Math.max(0, rect.bottom - this.height + 16);
          let cost = clipped * 200 + (uses.get(orbit) || 0) * 40;
          let nearest = Math.min(this.width, this.height);
          for (const previous of placed) {
            const overlapX = Math.max(
              0,
              Math.min(rect.right + 5, previous.rect.right + 5) -
                Math.max(rect.left - 5, previous.rect.left - 5),
            );
            const overlapY = Math.max(
              0,
              Math.min(rect.bottom + 3, previous.rect.bottom + 3) -
                Math.max(rect.top - 3, previous.rect.top - 3),
            );
            cost += overlapX * overlapY;
            nearest = Math.min(
              nearest,
              Math.hypot(x - previous.position.x, y - previous.position.y),
            );
          }
          cost +=
            Math.max(0, 32 - Math.hypot(x - this.centerX, y - this.centerY)) *
            30;
          cost -= Math.min(nearest, 120) * 3;
          if (!best || cost < best.cost)
            best = {orbit, phase, position, rect, cost};
        }
      }
      particle.orbit = best.orbit;
      particle.phase = best.phase;
      particle.caption = best.rect.side;
      uses.set(best.orbit, (uses.get(best.orbit) || 0) + 1);
      placed.push(best);
    }
  }

  prepareOrbit(orbit) {
    if (orbit.basis) return;
    const c = Math.cos(orbit.rotation),
      d = Math.sin(orbit.rotation);
    const si = Math.sin(orbit.inclination),
      ci = Math.cos(orbit.inclination);
    orbit.basis = [
      orbit.radius * c,
      0,
      -orbit.radius * d,
      orbit.radius * ci * d,
      orbit.radius * si,
      orbit.radius * ci * c,
    ];
  }

  worldPosition(orbit, angle, out = {}) {
    this.prepareOrbit(orbit);
    const b = orbit.basis,
      c = Math.cos(angle),
      s = Math.sin(angle);
    out.x = b[0] * c + b[3] * s;
    out.y = b[1] * c + b[4] * s;
    out.z = b[2] * c + b[5] * s;
    return out;
  }

  projectWorld(point, out = {}) {
    const x = point.x * this.cosYaw + point.z * this.sinYaw;
    const z = -point.x * this.sinYaw + point.z * this.cosYaw;
    const y = point.y * this.cosPitch - z * this.sinPitch;
    const depth = point.y * this.sinPitch + z * this.cosPitch;
    const perspective = this.focalLength / (this.config.cameraDistance - depth);
    out.x = this.centerX + x * perspective;
    out.y = this.centerY - y * perspective;
    out.depth = depth;
    out.scale =
      this.config.cameraDistance / (this.config.cameraDistance - depth);
    return out;
  }

  project(orbit, angle, out = {}, world = {}) {
    return this.projectWorld(this.worldPosition(orbit, angle, world), out);
  }
}
