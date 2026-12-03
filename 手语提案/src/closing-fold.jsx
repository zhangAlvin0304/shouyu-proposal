import { useEffect, useId, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import gsap from 'gsap';
import './closing-fold.css';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const REST = { x: 0.68, open: 0.9 };
// Remove the three empty rows above the fold without shrinking the fold itself.
const TOP_TRIM = 0.3;
const VISIBLE_HEIGHT = 1 - TOP_TRIM;
const PAPER_ROWS = [
  { y: 0.4, pull: 0, rightPull: 0 },
  { y: 0.64, pull: 0.18, rightPull: 0.055 },
  { y: 0.76, pull: 0.075, rightPull: 0.015 },
  { y: 0.86, pull: 0, rightPull: 0 },
  { y: 0.96, pull: 0, rightPull: 0 },
];

function ClosingFold() {
  const rootRef = useRef(null);
  const artRef = useRef(null);
  const openingRef = useRef(null);
  const edgeRef = useRef(null);
  const linesRef = useRef([]);
  const bubbleRef = useRef(null);
  const bubbleTailRef = useRef(null);
  const uid = useId().replace(/:/g, '');
  const clipId = `closing-clip-${uid}`;
  const violetId = `closing-violet-${uid}`;
  const cyanId = `closing-cyan-${uid}`;
  const blueId = `closing-blue-${uid}`;
  const baseId = `closing-base-${uid}`;
  const cutoutId = `closing-cutout-${uid}`;

  useEffect(() => {
    const root = rootRef.current;
    const svg = artRef.current;
    const bubble = bubbleRef.current;
    if (!root || !svg || !bubble) return;

    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const state = { ...REST };
    let width = 1200;
    let height = 567;
    let bubbleWidth = 232;
    let bubbleHeight = 223;
    let visible = false;
    let entered = false;
    let entrance;

    // The cutout and every paper edge share the same point; no gaps on resize.
    const paint = () => {
      const paperHeight = height / VISIBLE_HEIGHT;
      const top = paperHeight * (0.4 - TOP_TRIM);
      const x = width * state.x;
      const left = top + paperHeight * (0.1 + 0.045 * state.open);
      const right = top + paperHeight * (0.1 + 0.1 * state.open);
      const tip = top + paperHeight * (0.1 + 0.3 * state.open);
      const edge = `M 0 ${left} L ${x} ${tip} L ${width} ${right}`;
      openingRef.current.setAttribute('d', `M 0 ${top} H ${width} V ${right} L ${x} ${tip} L 0 ${left} Z`);
      edgeRef.current.setAttribute('d', edge);
      PAPER_ROWS.forEach((row, index) => {
        const y = paperHeight * (row.y - TOP_TRIM);
        linesRef.current[index].setAttribute('d', `M 0 ${y} L ${x} ${y + paperHeight * row.pull * state.open} L ${width} ${y + paperHeight * row.rightPull * state.open}`);
      });
      const bubbleX = clamp(x - bubbleWidth * 0.64, 22, width - bubbleWidth - 22);
      const bubbleY = Math.max(18, tip - bubbleHeight - Math.max(54, paperHeight * 0.09));
      bubble.style.transform = `translate3d(${bubbleX}px, ${bubbleY}px, 0)`;
      const tailX = clamp(x - bubbleX, 22, bubbleWidth - 40) * 232 / bubbleWidth;
      bubbleTailRef.current.setAttribute('d', `M ${tailX} 222 H ${tailX + 30} L ${tailX + 6} 251 Q ${tailX} 257 ${tailX} 249 Z`);
    };
    const xTo = gsap.quickTo(state, 'x', { duration: 0.85, ease: 'power3.out', onUpdate: paint });
    const openTo = gsap.quickTo(state, 'open', { duration: 1.05, ease: 'power3.out', onUpdate: paint });
    const settle = () => {
      if (media.matches) return;
      entrance?.kill();
      xTo(REST.x);
      openTo(REST.open);
    };
    const freeze = () => {
      entrance?.kill();
      xTo.tween.pause();
      openTo.tween.pause();
      Object.assign(state, REST);
      paint();
    };
    const measure = () => {
      const box = root.getBoundingClientRect();
      width = box.width;
      height = box.height;
      bubbleWidth = bubble.offsetWidth;
      bubbleHeight = bubble.offsetHeight;
      svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
      paint();
    };
    const move = event => {
      // Touch keeps the composition open and leaves vertical page scrolling native.
      if (!visible || media.matches || event.pointerType === 'touch') return;
      entrance?.kill();
      const bounds = root.getBoundingClientRect();
      xTo(clamp((event.clientX - bounds.left) / width, 0.12, 0.88));
      const paperY = TOP_TRIM + ((event.clientY - bounds.top) / height) * VISIBLE_HEIGHT;
      openTo(clamp(0.62 + paperY * 0.5, 0.68, 1.02));
    };
    const onVisibility = () => { if (document.hidden) freeze(); };
    const onMotion = () => freeze();
    const resize = new ResizeObserver(measure);
    resize.observe(root);
    resize.observe(bubble);
    measure();
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) { freeze(); return; }
      if (!entered && !media.matches) {
        entered = true;
        state.open = 0.42;
        paint();
        entrance = gsap.to(state, { open: REST.open, duration: 1.5, ease: 'power3.out', onUpdate: paint });
      }
    }, { threshold: 0.15 });
    observer.observe(root);
    root.addEventListener('pointermove', move);
    root.addEventListener('pointerleave', settle);
    document.addEventListener('visibilitychange', onVisibility);
    media.addEventListener('change', onMotion);

    return () => {
      entrance?.kill();
      xTo.tween.kill();
      openTo.tween.kill();
      resize.disconnect();
      observer.disconnect();
      root.removeEventListener('pointermove', move);
      root.removeEventListener('pointerleave', settle);
      document.removeEventListener('visibilitychange', onVisibility);
      media.removeEventListener('change', onMotion);
    };
  }, []);

  return (
    <div ref={rootRef} className="closing-fold">
      <svg ref={artRef} className="closing-fold__art" viewBox="0 0 1200 567" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <clipPath id={clipId}>
            <path ref={openingRef} d="M0 81H1200V235L816 381L0 195Z" />
          </clipPath>
          <linearGradient id={baseId} x1="0" y1="0" x2="1" y2="0">
            <stop stopColor="#edf1ff" /><stop offset=".47" stopColor="#f7faff" /><stop offset="1" stopColor="#effbff" />
          </linearGradient>
          {/* Use the hero Orb palette, softened over white like its 40% glow. */}
          <radialGradient id={violetId} cx=".28" cy=".6" r=".68">
            <stop stopColor="#9c43fe" stopOpacity=".4" /><stop offset=".46" stopColor="#9c43fe" stopOpacity=".22" /><stop offset="1" stopColor="#9c43fe" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={cyanId} cx=".78" cy=".28" r=".6">
            <stop stopColor="#4cc2e9" stopOpacity=".4" /><stop offset=".45" stopColor="#4cc2e9" stopOpacity=".24" /><stop offset="1" stopColor="#4cc2e9" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={blueId} cx=".52" cy=".94" r=".6">
            <stop stopColor="#101499" stopOpacity=".17" /><stop offset=".5" stopColor="#101499" stopOpacity=".08" /><stop offset="1" stopColor="#101499" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g clipPath={`url(#${clipId})`}>
          {[baseId, violetId, cyanId, blueId].map(id => <rect key={id} x="0" y={`${((0.38 - TOP_TRIM) / VISIBLE_HEIGHT) * 100}%`} width="100%" height={`${(0.47 / VISIBLE_HEIGHT) * 100}%`} fill={`url(#${id})`} />)}
        </g>
        <g className="closing-fold__rules" fill="none">
          {PAPER_ROWS.map((row, index) => (
            <path key={row.y} ref={element => { linesRef.current[index] = element; }} d={`M0 ${(row.y - TOP_TRIM) * 810}H1200`} vectorEffect="non-scaling-stroke" />
          ))}
          <path ref={edgeRef} d="M0 195L816 381L1200 235" vectorEffect="non-scaling-stroke" />
        </g>
      </svg>
      <div ref={bubbleRef} className="closing-fold__bubble">
        <h2 id="closing-title" className="sr-only">谢谢观看！</h2>
        <svg className="closing-fold__bubble-art" viewBox="0 0 232 255" aria-hidden="true">
          <defs>
            <mask id={cutoutId} maskUnits="userSpaceOnUse" x="0" y="0" width="232" height="255" style={{ maskType: 'luminance' }}>
              <rect width="232" height="255" fill="white" />
              <text className="closing-fold__cutout" fill="black">
                <tspan x="30" y="96">谢谢</tspan>
                <tspan x="30" y="157">观看！</tspan>
              </text>
            </mask>
          </defs>
          {/* Black glyphs remove the bubble fill so the actual moving layer shows through. */}
          <g fill="#f6f9ff" mask={`url(#${cutoutId})`}>
            <rect width="232" height="223" rx="18" />
            <path ref={bubbleTailRef} d="M148 222H178L154 251Q148 257 148 249Z" />
          </g>
        </svg>
      </div>
    </div>
  );
}

const mount = document.getElementById('closing-fold');
if (mount) createRoot(mount).render(<ClosingFold />);
