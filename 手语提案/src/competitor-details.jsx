import AnimatedContent from './components/AnimatedContent';
import { useEffect, useRef, useState } from 'react';
import BounceCards from './components/BounceCards';

// Match the Word-derived detail and screenshots to each official product name.
export const productDetails = new Map([...document.querySelectorAll('.competitor-detail-source')].map(panel => [
  panel.dataset.product,
  {
    group: panel.querySelector('.detail-copy h3').textContent,
    imageClass: panel.querySelector('.product-images')?.className || '',
    images: [...panel.querySelectorAll('.product-images img')].map(img => ({
      src: img.src, alt: img.alt, file: img.dataset.sourceImage,
    })),
    title: panel.querySelector('.product-copy h4').textContent,
    paragraphs: [...panel.querySelectorAll('.product-copy p')].map(p => ({
      text: p.textContent, source: p.dataset.sourceParagraph,
    })),
  },
]));

function CompetitorScreenshots({ detail, active }) {
  const rootRef = useRef(null);
  const [width, setWidth] = useState(0);
  const [inView, setInView] = useState(false);
  const landscape = detail.imageClass.includes('landscapes');
  useEffect(() => {
    const root = rootRef.current;
    const resize = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    resize.observe(root);
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setInView(true); observer.disconnect(); }
    }, { threshold: 0.1 });
    observer.observe(root);
    return () => { resize.disconnect(); observer.disconnect(); };
  }, []);
  // Leave room for the rotated corners and the fully expanded hover fan.
  const spreadRatio = landscape ? 0.32 : 0.48;
  const cardSize = Math.min(landscape ? 260 : 176,
    Math.max(0, width - 24) / ((landscape ? 1.48 : 1.66) + (detail.images.length - 1) * spreadRatio));
  const cardHeight = cardSize * (landscape ? 0.6 : 1792 / 828);
  const height = Math.ceil(cardHeight * 1.16 + 44);
  const openImage = index => {
    const image = detail.images[index];
    const dialog = document.querySelector('.image-dialog');
    const enlarged = dialog.querySelector('img');
    enlarged.src = image.src;
    enlarged.alt = image.alt;
    dialog.querySelector('.image-caption').textContent = image.alt;
    if (!dialog.open) dialog.showModal();
  };
  return <div ref={rootRef} className="competitor-screenshots" style={{ minHeight: height }}>
    {active && inView && width > 0 && <BounceCards
      images={detail.images.map(image => ({ ...image, label: `放大：${image.alt}` }))}
      containerWidth={width} containerHeight={height} cardSize={cardSize} cardHeight={cardHeight}
      spread={cardSize * spreadRatio} rotation={7} arc={6}
      pushDistance={cardSize * 0.15} hoverScale={1.06}
      bounciness={0.42} animationDelay={0.12} animationStagger={0.09}
      borderWidth={3} radius={12} onCardClick={openImage}
    />}
  </div>;
}

export default function CompetitorDetails({ detail, active }) {
  if (!detail) return null;
  return <AnimatedContent
    className={`competitor-detail${detail.images.length ? '' : ' competitor-detail--text-only'}`}
    distance={active ? 48 : 0} animateOpacity={active} trigger="mount"
    duration={0.8} stagger={0.08} ease="power3.out"
  >
    {detail.images.length > 0 && <CompetitorScreenshots detail={detail} active={active} />}
    <div className="detail-copy">
      <h3>{detail.group}</h3>
      <div className="product-copy">
        <h4>{detail.title}</h4>
        {detail.paragraphs.map(p => <p key={p.source} data-source-paragraph={p.source}>{p.text}</p>)}
      </div>
    </div>
  </AnimatedContent>;
}
