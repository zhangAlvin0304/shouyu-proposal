import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import CircularText from './components/CircularText';
import './hero-circular-brand.css';

function HeroCircularBrand() {
  const [compact, setCompact] = useState(() => matchMedia('(max-width: 760px)').matches);
  useEffect(() => {
    const media = matchMedia('(max-width: 760px)');
    const update = () => setCompact(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return <CircularText text="手语 · Hand Talking · " spinDuration={20} onHover="speedUp"
    direction="clockwise" size={compact ? 70.4 : 92.8} fontSize={compact ? 13.2 : 16.8}
    fill={false} letterSpacing={0.2} fontWeight={800} color="var(--accent)" draggable hoverTilt={20} />;
}

const mount = document.getElementById('hero-circular-brand');
if (mount) createRoot(mount).render(<HeroCircularBrand />);
