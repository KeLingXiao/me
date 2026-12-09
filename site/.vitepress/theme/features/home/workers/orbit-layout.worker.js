import {OrbitLayout} from '../orbit-layout.js';

// Reuse the pure placement/projection methods without constructing a renderer.
self.onmessage = ({data}) => {
  const layout = Object.assign(Object.create(OrbitLayout.prototype), data);
  layout.solveArticles();
  self.postMessage(
    layout.particles.map((particle) => ({
      orbit: layout.orbits.indexOf(particle.orbit),
      phase: particle.phase,
      caption: particle.caption,
    })),
  );
};
