import {rememberStyle, lockPage} from './page-scroll-lock';
import {heroTransitionAt, sampleOrbParticles, particleAt} from './hero-transition-model';
import './hero-transition.css';

let orbCapture = null;

// Called immediately after WebGL draws, before its non-preserved buffer is cleared.
export function captureHeroOrbFrame(canvas) { orbCapture?.(canvas); }

function makeOrbSnapshot(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d', {willReadFrequently: true});
  if (!context) return null;
  const center = size / 2;
  const mask = context.createRadialGradient(center, center, 0, center, center, size / Math.SQRT2);
  [[0, 0], [.34, 0], [.48, 1], [.54, 1], [.74, 0], [1, 0]].forEach(([stop, alpha]) => mask.addColorStop(stop, `rgba(0,0,0,${alpha})`));
  const applyMask = () => {
    context.globalCompositeOperation = 'destination-in';
    context.fillStyle = mask;
    context.fillRect(0, 0, size, size);
    context.globalCompositeOperation = 'source-over';
  };
  // Match the existing soft-gradient fallback when WebGL is unavailable.
  const base = context.createLinearGradient(0, 0, size, size);
  base.addColorStop(0, '#d2b5f5'); base.addColorStop(.5, '#c8cff6'); base.addColorStop(1, '#b8e8f2');
  const fallback = () => {
    context.filter = 'none';
    context.globalCompositeOperation = 'source-over';
    context.clearRect(0, 0, size, size);
    context.fillStyle = base; context.fillRect(0, 0, size, size); applyMask();
  };
  fallback();
  return {
    particles(rect) {
      try { return sampleOrbParticles(context.getImageData(0, 0, size, size).data, size, rect); }
      catch { return []; }
    },
    capture(source) {
      if (!source.width || !source.height) return false;
      try {
        context.clearRect(0, 0, size, size);
        context.filter = 'blur(2px)';
        context.drawImage(source, 0, 0, size, size);
        context.filter = 'none';
        applyMask();
        return true;
      } catch { fallback(); return false; }
    },
  };
}

function makeTitleParticles(title) {
  const rect = title.getBoundingClientRect();
  const mask = document.createElement('canvas');
  mask.width = Math.ceil(rect.width + 8); mask.height = Math.ceil(rect.height + 8);
  const context = mask.getContext('2d', {willReadFrequently: true});
  if (!context) return [];
  context.textAlign = 'center'; context.textBaseline = 'alphabetic'; context.fillStyle = '#171922';
  for (const line of title.querySelectorAll('span')) {
    const bounds = line.getBoundingClientRect();
    const style = getComputedStyle(line);
    context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    if ('letterSpacing' in context) context.letterSpacing = style.letterSpacing;
    const metrics = context.measureText(line.textContent);
    const ascent = metrics.actualBoundingBoxAscent || parseFloat(style.fontSize) * .8;
    const descent = metrics.actualBoundingBoxDescent || parseFloat(style.fontSize) * .1;
    const baseline = bounds.top - rect.top + (bounds.height - ascent - descent) / 2 + ascent + 4;
    context.fillText(line.textContent, bounds.left - rect.left + bounds.width / 2 + 4, baseline);
  }
  const pixels = context.getImageData(0, 0, mask.width, mask.height).data;
  const particles = [];
  let seed = 527;
  const random = () => { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296; };
  for (let y = 0; y < mask.height; y += 2) for (let x = 0; x < mask.width; x += 2) {
    const alpha = pixels[(y * mask.width + x) * 4 + 3] / 255;
    if (alpha < .18) continue;
    const angle = Math.atan2(y - mask.height / 2, x - mask.width / 2) + (random() - .5) * 1.7;
    const distance = 100 + random() * Math.min(360, window.innerWidth * .38);
    particles.push({
      x: rect.left + x - 4, y: rect.top + y - 4,
      dx: Math.cos(angle) * distance, dy: Math.sin(angle) * distance * .7 - 45,
      alpha, delay: random() * .12, size: 1.15 + random() * .8, swirl: (random() - .5) * 70,
    });
  }
  return particles;
}

