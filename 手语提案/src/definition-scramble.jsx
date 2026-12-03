import { createRoot } from 'react-dom/client';
import ScrambledText from './components/ScrambledText';
import './definition-scramble.css';

const mount = document.getElementById('definition-text');
const original = mount?.querySelector('[data-source-paragraph="2"]')?.textContent;

// Enhance the original Word paragraph; the generated HTML remains readable without JavaScript.
if (mount && original) createRoot(mount).render(
  <ScrambledText className="definition-scramble" fontFamily="inherit" effect="scramble"
    radius={100} strength={1} trail={0.6} duration={1.2} speed={0.5}
    scrambleChars=".:" clickBurst intro>
    {original}
  </ScrambledText>
);
