import { createRoot } from 'react-dom/client';
import Orb from './components/Orb';
import './hero-orb.css';
import {captureHeroOrbFrame} from './hero-transition';

const mount = document.getElementById('hero-orb');
if (mount) createRoot(mount).render(
  <Orb
    backgroundColor="#ffffff"
    colors={['#9c43fe', '#4cc2e9', '#101499']}
    size={0.9}
    speed={0.45}
    glow={1.15}
    bleed={1}
    wobble={0.7}
    highlight={0.8}
    trail={1}
    hoverIntensity={0.35}
    followCursor
    rotateOnHover
    clickPulse={false}
    dpr={1.5}
    onFrame={captureHeroOrbFrame}
  />
);
