(() => {
  const stage = document.querySelector('.future-stage');
  if (!stage) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const portrait = stage.querySelector('.future-portrait');
  const heading = stage.querySelector('.future-heading');
  const headline = [...heading.querySelectorAll('h3 span')];
  const copy = stage.querySelector('.future-social');
  const title = copy.querySelector('h4');
  const description = copy.querySelector('p');
  const status = stage.querySelector('[data-future-status]');
  const details = [...stage.querySelectorAll('details.future-card')];
  const items = new Map([[copy.dataset.futureKey, {
    title: title.textContent,
    description: description.textContent,
    headline: headline.map(line => line.textContent),
  }]]);
  let active = copy.dataset.futureKey;
  let switchAnimations = [];

  const updateHeadlineContrast = () => {
    heading.style.setProperty('--future-image-ink', active === 'commercial' ? '#151c2c' : '#fff');
    const image = portrait.getBoundingClientRect();
    headline.forEach(line => {
      const bounds = line.getBoundingClientRect();
      const overlaps = bounds.bottom > image.top && bounds.top < image.bottom &&
        bounds.right > image.left && bounds.left < image.right;
      line.classList.toggle('is-over-image', overlaps);
      if (!overlaps) return;
      line.style.setProperty('--future-white-start', `${Math.max(0, image.left - bounds.left)}px`);
      line.style.setProperty('--future-white-end', `${Math.min(bounds.width, image.right - bounds.left)}px`);
    });
  };

  details.forEach(card => {
    items.set(card.dataset.futureKey, {
      title: card.querySelector('.future-card-label strong').textContent,
      description: card.querySelector('.future-card-copy').textContent,
      headline: [card.dataset.headlineFirst, card.dataset.headlineSecond],
    });
  });

  // A print-only copy retains all three original paragraphs after interactive swaps.
  const printCopy = document.createElement('div');
  printCopy.className = 'future-print-copy';
  items.forEach(item => {
    const article = document.createElement('article');
    const label = document.createElement('h4');
    const paragraph = document.createElement('p');
    label.textContent = item.title;
    paragraph.textContent = item.description;
    article.append(label, paragraph);
    printCopy.append(article);
  });
  stage.append(printCopy);

  const stopSwitchAnimations = () => {
    switchAnimations.forEach(animation => animation.cancel());
    switchAnimations = [];
  };
  const updateButton = (button, key) => {
    button.dataset.futureKey = key;
    button.querySelector('.future-card-label strong').textContent = items.get(key).title;
    button.setAttribute('aria-label', `展示${items.get(key).title}`);
  };
  details.forEach(card => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'future-card';
    button.setAttribute('aria-controls', 'future-feature-image future-feature-heading future-feature-copy');
    button.append(...card.querySelector('summary').childNodes);
    updateButton(button, card.dataset.futureKey);
    button.addEventListener('click', () => {
      const next = button.dataset.futureKey;
      const item = items.get(next);
      if (!item || next === active) return;
      stopSwitchAnimations();
      // Move decoded image nodes, keeping their crop, alt text and original sources together.
      const previousImage = portrait.querySelector('img');
      const nextImage = button.querySelector('img');
      portrait.replaceChildren(nextImage);
      button.querySelector('.future-card-photo').replaceChildren(previousImage);
      title.textContent = item.title;
      description.textContent = item.description;
      headline.forEach((line, index) => { line.textContent = item.headline[index]; });
      copy.dataset.futureKey = next;
      updateButton(button, active);
      active = next;
      status.textContent = `已展示：${item.title}`;
      updateHeadlineContrast();
      if (!reduced.matches && typeof nextImage.animate === 'function') {
        switchAnimations = [
          nextImage.animate([{opacity: .25}, {opacity: 1}], {duration: 480, easing: 'ease-out'}),
          ...[heading, copy].map(element => element.animate(
            [{opacity: .2, transform: 'translateY(10px)'}, {opacity: 1, transform: 'translateY(0)'}],
            {duration: 420, easing: 'cubic-bezier(.22,1,.36,1)'}
          )),
        ];
      }
    });
    card.replaceWith(button);
  });
  stage.classList.add('is-switchable');
  updateHeadlineContrast();
  if ('ResizeObserver' in window) {
    const resize = new ResizeObserver(updateHeadlineContrast);
    resize.observe(stage);
    resize.observe(heading);
  }
  window.addEventListener('resize', updateHeadlineContrast, {passive: true});
  document.fonts?.ready.then(updateHeadlineContrast);
  // The page transition controller handles the chapter entrance as one layer.
  // Image/copy swapping and pointer parallax remain local to this component.
  const reset = () => {
    stage.style.setProperty('--future-x', '0px');
    stage.style.setProperty('--future-y', '0px');
  };
  stage.addEventListener('pointermove', event => {
    if (reduced.matches || !fine.matches || event.pointerType === 'touch') return;
    const rect = stage.getBoundingClientRect();
    stage.style.setProperty('--future-x', `${((event.clientX - rect.left) / rect.width - .5) * 10}px`);
    stage.style.setProperty('--future-y', `${((event.clientY - rect.top) / rect.height - .5) * 8}px`);
  }, {passive: true});
  stage.addEventListener('pointerleave', reset);
  reduced.addEventListener('change', () => {
    if (!reduced.matches) return;
    reset();
    stopSwitchAnimations();
  });
})();
