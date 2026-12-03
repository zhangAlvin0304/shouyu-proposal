const clamp = value => Math.max(0, Math.min(1, value));
const smooth = value => { const x = clamp(value); return x * x * (3 - 2 * x); };
const between = (time, start, end) => smooth((time - start) / (end - start));

export const HERO_DISSOLVE = 0;
export const HERO_CLEAR = 3.6;
export const HERO_HANDOFF = 3.8;
export const HERO_DURATION = 5.4;

export function heroTransitionAt(seconds) {
  const t = Math.max(0, seconds);
  const reveal = between(t, HERO_HANDOFF, HERO_DURATION);
  const original = 1 - between(t, HERO_DISSOLVE, .72);
  return {
    originalOrb: original,
    centerWash: 1 - between(t, HERO_DISSOLVE, 1),
    title: original,
    particles: between(t, HERO_DISSOLVE, HERO_CLEAR),
    particleAppear: between(t, HERO_DISSOLVE, .25),
    subtitle: 1 - between(t, HERO_DISSOLVE, 1.8),
    white: t < HERO_HANDOFF ? between(t, HERO_DISSOLVE, HERO_CLEAR) : 1 - reveal,
    handoff: t >= HERO_HANDOFF,
    reveal,
    done: t >= HERO_DURATION,
  };
}

// Sample the actual masked Orb: each colored speck starts at its original pixel.
// Transparent center and neutral white highlights never become a cloud of white dots.
export function sampleOrbParticles(pixels, sampleSize, rect) {
  const particles = [];
  const step = 5;
  let seed = 2819;
  const random = () => { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296; };
  for (let y = 0; y < sampleSize; y += step) for (let x = 0; x < sampleSize; x += step) {
    const at = (y * sampleSize + x) * 4;
    const r = pixels[at], g = pixels[at + 1], b = pixels[at + 2], alpha = pixels[at + 3] / 255;
    if (alpha < .06 || Math.max(r, g, b) - Math.min(r, g, b) < 8) continue;
    const angle = Math.atan2(y - sampleSize / 2, x - sampleSize / 2) + (random() - .5) * .65;
    const distance = 75 + random() * Math.min(300, rect.width * .65);
    particles.push({
      x: rect.left + x / sampleSize * rect.width,
      y: rect.top + y / sampleSize * rect.height,
      dx: Math.cos(angle) * distance, dy: Math.sin(angle) * distance - 25,
      color: `rgb(${r},${g},${b})`, alpha: alpha * .6,
      delay: random() * .12, swirl: (random() - .5) * 65,
      size: Math.min(3.2, Math.max(1.2, rect.width / sampleSize * step * (.55 + random() * .3))),
    });
  }
  return particles;
}

// The title and the Orb share one movement / fading curve and finish together.
export function particleAt(particle, phase) {
  const progress = clamp((phase.particles - particle.delay) / (1 - particle.delay));
  const travel = 1 - (1 - progress) ** 2;
  return {
    x: particle.x + particle.dx * travel + Math.sin(progress * Math.PI) * particle.swirl,
    y: particle.y + particle.dy * travel + progress * progress * 32,
    size: particle.size * (1 - .45 * progress),
    alpha: particle.alpha * phase.particleAppear * (1 - progress) ** 1.35,
  };
}
