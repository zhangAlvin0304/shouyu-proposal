import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import roadmap from '../assets/roadmap-content.json';
import { createRoadmapClimber } from './roadmap-climber';
import './roadmap-timeline.css';

// Two curved faces form each turn of the ribbon. All lettering stays in HTML.
function Person({ pose = 'walk', x = 0, y = 0, scale = 1 }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`} className="spiral-person">
    <ellipse cx="2" cy="1" rx="13" ry="2" opacity=".12" />
    <circle cx="0" cy="-37" r="4.2" />
    <path d="M-4-30Q0-33 4-29L6-15Q1-11-5-16L-6-24Z" />
    {pose === 'look' ? <>
      <path className="spiral-person__limbs" d="M-3-16-2-1M3-15 5-1M-3-28 8-24 13-35M3-28 12-34 19-34" />
      <path className="spiral-person__telescope" d="m12-36 18-4" />
    </> : pose === 'sign' ? <>
      <path className="spiral-person__limbs" d="M-3-16-5-1M3-15 5-1M-4-27-12-20-9-30M4-27 13-23 12-34" />
      <circle cx="-9" cy="-31" r="1.7" /><circle cx="12" cy="-35" r="1.7" />
    </> : <path className="spiral-person__limbs" d="M-3-16-7-8-11-1M3-15 5-7 10-1M-4-28-8-20-13-22M4-28 9-18 14-16" />}
  </g>;
}

function RibbonTurn({ number, cap = false }) {
  return <>
    {cap && <path className="spiral-ribbon__edge" d="M322 279 400 290V365L322 354Z" />}
    <path className="spiral-ribbon__back" d="M40 190C40 222 93 256 142 272V197C142 156 285 100 400 75C252 75 40 149 40 190Z" />
    <path className="spiral-ribbon__front" d="M40 115C40 74 253 0 400 0V75C253 75 40 149 40 190Z" />
    <text className="spiral-ribbon__number" x="368" y="48" textAnchor="end">{String(number).padStart(2, '0')}</text>
    <Person pose={number === 3 ? 'look' : number === 2 ? 'sign' : 'walk'}
      x={number === 2 ? 113 : 364} y={number === 2 ? 69 : 1} scale={1.05} />
  </>;
}

function SpiralArtwork({ hostRef }) {
  return <div className="spiral-art" ref={hostRef} aria-hidden="true">
    <svg className="spiral-ribbon" viewBox="0 -25 440 1180" preserveAspectRatio="none">
      {[3, 2, 1].map((number, index) => <g key={number} transform={`translate(0 ${70 + index * 290})`}>
        <g className="spiral-turn" data-ribbon-stage={number}><RibbonTurn number={number} cap={index < 2} /></g>
      </g>)}
      <g className="spiral-start">
        <path className="spiral-ribbon__back" d="M211 1080H246V1069H280V1058H314V1047H400V1095H211Z" />
        <path className="spiral-ribbon__front" d="M282 1059Q346 1045 400 1045V1111Q343 1111 282 1126Z" />
        <Person x={170} y={1093} scale={1.15} />
        <path d="m174 1095 53 12 21 8-39-4-42-14Z" fill="currentColor" opacity=".1" />
      </g>
    </svg>
  </div>;
}

function RoadmapTimeline() {
  const rootRef = useRef(null);
  const hostRef = useRef(null);
  const engineRef = useRef(null);
  const manualRef = useRef(false);
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(0);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    const fallback = document.getElementById('roadmap-static');
    fallback.hidden = true;
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReduced(preference.matches);
    preference.addEventListener('change', change);
    return () => {
      preference.removeEventListener('change', change);
      fallback.hidden = false;
    };
  }, []);

  useEffect(() => {
    setReady(false);
    if (reduced || !('IntersectionObserver' in window) || !('ResizeObserver' in window)) return;
    let alive = true;
    const engine = createRoadmapClimber(hostRef.current, {
      onArrival(number) {
        if (!alive || manualRef.current) return;
        setActive(number);
      },
      onComplete() {},
      onUnavailable() { if (alive) { setReady(false); engineRef.current = null; } },
    });
    if (!engine) return;
    engineRef.current = engine;
    manualRef.current = false;
    setActive(0); setManual(false); setReady(true);
    const observer = new IntersectionObserver(entries => {
      engine.setVisible(entries[0].isIntersecting && entries[0].intersectionRatio >= .35);
    }, {threshold: .35});
    observer.observe(hostRef.current);
    return () => {
      alive = false;
      observer.disconnect();
      engine.dispose();
      engineRef.current = null;
    };
  }, [reduced]);

  function review(number) {
    // Manual selection takes priority immediately, including unvisited stages.
    manualRef.current = true;
    setManual(true);
    setActive(number);
    engineRef.current?.selectStage(number);
  }

  return <div className={`roadmap-spiral${ready ? ' has-climber' : ''}${manual ? ' is-manual' : ''}`} ref={rootRef}>
    <div className="spiral-timeline">
      <SpiralArtwork hostRef={hostRef} />
      {ready && <div className="spiral-navigation">
        <div className="spiral-stage-buttons" role="group" aria-label="切换产品演进阶段">
          {roadmap.stages.map((stage, index) => <button key={stage.phase} type="button"
            aria-pressed={active === index + 1}
            onClick={() => review(index + 1)}>
            <span>{String(index + 1).padStart(2, '0')}</span>{stage.phase}
          </button>)}
        </div>
        <span className="sr-only" role="status" aria-live="polite">{active ? `${manual ? '当前阶段' : '已到达'} ${String(active).padStart(2, '0')} · ${roadmap.stages[active - 1].phase}` : '正在前往 01 · 破局期'}</span>
      </div>}
      <ol className="spiral-stages" aria-label="产品演进的三个阶段">
        {roadmap.stages.map((stage, index) => <li key={stage.phase}
          className={`spiral-copy spiral-copy--${index + 1}${ready && active === index + 1 ? ' is-current' : ''}`} data-stage={index + 1}
          aria-hidden={ready && active !== index + 1} inert={ready && active !== index + 1}>
          <article aria-labelledby={`spiral-stage-${index + 1}`}>
            <svg className="spiral-mini" viewBox="0 -55 440 340" aria-hidden="true"><RibbonTurn number={index + 1} /></svg>
            <header className="spiral-copy__heading">
              <p className="spiral-copy__phase"><span>{String(index + 1).padStart(2, '0')}</span>{stage.phase}</p>
              <h3 id={`spiral-stage-${index + 1}`}>{stage.title}</h3>
            </header>
            <dl className="spiral-copy__details">
              <div><dt>产品形态</dt><dd>{stage.product}</dd></div>
              <div><dt>AI 能力</dt><dd>{stage.ai}</dd></div>
            </dl>
          </article>
        </li>)}
      </ol>
    </div>
  </div>;
}

const mount = document.getElementById('roadmap-timeline');
if (mount) createRoot(mount).render(<RoadmapTimeline />);
