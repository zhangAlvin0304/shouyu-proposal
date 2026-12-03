(() => {
  const board = document.querySelector('.showcase-board');
  if (!board || !('IntersectionObserver' in window)) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let started = false;
  let settleTimer;
  if (!motion.matches) board.classList.add('is-drawing');
  const observer = new IntersectionObserver(entries => {
    const visible = entries[0].isIntersecting;
    board.classList.toggle('is-paused', !visible || document.hidden);
    if (!visible || started || motion.matches) return;
    started = true;
    board.classList.add('is-visible');
    settleTimer = setTimeout(() => {
      board.classList.remove('is-drawing');
      if (!motion.matches) board.classList.add('is-settled');
    }, 3500);
  }, {threshold: .18});
  observer.observe(board);
  motion.addEventListener('change', () => {
    if (!motion.matches) return;
    clearTimeout(settleTimer);
    board.classList.remove('is-drawing', 'is-settled');
  });
  document.addEventListener('visibilitychange', () => {
    // The observer re-evaluates scroll visibility when the page is visible again.
    if (document.hidden) board.classList.add('is-paused');
    else { observer.unobserve(board); observer.observe(board); }
  });
})();
