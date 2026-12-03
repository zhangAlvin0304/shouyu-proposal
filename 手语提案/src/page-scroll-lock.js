export function rememberStyle(element, properties) {
  const saved = properties.map(name => [name, element.style.getPropertyValue(name), element.style.getPropertyPriority(name)]);
  return () => saved.forEach(([name, value, priority]) => {
    if (value) element.style.setProperty(name, value, priority);
    else element.style.removeProperty(name);
  });
}

export function lockPage() {
  const body = document.body;
  const html = document.documentElement;
  const restoreBody = rememberStyle(body, ['position', 'top', 'left', 'right', 'width', 'height', 'padding-right', 'overflow']);
  const restoreRoot = rememberStyle(html, ['overflow', 'scroll-behavior']);
  const y = window.scrollY;
  const gutter = Math.max(0, window.innerWidth - html.clientWidth);
  const padding = parseFloat(getComputedStyle(body).paddingRight) || 0;
  html.style.scrollBehavior = 'auto';
  html.style.overflow = 'hidden';
  Object.assign(body.style, {position: 'fixed', top: `${-y}px`, left: '0', right: '0', width: '100%', height: 'auto', overflow: 'visible', paddingRight: `${padding + gutter}px`});
  let position = y;
  return {
    get y() { return position; },
    moveTo(next) { position = next; body.style.top = `${-next}px`; },
    release(next = position) {
      restoreBody();
      html.style.overflow = '';
      window.scrollTo({top: next, left: 0, behavior: 'instant'});
      restoreRoot();
    },
  };
}
