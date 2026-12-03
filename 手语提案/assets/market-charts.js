(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let typingSuppressedUntil = 0;
  // Type the black numeric values in all five chart legends selected by the user.
  function createTypewriter(legend) {
    const characterDelay = 100;
    const valueStagger = 150;
    const typedValues = legend ? [...legend.querySelectorAll('strong')].map(element => {
      const text = element.textContent;
      const accessible = document.createElement('span');
      accessible.className = 'sr-only';
      accessible.textContent = text;
      const visual = document.createElement('span');
      visual.setAttribute('aria-hidden', 'true');
      const chars = Array.from(text, char => {
        const span = document.createElement('span');
        span.className = 'iso-type-char';
        span.textContent = char;
        visual.append(span);
        return span;
      });
      element.replaceChildren(accessible, visual);
      return { chars, shown: chars.length };
    }) : [];
    let typingFrame = 0;
    let inView = false;
    function finishTyping() {
      cancelAnimationFrame(typingFrame);
      typingFrame = 0;
      legend?.removeAttribute('data-typing');
      typedValues.forEach(value => {
        value.shown = value.chars.length;
        value.chars.forEach(char => { char.style.removeProperty('opacity'); char.classList.remove('is-caret'); });
      });
    }
    function typeValues() {
      if (!legend || typingFrame || reduced.matches || document.hidden || legend.closest('[hidden]') || performance.now() < typingSuppressedUntil) return;
      const rect = legend.getBoundingClientRect();
      if (rect.top >= innerHeight || rect.bottom <= 0) return;
      legend.setAttribute('data-typing', '');
      typedValues.forEach(value => { value.shown = 0; value.chars.forEach(char => { char.style.opacity = '0'; }); });
      const start = performance.now();
      function tick(now) {
        if (reduced.matches || document.hidden || legend.closest('[hidden]')) { finishTyping(); return; }
        let complete = true;
        typedValues.forEach((value, index) => {
          const shown = Math.max(0, Math.min(value.chars.length, Math.floor((now - start - index * valueStagger) / characterDelay)));
          if (shown !== value.shown) {
            value.chars.forEach((char, i) => {
              char.style.opacity = i < shown ? '1' : '0';
              char.classList.toggle('is-caret', i === shown - 1 && shown < value.chars.length);
            });
            value.shown = shown;
          }
          if (shown < value.chars.length) complete = false;
        });
        if (complete) finishTyping();
        else typingFrame = requestAnimationFrame(tick);
      }
      typingFrame = requestAnimationFrame(tick);
    }
    if (legend) {
      const typeObserver = new IntersectionObserver(([entry]) => {
        const visible = entry.isIntersecting && entry.intersectionRatio >= .2;
        if (!visible) finishTyping();
        else if (!inView) typeValues();
        inView = visible;
      }, { threshold: [0, .2] });
      typeObserver.observe(legend);
      legend.addEventListener('pointerenter', event => { if (event.pointerType !== 'touch') typeValues(); });
      legend.addEventListener('click', typeValues);
    }
    return { play: typeValues, finish: finishTyping };
  }
  const typewriters = new Map([...document.querySelectorAll('.iso-figure[data-chart]')].map(figure => [figure, createTypewriter(figure.querySelector('.iso-legend'))]));
  const plots = [...document.querySelectorAll('.iso-plot')].map(plot => {
    const bars = [...plot.querySelectorAll('.iso-bar')].map(bar => ({
      element: bar,
      order: Number(bar.dataset.riseOrder),
      faces: [...bar.querySelectorAll('[data-rise-base]')].map(element => ({
        element,
        original: element.getAttribute('points'),
        points: [...element.points].map(p => [p.x, p.y]),
        bases: element.dataset.riseBase.split(' ').map(Number)
      })),
      label: bar.querySelector('.iso-value'),
      labelY: bar.querySelector('.iso-value').getAttribute('y'),
      labelBase: Number(bar.querySelector('.iso-value').dataset.riseLabelBase)
    }));
    let frame = 0;
    const duration = 1000;
    const stagger = 90;

    function paint(bar, progress) {
      // Animate only vertical height. Footprints, perspective and data labels stay accurate.
      const rise = 1 - Math.pow(1 - progress, 3);
      for (const face of bar.faces) {
        face.element.setAttribute('points', face.points.map(([x, y], i) =>
          `${x},${(face.bases[i] + (y - face.bases[i]) * rise).toFixed(2)}`
        ).join(' '));
      }
      bar.label.setAttribute('y', (bar.labelBase + (Number(bar.labelY) - bar.labelBase) * rise).toFixed(2));
      bar.element.style.opacity = Math.min(1, progress * 7);
    }

    function finish() {
      cancelAnimationFrame(frame);
      frame = 0;
      for (const bar of bars) {
        for (const face of bar.faces) face.element.setAttribute('points', face.original);
        bar.label.setAttribute('y', bar.labelY);
        bar.element.style.removeProperty('opacity');
      }
      plot.removeAttribute('data-rising');
    }

    function replay(fast = false) {
      if (frame || reduced.matches || document.hidden || plot.closest('[hidden]')) return;
      typewriters.get(plot.closest('.iso-figure'))?.play();
      const start = performance.now();
      const riseDuration = fast === true ? 620 : duration;
      const riseStagger = fast === true ? 40 : stagger;
      plot.setAttribute('data-rising', '');
      bars.forEach(bar => paint(bar, 0));
      function tick(now) {
        if (reduced.matches || document.hidden || plot.closest('[hidden]')) { finish(); return; }
        for (const bar of bars) paint(bar, Math.max(0, Math.min(1, (now - start - bar.order * riseStagger) / riseDuration)));
        if (now - start >= riseDuration + (bars.length - 1) * riseStagger) finish();
        else frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    }

    plot.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch') replay();
    });
    // Native click also covers taps without firing during a horizontal touch scroll.
    plot.addEventListener('click', replay);
    plot.addEventListener('focus', () => { if (plot.matches(':focus-visible')) replay(); });
    plot.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      replay();
    });
    return { plot, finish, replay };
  });

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) plots.find(item => item.plot === entry.target)?.finish();
    });
  });
  plots.forEach(({ plot }) => observer.observe(plot));
  const market = document.querySelector('.market-charts');
  market?.addEventListener('market:prepare', () => {
    typingSuppressedUntil = performance.now() + 1400;
    plots.forEach(item => item.finish());
    typewriters.forEach(item => item.finish());
  });
  market?.addEventListener('market:shown', event => {
    plots.forEach(item => {
      if (event.detail.animate && event.detail.panel.contains(item.plot)) item.replay(true);
      else item.finish();
    });
  });
  reduced.addEventListener('change', () => { if (reduced.matches) { plots.forEach(item => item.finish()); typewriters.forEach(item => item.finish()); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { plots.forEach(item => item.finish()); typewriters.forEach(item => item.finish()); } });
})();