export function mountHeroTransition() {
  const hero = document.getElementById('home');
  const definition = document.getElementById('definition');
  const proposal = document.getElementById('proposal');
  const orb = document.getElementById('hero-orb');
  const title = hero?.querySelector('h1');
  const subtitle = hero?.querySelector('.copy > p');
  if (!hero || !definition || !proposal || !orb || !title || !subtitle) return null;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let running = null;
  let cooldown = 0;
  let wheelAmount = 0;
  let lastWheel = 0;
  let touchY = null;
  const listeners = [];
  const listen = (target, name, fn, options) => {
    target.addEventListener(name, fn, options);
    listeners.push(() => target.removeEventListener(name, fn, options));
  };
  const isControl = target => target?.closest?.('a,button,input,textarea,select,[contenteditable="true"],[role="dialog"]');
  const eligible = () => {
    const rect = hero.getBoundingClientRect();
    return !running && !reduced.matches && performance.now() >= cooldown &&
      rect.top <= 4 && rect.top >= -Math.min(80, window.innerHeight * .12) && rect.bottom >= window.innerHeight * .85;
  };

  function handoff(state) {
    if (state.moved) return;
    state.moved = true;
    state.lock.moveTo(Math.round(state.lock.y + definition.getBoundingClientRect().top));
    definition.style.opacity = '0';
    orbCapture = null;
  }
  function finish(toDefinition = true) {
    const state = running;
    if (!state) return;
    cancelAnimationFrame(state.raf);
    if (toDefinition) handoff(state);
    running = null;
    orbCapture = null;
    state.restore();
    hero.inert = state.heroInert; proposal.inert = state.proposalInert;
    document.documentElement.classList.remove('hero-transfer-running');
    state.lock.release(toDefinition ? state.lock.y : state.startY);
    state.layer.remove();
    cooldown = performance.now() + 800;
    wheelAmount = 0;
    if (toDefinition && state.keyboard) {
      const target = document.getElementById('definition-title');
      if (target) { target.tabIndex = -1; target.focus({preventScroll: true}); }
    }
    window.dispatchEvent(new Event('proposal:layout'));
  }
  function draw(state) {
    const phase = heroTransitionAt(state.elapsed);
    const {context, width, height} = state;
    context.clearRect(0, 0, width, height);
    if (!phase.handoff) {
      for (const group of [state.orbParticles, state.particles]) for (const particle of group) {
        const point = particleAt(particle, phase);
        if (point.alpha < .005) continue;
        context.globalAlpha = point.alpha;
        context.fillStyle = particle.color || '#171922';
        context.fillRect(point.x, point.y, point.size, point.size);
      }
      context.globalAlpha = 1;
    }
    orb.style.opacity = String(.4 * phase.originalOrb);
    hero.style.setProperty('--hero-center-wash', String(phase.centerWash));
    title.style.opacity = String(phase.title);
    subtitle.style.opacity = String(phase.subtitle);
    state.white.style.opacity = String(phase.white);
    if (phase.handoff) { handoff(state); definition.style.opacity = String(phase.reveal); }
    return phase.done;
  }
  function tick(now) {
    const state = running;
    if (!state) return;
    state.raf = 0;
    if (document.hidden) { state.last = null; return; }
    state.elapsed += state.last === null ? 0 : Math.min(.05, (now - state.last) / 1000);
    state.last = now;
    try {
      if (draw(state)) { finish(); return; }
    } catch { finish(); return; }
    state.raf = requestAnimationFrame(tick);
  }
  function start(keyboard = false) {
    if (!eligible()) return false;
    const layer = document.createElement('div');
    layer.className = 'hero-transfer-layer'; layer.setAttribute('aria-hidden', 'true');
    const canvas = document.createElement('canvas'); canvas.className = 'hero-transfer-particles';
    const white = document.createElement('div'); white.className = 'hero-transfer-white';
    const context = canvas.getContext('2d');
    const snapshot = makeOrbSnapshot();
    if (!context || !snapshot) return false;
    const width = window.innerWidth; const height = window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
    context.scale(ratio, ratio);
    const lock = lockPage();
    const restores = [orb, title, subtitle, definition].map(element => rememberStyle(element, ['opacity']));
    restores.push(rememberStyle(hero, ['--hero-center-wash']));
    const rect = orb.getBoundingClientRect();
    let particles;
    try { particles = makeTitleParticles(title); } catch { particles = []; }
    layer.append(canvas, white); document.body.append(layer);
    running = {
      lock, layer, white, context, particles, orbParticles: snapshot.particles(rect), width, height, keyboard,
      startY: lock.y,
      elapsed: 0, last: null, raf: 0, moved: false,
      heroInert: hero.inert, proposalInert: proposal.inert,
      restore: () => restores.forEach(restore => restore()),
    };
    hero.inert = true; proposal.inert = true;
    document.documentElement.classList.add('hero-transfer-running');
    window.dispatchEvent(new Event('hero-transfer:start'));
    // Read one fresh WebGL frame, then scatter its pixels without resampling or new Orbs.
    orbCapture = source => {
      if (!running || running.moved || running.elapsed > .2) { orbCapture = null; return; }
      if (snapshot.capture(source)) {
        const points = snapshot.particles(rect);
        if (points.length) { running.orbParticles = points; orbCapture = null; }
      }
    };
    try { draw(running); } catch { finish(); return true; }
    running.raf = requestAnimationFrame(tick);
    return true;
  }
  listen(window, 'wheel', event => {
    if (event.ctrlKey || event.metaKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    if (running) {
      if (event.cancelable) event.preventDefault();
      if (event.deltaY < -24 && running.elapsed > .3 && !running.moved) finish(false);
      return;
    }
    if (event.deltaY <= 0 || !eligible() || isControl(event.target)) return;
    const now = performance.now();
    if (now - lastWheel > 220) wheelAmount = 0;
    lastWheel = now;
    wheelAmount += event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1);
    if (event.cancelable) event.preventDefault();
    if (wheelAmount >= 22 && !start()) window.scrollBy({top: wheelAmount, behavior: 'instant'});
  }, {passive: false});
  listen(window, 'touchstart', event => { touchY = event.touches.length === 1 ? event.touches[0].clientY : null; }, {passive: true});
  listen(window, 'touchmove', event => {
    if (touchY === null || event.touches.length !== 1) return;
    const distance = touchY - event.touches[0].clientY;
    if (running) { if (event.cancelable) event.preventDefault(); return; }
    if (distance > 18 && eligible() && !isControl(event.target) && start()) {
      if (event.cancelable) event.preventDefault();
    }
  }, {passive: false});
  listen(window, 'touchend', () => { touchY = null; }, {passive: true});
  listen(window, 'keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (running) {
      if (event.key === 'Escape') { event.preventDefault(); finish(); }
      else if (event.key === 'ArrowUp' || event.key === 'PageUp') { event.preventDefault(); finish(false); }
      else if ([' ', 'ArrowDown', 'PageDown', 'Tab', 'Home', 'End'].includes(event.key)) event.preventDefault();
      return;
    }
    if (!event.shiftKey && [' ', 'ArrowDown', 'PageDown'].includes(event.key) && !isControl(event.target) && start(true)) event.preventDefault();
  });
  listen(document, 'visibilitychange', () => {
    if (!running) return;
    running.last = null;
    cancelAnimationFrame(running.raf); running.raf = 0;
    if (!document.hidden) running.raf = requestAnimationFrame(tick);
  });
  listen(window, 'resize', () => {
    if (running && (Math.abs(window.innerWidth - running.width) > 32 || Math.abs(window.innerHeight - running.height) > 80)) finish();
  });
  listen(window, 'pagehide', () => finish(false));
  listen(window, 'beforeprint', () => finish(false));
  listen(reduced, 'change', () => { if (reduced.matches) finish(); });
  return {
    start, cancel: () => finish(false), finish: () => finish(),
    get phase() { return running ? heroTransitionAt(running.elapsed) : null; },
    destroy() { finish(false); listeners.forEach(remove => remove()); },
  };
}
