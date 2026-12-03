import { useLayoutEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { HugeiconsIcon } from '@hugeicons/react';
import { SignLanguageCIcon } from '@hugeicons/core-free-icons';
import './definition-card.css';

const mount = document.querySelector('#definition > .definition-copy');
const heading = mount?.querySelector('h2')?.textContent;
const source = mount?.querySelector('[data-source-paragraph]');
const original = source?.textContent || '';
const sourceIndex = source?.dataset.sourceParagraph;
const photos = JSON.parse(document.getElementById('hand-wall-items')?.textContent || '[]');
// Show the complete definition together, preserving the requested omission of final punctuation.
const statement = original.trim().replace(/[，。,.]+$/u, '');
const demoSource = document.getElementById('definition-demo-source');
const demo = demoSource?.querySelector('.product-demo');

function DefinitionCard() {
  const photo = photos[1];
  const videoSlot = useRef(null);

  useLayoutEffect(() => {
    if (!demo || !videoSlot.current) return;
    // Move the original players, preserving their tab listeners and playback state.
    videoSlot.current.append(demo);
    demoSource.hidden = true;
    return () => {
      demoSource.append(demo);
      demoSource.hidden = false;
    };
  }, []);

  return <>
    <div className="definition-card__scene" aria-hidden="true">
      <img src={photos[5].image} alt="" decoding="async" />
      <div className="definition-card__grain" />
    </div>
    <div className="definition-card" role="region" aria-labelledby="definition-title">
      <div className="definition-card__visual">
        <div className="definition-card__photos" aria-hidden="true">
          <img src={photo.image} alt="" decoding="async" className="definition-card__photo"
            style={{ objectPosition: photo.position }} />
        </div>
        <div className="definition-card__grain" aria-hidden="true" />
        <div className="definition-card__heading">
          <span className="definition-card__icon" aria-hidden="true">
            <HugeiconsIcon icon={SignLanguageCIcon} size={32} strokeWidth={1.6} />
          </span>
          <h2 className="definition-card__title" id="definition-title">{heading}</h2>
        </div>
        <div className="definition-card__glass-wrap">
          <div className="definition-card__glass">
            <p className="definition-card__statement" data-source-paragraph={sourceIndex}>{statement}</p>
          </div>
        </div>
      </div>
      <div ref={videoSlot} className="definition-card__content" />
    </div>
  </>;
}

if (mount && original && photos.length >= 7) createRoot(mount).render(<DefinitionCard />);
