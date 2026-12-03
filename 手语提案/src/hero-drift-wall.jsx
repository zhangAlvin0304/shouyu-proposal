import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import DriftWall from './components/DriftWall';
import './hero-drift-wall.css';

const mount = document.getElementById('hero-hand-wall');
const data = document.getElementById('hand-wall-items');

function HeroHandWall({ items }) {
  const [width, setWidth] = useState(() => mount.clientWidth);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(mount);
    return () => observer.disconnect();
  }, []);
  const columns = width < 600 ? 3 : width < 1100 ? 5 : 7;
  const tileWidth = Math.max(150, width / columns);

  return <DriftWall
    items={items}
    columns={columns}
    tileWidth={tileWidth}
    tileHeight={tileWidth * 0.92}
    gap={18}
    radius={12}
    tilt={10}
    turn={-10}
    roll={-7}
    depth={40}
    speed={12}
    variance={0.3}
    parallax={0}
    lift={0}
    fade={0.12}
    dim={0.53}
    grayscale
    overlayColor="#ffffff"
    decorative
  />;
}

if (mount && data) {
  const photos = JSON.parse(data.textContent);
  // Offset the eight photographs across 3/5/7 columns so each column stays varied.
  const wallItems = Array.from({ length: 3 }, () => photos).flat();
  createRoot(mount).render(<HeroHandWall items={wallItems} />);
}
