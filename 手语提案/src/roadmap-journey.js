import { CurvePath, CubicBezierCurve3, LineCurve3, Vector3 } from 'three';

// World coordinates use the existing ribbon SVG: 440 × 1180, positive Y upward.
const point = (x, y, z = 14) => new Vector3(x, -y, z);
const line = (a, b) => new LineCurve3(point(...a), point(...b));
const curve = (a, b, c, d) => new CubicBezierCurve3(point(...a), point(...b), point(...c), point(...d));
const front = y => curve([40, y + 115], [40, y + 74], [253, y], [400, y]);
const wrap = (from, to) => curve([400, from], [364, from - 38, -28], [40, to + 175, -28], [40, to + 115]);

export function createClimbPaths() {
  const first = new CurvePath();
  first.add(line([170, 1093], [282, 1059]));
  first.add(curve([282, 1059], [322, 1050], [363, 1045], [400, 1045]));
  first.add(wrap(1045, 650));
  first.add(front(650));
  return [first, ...[360, 70].map(y => {
    const path = new CurvePath();
    path.add(wrap(y + 290, y));
    path.add(front(y));
    return path;
  })];
}

export const TRAVEL_SECONDS = 3.8;
export const HOLD_SECONDS = 8;
export const ARRIVAL_TIMES = [TRAVEL_SECONDS, TRAVEL_SECONDS * 2 + HOLD_SECONDS, TRAVEL_SECONDS * 3 + HOLD_SECONDS * 2];
export const JOURNEY_SECONDS = ARRIVAL_TIMES[2];

// One clock determines both the walker's position and the copy's reveal.
export function sampleJourney(seconds) {
  const time = Math.max(0, Math.min(JOURNEY_SECONDS, seconds));
  const arrived = ARRIVAL_TIMES.filter(arrival => time >= arrival).length;
  if (arrived === 3) return { leg: 2, progress: 1, arrived, moving: false, done: true };
  const start = arrived * (TRAVEL_SECONDS + HOLD_SECONDS);
  if (time < start) return { leg: arrived - 1, progress: 1, arrived, moving: false, done: false };
  const progress = Math.min(1, (time - start) / TRAVEL_SECONDS);
  // Smooth take-off and landing instead of a hard start or a sudden stop.
  const eased = progress * progress * (3 - 2 * progress);
  return { leg: arrived, progress: eased, arrived, moving: true, done: false };
}
