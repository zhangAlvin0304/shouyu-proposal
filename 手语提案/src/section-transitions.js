import {SECTION_MOTIONS, chapterPhase, findChapterBoundary, chapterEntryTransform} from './section-transition-model';
import {rememberStyle, lockPage} from './page-scroll-lock';
import './section-transitions.css';

export function mountSectionTransitions() {
  const entries = SECTION_MOTIONS.flatMap(([id, profile]) => {
    const element = document.getElementById(id);
    return element ? [{id, profile, element}] : [];
  });
  if (entries.length < 2) return null;
  const root = document.documentElement;
  const proposal = document.getElementById('proposal');
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const listeners = [];
  let running = null, frame = 0, lastY = window.scrollY, cooldown = 0, destroyed = false, keyboardUntil = 0, printing = false;
  const on = (target, type, callback, options) => {
    target.addEventListener(type, callback, options);
    listeners.push(() => target.removeEventListener(type, callback, options));
  };
  const bounds = () => entries.map(({element}) => {
    const rect = element.getBoundingClientRect();
    return {top: rect.top + window.scrollY, bottom: rect.bottom + window.scrollY};
  });
  const blocked = () => destroyed || printing || document.hidden || root.classList.contains('hero-transfer-running') || !!document.querySelector('dialog[open]');
  const isControl = target => target?.closest?.('dialog,video,input,textarea,select,[contenteditable="true"]');
  const surface = element => element.querySelector('.definition-card') || element.querySelector('.screen-inner') || element.querySelector('#closing-fold') || element;
  function canScrollInside(target, delta) {
    for (let el = target; el && el !== document.body; el = el.parentElement) {
      if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) {
        if (delta > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
      }
    }
    return false;
  }
  function draw(state) {
    const phase = chapterPhase(state.elapsed, state.reduced);
    state.source.style.opacity = String(1 - phase.exit);
    state.sourceSurface.style.transform = state.reduced ? 'none' : `translateY(${-state.direction * 22 * phase.exit}px) scale(${1 - .012 * phase.exit})`;
    state.layer.style.setProperty('--chapter-cover', String(phase.cover));
    state.layer.style.setProperty('--chapter-sweep', `${state.direction * (phase.handoff ? -1 : 1) * (1 - phase.cover) * 100}%`);
    if (phase.handoff) {
      if (!state.moved) {
        state.lock.moveTo(state.destinationY);
        state.moved = true;
        root.dataset.chapterTransitions = `revealing:${entries[state.to].id}`;
      }
      state.target.style.opacity = String(phase.enter);
      state.targetSurface.style.transform = chapterEntryTransform(state.profile, phase.enter, state.direction, state.reduced);
    }
    return phase.done;
  }
  function finish(cancel = false) {
    const state = running;
    if (!state) return;
    cancelAnimationFrame(state.raf);
    state.restores.forEach(restore => restore());
    if (proposal) proposal.inert = state.inert;
    root.classList.remove('chapter-transfer-running');
    state.layer.remove();
    lastY = cancel ? state.originY : state.destinationY;
    cooldown = performance.now() + 360;
    running = null;
    state.lock.release(lastY);
    root.dataset.chapterTransitions = 'ready';
    if (state.keyboard && !cancel) {
      const focus = state.target.querySelector('h2') || state.target;
      focus.tabIndex = -1; focus.focus({preventScroll: true});
    }
    window.dispatchEvent(new Event('proposal:layout'));
  }
  function tick(now) {
    const state = running;
    if (!state) return;
    state.raf = 0;
    if (document.hidden) { state.last = null; return; }
    state.elapsed += state.last === null ? 0 : Math.min(.06, (now - state.last) / 1000);
    state.last = now;
    try { if (draw(state)) { finish(); return; } }
    catch { finish(); return; }
    state.raf = requestAnimationFrame(tick);
  }
  function start(change, keyboard = false) {
    if (!change || running || blocked() || performance.now() < cooldown) return false;
    const {from, to, direction} = change;
    if (!entries[from] || !entries[to] || Math.abs(from - to) !== 1) return false;
    const geometry = bounds();
    const source = entries[from].element, target = entries[to].element;
    const sourceSurface = surface(source), targetSurface = surface(target);
    const maxY = Math.max(0, root.scrollHeight - window.innerHeight);
    const destinationY = Math.min(maxY, Math.max(0, direction > 0 ? geometry[to].top : geometry[to].bottom - window.innerHeight));
    const layer = document.createElement('div');
    layer.className = 'chapter-cover'; layer.setAttribute('aria-hidden', 'true');
    layer.dataset.effect = media.matches ? 'cinema' : entries[to].profile;
    for (let i = 0; i < 2; i++) { const panel = document.createElement('div'); panel.className = 'chapter-cover__panel'; layer.append(panel); }
    const restores = [rememberStyle(source, ['opacity']), rememberStyle(target, ['opacity']), rememberStyle(sourceSurface, ['transform']), rememberStyle(targetSurface, ['transform'])];
    const originY = window.scrollY;
    const lock = lockPage();
    const state = {from, to, direction, profile: entries[to].profile, source, target, sourceSurface, targetSurface, destinationY, originY, layer, restores, lock, reduced: media.matches, elapsed: 0, last: null, raf: 0, moved: false, keyboard, inert: proposal?.inert};
    running = state;
    document.body.append(layer);
    if (proposal) proposal.inert = true;
    root.classList.add('chapter-transfer-running');
    root.dataset.chapterTransitions = `covering:${entries[from].id}:${entries[to].id}`;
    source.querySelectorAll('video').forEach(video => video.pause());
    try { draw(state); state.raf = requestAnimationFrame(tick); }
    catch { finish(); }
    return true;
  }
  const synchronize = () => { if (!running) lastY = window.scrollY; };
  on(window, 'scroll', () => {
    if (running || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (running) return;
      const y = window.scrollY, before = lastY;
      lastY = y;
      if (!blocked() && performance.now() >= cooldown) start(findChapterBoundary(bounds(), before, y, window.innerHeight), performance.now() < keyboardUntil);
    });
  }, {passive: true});
  on(window, 'wheel', event => {
    if (event.ctrlKey || event.metaKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    if (running) { event.preventDefault(); return; }
    if (isControl(event.target) || canScrollInside(event.target, event.deltaY)) return;
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1);
    if (Math.abs(delta) < 2) return;
    const y = window.scrollY;
    if (start(findChapterBoundary(bounds(), y, y + Math.sign(delta) * Math.min(120, Math.abs(delta)), window.innerHeight))) event.preventDefault();
  }, {passive: false});
  on(window, 'touchmove', event => { if (running) event.preventDefault(); }, {passive: false});
  on(window, 'keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (running) {
      if (event.key === 'Escape') finish();
      if ([' ', 'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', 'Tab'].includes(event.key)) event.preventDefault();
      return;
    }
    if (isControl(event.target) || event.target?.closest?.('a,button,[role="tab"]')) return;
    const delta = ['ArrowDown', 'PageDown'].includes(event.key) || (event.key === ' ' && !event.shiftKey) ? 120 : ['ArrowUp', 'PageUp'].includes(event.key) || (event.key === ' ' && event.shiftKey) ? -120 : 0;
    if (!delta || canScrollInside(event.target, delta)) return;
    keyboardUntil = performance.now() + 350;
    const y = window.scrollY;
    if (start(findChapterBoundary(bounds(), y, y + delta, window.innerHeight), true)) event.preventDefault();
  });
  on(window, 'resize', () => { finish(); synchronize(); });
  on(window, 'load', synchronize);
  on(window, 'pageshow', synchronize);
  on(window, 'hashchange', () => { finish(true); synchronize(); });
  on(window, 'proposal:layout', synchronize);
  on(window, 'hero-transfer:start', () => finish(true));
  on(document, 'visibilitychange', () => {
    if (!running) { synchronize(); return; }
    cancelAnimationFrame(running.raf); running.raf = 0; running.last = null;
    if (!document.hidden) running.raf = requestAnimationFrame(tick);
  });
  on(media, 'change', () => finish());
  on(window, 'beforeprint', () => { printing = true; finish(true); });
  on(window, 'afterprint', () => { printing = false; synchronize(); });
  on(window, 'pagehide', () => finish(true));
  root.dataset.chapterTransitions = 'ready';
  return {
    start, finish, cancel: () => finish(true),
    get active() { return running && {from: running.from, to: running.to, elapsed: running.elapsed}; },
    destroy() { destroyed = true; finish(true); cancelAnimationFrame(frame); listeners.forEach(remove => remove()); delete root.dataset.chapterTransitions; },
  };
}
