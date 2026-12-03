(() => {
  'use strict';
  const root = document.querySelector('.market-charts');
  const host = root?.querySelector('.chart-panels');
  if (!host) return;
  const panels = [...host.querySelectorAll('[role="tabpanel"]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let active = panels.find(panel => !panel.hidden) || panels[0];
  let animations = [], ghosts = [], generation = 0;
  const layout = () => window.dispatchEvent(new Event('proposal:layout'));
  const signal = (name, detail) => root.dispatchEvent(new CustomEvent(name, {detail}));
  function settle() {
    generation++;
    animations.forEach(animation => animation.cancel());
    animations = [];
    ghosts.forEach(ghost => ghost.remove()); ghosts = [];
    host.classList.remove('is-moving');
    layout();
  }
  function animate(element, keyframes, options) {
    const animation = element.animate(keyframes, {duration: 680, easing: 'cubic-bezier(.2,.75,.2,1)', fill: 'both', ...options});
    animations.push(animation);
    return animation;
  }
  function select(panel) {
    if (!panel || panel === active) return;
    // Interrupt at the current rendered positions; the newest click always wins.
    const old = [...active.querySelectorAll('.iso-figure')].map(element => ({element, rect: element.getBoundingClientRect()}));
    const oldHeight = host.getBoundingClientRect().height;
    settle();
    signal('market:prepare');
    panels.forEach(item => { item.hidden = item !== panel; });
    active = panel;
    const figures = [...panel.querySelectorAll('.iso-figure')];
    const incoming = figures.map(element => ({element, rect: element.getBoundingClientRect()}));
    const hostRect = host.getBoundingClientRect();
    const newHeight = hostRect.height;
    layout();
    if (reduced.matches || document.hidden || !host.animate || !oldHeight || !newHeight) {
      signal('market:shown', {panel, animate: false});
      return;
    }
    host.classList.add('is-moving');
    const token = generation;
    try {
      // Cabinet recesses recede as the new trays pull forward; no duplicated chart data.
      old.forEach(({rect}, i) => {
        const ghost = document.createElement('div');
        ghost.className = 'market-drawer-recess'; ghost.setAttribute('aria-hidden', 'true');
        Object.assign(ghost.style, {left: `${rect.left - hostRect.left}px`, top: `${rect.top - hostRect.top}px`, width: `${rect.width}px`, height: `${rect.height}px`});
        host.append(ghost); ghosts.push(ghost);
        animate(ghost, [
          {transform: 'translateY(0) scale(1)', opacity: .65},
          {transform: 'translateY(-48px) scale(.9)', opacity: 0},
        ], {duration: 380, delay: i * 25});
      });
      // FLIP: the existing two-column slots smoothly become one wide drawer (and back).
      incoming.forEach(({element, rect}, i) => {
        const previous = old[Math.min(i, old.length - 1)]?.rect;
        const dx = previous ? previous.left - rect.left : 0;
        const dy = previous ? previous.top - rect.top : 0;
        const sx = previous && rect.width ? previous.width / rect.width : .96;
        const sy = previous && rect.height ? Math.max(.65, Math.min(1.35, previous.height / rect.height)) : .96;
        animate(element, [
          {transform: `translate(${dx}px,${dy - 28}px) scale(${sx},${sy * .94})`, opacity: .35, boxShadow: '0 3px 8px rgba(52,76,135,.04)'},
          {transform: 'translate(0,7px) scale(1.008)', opacity: 1, offset: .78, boxShadow: '0 20px 36px rgba(52,76,135,.14)'},
          {transform: 'translate(0,0) scale(1)', opacity: 1, boxShadow: '0 8px 24px rgba(52,76,135,.06)'},
        ], {delay: i * 45});
        element.querySelectorAll('.iso-legend li').forEach((item, index) => {
          animate(item, [
            {transform: 'translateY(18px)', opacity: .4},
            {transform: 'translateY(0)', opacity: 1},
          ], {duration: 460, delay: index * 28, easing: 'cubic-bezier(.16,1,.3,1)'});
        });
      });
      animate(host, [{height: `${oldHeight}px`}, {height: `${newHeight}px`}]);
      signal('market:shown', {panel, animate: true});
      Promise.all(animations.map(animation => animation.finished.catch(() => {}))).then(() => {
        if (token === generation) settle();
      });
    } catch { settle(); signal('market:shown', {panel, animate: false}); }
  }
  root.addEventListener('market:select', event => {
    const panel = panels.find(item => item.id === event.detail?.panelId);
    if (!panel) return;
    event.preventDefault(); select(panel);
  });
  reduced.addEventListener('change', () => { if (reduced.matches) settle(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) settle(); });
  window.addEventListener('resize', settle, {passive: true});
  window.addEventListener('beforeprint', settle);
  root.dataset.dataMotion = 'magic-move-drawers';
})();
