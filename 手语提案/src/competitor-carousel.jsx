import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import FlexCarousel from './components/FlexCarousel';
import BorderGlow from './components/BorderGlow';
import CompetitorDetails, { productDetails } from './competitor-details';
import './competitor-cards.css';

const mount = document.getElementById('competitor-carousel');
const rows = [...document.querySelectorAll('.competitor-table tbody tr')];
const items = rows.map(row => {
  const logo = row.querySelector('.competitor-logo');
  const cells = row.querySelectorAll('td');
  return {
    src: logo.src,
    alt: logo.alt,
    title: row.dataset.product,
    positioning: [...cells[0].querySelectorAll('p')].map(p => p.textContent),
    detail: productDetails.get(row.dataset.product),
  };
});

function CompetitorExplorer() {
  const [active, setActive] = useState(0);
  useEffect(() => {
    const sources = document.querySelectorAll('#competitors .table-scroll, #competitor-details');
    sources.forEach(source => { source.hidden = true; });
    window.dispatchEvent(new Event('proposal:layout'));
    return () => { sources.forEach(source => { source.hidden = false; }); };
  }, []);

  return <>
    <div className="competitor-carousel"><FlexCarousel
      items={items}
      preset="liquid"
      intro="rise"
      fit="natural"
      cardHeight={0.5}
      gap={56}
      radius={12}
      bend={0.12}
      lensHeight={0.72}
      dispersion={0.18}
      squeeze={0.2}
      focusOnClick
      captions
      captureWheel={false}
      onChange={setActive}
    /></div>
    <BorderGlow
      className="competitor-glow"
      backgroundColor="#ffffff"
      glowColor="222 62 74"
      colors={['var(--ambient-lavender)', 'var(--ambient-blue)', 'var(--ambient-cyan)']}
      borderRadius={24}
      glowRadius={24}
      glowIntensity={0.75}
      edgeSensitivity={30}
      coneSpread={25}
      fillOpacity={0.12}
      animated={false}
    >
      <div className="competitor-card-stack">
        {items.map((item, index) => <article
          key={item.title}
          className={`competitor-info${index === active ? ' is-active' : ''}`}
          data-product={item.title}
          aria-label={`${item.title}：定位与详细分析`}
          aria-hidden={index !== active}
          inert={index !== active}
        >
          <div className="competitor-positioning">
            <h3>定位概括</h3>
            {item.positioning.map((text, i) => <p key={i}>{text}</p>)}
          </div>
          <CompetitorDetails detail={item.detail} active={index === active} />
        </article>)}
      </div>
    </BorderGlow>
  </>;
}

if (mount && items.length) createRoot(mount).render(<CompetitorExplorer />);
