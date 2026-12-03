const clamp = value => Math.max(0, Math.min(1, value));
const smooth = (start, end, value) => {
  const t = clamp((value - start) / (end - start));
  return t * t * (3 - 2 * t);
};
export const SECTION_MOTIONS = [
  ['definition', 'cinema'], ['market', 'research'], ['competitors', 'cards'],
  ['product-showcase', 'paper'], ['roadmap', 'rise'],
  ['future-outlook', 'editorial'], ['closing', 'fold'],
];
export function chapterPhase(seconds, reduced = false) {
  const progress = seconds / (reduced ? .55 : 1.35);
  return {
    exit: smooth(0, .32, progress),
    cover: progress < .46 ? smooth(0, .34, progress) : 1 - smooth(.46, 1, progress),
    handoff: progress >= .4,
    enter: smooth(.46, 1, progress),
    done: progress >= 1,
  };
}
export function findChapterBoundary(bounds, fromY, toY, height) {
  const delta = toY - fromY;
  if (!bounds.length || Math.abs(delta) < 1 || Math.abs(delta) > height * 1.4 || fromY < bounds[0].top - 8) return null;
  let current = 0;
  bounds.forEach((rect, index) => { if (rect.top <= fromY + height * .5) current = index; });
  if (delta > 0 && bounds[current + 1]) {
    const next = bounds[current + 1];
    if (next.top - toY <= height * .96 && next.top > fromY) return {from: current, to: current + 1, direction: 1};
  }
  if (delta < 0 && current > 0 && toY <= bounds[current].top + 8) return {from: current, to: current - 1, direction: -1};
  return null;
}
export function chapterEntryTransform(profile, progress, direction, reduced = false) {
  if (reduced) return 'none';
  const rest = 1 - progress;
  const y = profile === 'editorial' ? 0 : (profile === 'rise' ? 78 : profile === 'paper' ? 62 : 36) * rest * direction;
  const x = profile === 'editorial' ? 58 * rest * direction : 0;
  const scale = 1 - (profile === 'cards' ? .055 : .018) * rest;
  const rotate = profile === 'paper' ? -.8 * rest * direction : 0;
  return `translate3d(${x}px,${y}px,0) scale(${scale}) rotate(${rotate}deg)`;
}
