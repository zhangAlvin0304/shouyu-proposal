(() => {
  'use strict';
  // Presentation controls, including the videos mounted inside the definition card.
  document.querySelectorAll('[data-tabs]').forEach(group => {
    const tabs = [...group.querySelectorAll('[role="tab"]')];
    const select = tab => {
      const handled = !group.dispatchEvent(new CustomEvent('market:select', {
        cancelable: true, detail: {panelId: tab.getAttribute('aria-controls')},
      }));
      tabs.forEach(item => {
        const active = item === tab;
        item.setAttribute('aria-selected', String(active));
        item.tabIndex = active ? 0 : -1;
        const panel = document.getElementById(item.getAttribute('aria-controls'));
        if (!handled) panel.hidden = !active;
        if (!active) panel.querySelectorAll('video').forEach(video => video.pause());
      });
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(tab));
      tab.addEventListener('keydown', event => {
        let next;
        if (event.key === 'ArrowRight') next = (i + 1) % tabs.length;
        if (event.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = tabs.length - 1;
        if (next === undefined) return;
        event.preventDefault(); select(tabs[next]); tabs[next].focus();
      });
    });
  });
  document.querySelectorAll('[data-demo-carousel]').forEach(group => {
    const panels = [...group.querySelectorAll('.product-demo__panel')];
    if (!panels.length) return;
    const count = group.querySelector('[data-demo-count]');
    const progress = group.querySelector('[data-demo-progress]');
    const status = group.querySelector('[data-demo-status]');
    let active = Math.max(0, panels.findIndex(panel => !panel.hidden));
    const select = index => {
      active = (index + panels.length) % panels.length;
      panels.forEach((panel, i) => {
        panel.hidden = i !== active;
        if (panel.hidden) panel.querySelectorAll('video').forEach(video => video.pause());
      });
      count.textContent = String(active + 1).padStart(2, '0');
      progress.style.transform = `scaleX(${(active + 1) / panels.length})`;
      progress.parentElement.setAttribute('aria-valuenow', String(active + 1));
      status.textContent = `${active + 1} / ${panels.length}：${panels[active].dataset.demoLabel}`;
    };
    group.querySelector('[data-demo-prev]').addEventListener('click', () => select(active - 1));
    group.querySelector('[data-demo-next]').addEventListener('click', () => select(active + 1));
    group.querySelector('.product-demo__controls').addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const target = { ArrowLeft: active - 1, ArrowRight: active + 1, Home: 0, End: panels.length - 1 }[event.key];
      if (target === undefined) return;
      event.preventDefault();
      select(target);
    });
    select(active);
  });
  // A selected clip starts only on the viewer's request; hidden clips never keep playing.
  const demoVideos = [...document.querySelectorAll('.product-demo video')];
  demoVideos.forEach(video => {
    video.addEventListener('play', () => demoVideos.forEach(other => { if (other !== video) other.pause(); }));
  });
  const demoObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => { if (!entry.isIntersecting) entry.target.pause(); });
  });
  demoVideos.forEach(video => demoObserver.observe(video));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) demoVideos.forEach(video => video.pause());
  });
  const dialog = document.querySelector('.image-dialog');
  const enlarged = dialog.querySelector('img');
  // Delegate so screenshots added by the animated React detail panels also open.
  document.addEventListener('click', event => {
    const button = event.target.closest('.image-zoom');
    if (!button) return;
    const original = button.querySelector('img');
    enlarged.src = original.src; enlarged.alt = original.alt;
    dialog.querySelector('.image-caption').textContent = original.alt;
    dialog.showModal();
  });
  dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });

  // Chapter handoffs are shared by src/section-transitions.js.
  // Keep native video/dialog behavior independent from scroll presentation.
})();
