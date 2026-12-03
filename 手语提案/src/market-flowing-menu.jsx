import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { gsap } from 'gsap';
import { HugeiconsIcon } from '@hugeicons/react';
import { UserGroupIcon, LegalDocument01Icon, SearchFocusIcon, Target02Icon } from '@hugeicons/core-free-icons';
import FlowingMenu from './components/FlowingMenu';
import './market-flowing-menu.css';

const mount = document.getElementById('market-flowing-menu');
const source = document.querySelector('.market-points');
const items = source ? [...source.children].map(row => ({
  text: row.querySelector('strong').childNodes[0].textContent,
  description: row.querySelector('p').textContent,
})) : [];
const pointIcons = [UserGroupIcon, LegalDocument01Icon, SearchFocusIcon, Target02Icon];
// Keep the source wording intact; only emphasize the requested figures and phrase.
function EmphasizedDescription({text}) {
  return text.split(/(「可培训、可考核、可采购」|\d+(?:,\d{3})*(?:\.\d+)?(?:\s*(?:万人|亿元|万元|亿人|万|亿|人|年|%|％))?)/g)
    .map((part, index) => index % 2
      ? <strong className="market-point-dialog__emphasis" key={index}>{part}</strong>
      : part);
}
const menuItems = items.map((item, index) => ({
  text: item.text,
  icon: <HugeiconsIcon icon={pointIcons[index]} size={26} strokeWidth={1.8} />,
  dialogId: 'market-point-dialog',
}));

function MarketFlowingMenu() {
  const [active, setActive] = useState(null);
  const dialogRef = useRef(null);
  const cardRef = useRef(null);
  const shadeRef = useRef(null);
  const openerRef = useRef(null);
  const transitionRef = useRef(null);
  const closeMotionRef = useRef(() => {});
  const closingRef = useRef(false);

  useEffect(() => {
    source.hidden = true;
    const frame = requestAnimationFrame(() => window.dispatchEvent(new Event('proposal:layout')));
    return () => { cancelAnimationFrame(frame); source.hidden = false; };
  }, []);

  useLayoutEffect(() => {
    if (active === null) return;
    const dialog = dialogRef.current;
    const card = cardRef.current;
    const shade = shadeRef.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    closingRef.current = false;
    const previousOverflow = document.body.style.overflow;
    const previousPadding = document.body.style.paddingRight;
    const gutter = window.innerWidth - document.documentElement.clientWidth;
    if (gutter > 0) document.body.style.paddingRight = `${parseFloat(getComputedStyle(document.body).paddingRight) + gutter}px`;
    document.body.style.overflow = 'hidden';
    dialog.showModal();
    card.focus({ preventScroll: true });

    const copy = [...card.children];
    // A short, uniform expansion keeps the origin cue without stretching text
    // or slicing the card. Re-measure the origin for dismissal after a resize.
    const originOffset = () => {
      const origin = (openerRef.current.querySelector('.flowing-menu__label-text') || openerRef.current).getBoundingClientRect();
      const limit = (value, max) => Math.max(-max, Math.min(max, value));
      return {
        x: limit((origin.left + origin.width / 2 - dialog.clientWidth / 2) * .42, 150),
        y: limit((origin.top + origin.height / 2 - dialog.clientHeight / 2) * .42, 90) + 18,
      };
    };
    const settle = () => {
      gsap.set(card, { x: 0, y: 0, scale: 1, opacity: 1, filter: 'blur(0px)' });
      gsap.set(copy, { y: 0, opacity: 1 });
      gsap.set(shade, { opacity: 1 });
    };
    if (reduced.matches) settle();
    else {
      gsap.set(card, { ...originOffset(), scale: .78, opacity: 0, filter: 'blur(8px)', transformOrigin: '50% 50%' });
      gsap.set(copy, { y: 9, opacity: 0 });
      gsap.set(shade, { opacity: 0 });
      transitionRef.current = gsap.timeline()
        .to(shade, { opacity: 1, duration: .55, ease: 'sine.out' }, 0)
        .to(card, { x: 0, y: 0, scale: 1, duration: .9, ease: 'power3.out' }, 0)
        .to(card, { opacity: 1, duration: .34, ease: 'sine.out' }, 0)
        .to(card, { filter: 'blur(0px)', duration: .55, ease: 'power2.out' }, .02)
        .to(copy, { y: 0, opacity: 1, duration: .48, stagger: .045, ease: 'power2.out' }, .12);
    }

    closeMotionRef.current = () => {
      if (closingRef.current || !dialog.open) return;
      closingRef.current = true;
      transitionRef.current?.kill();
      if (reduced.matches) { dialog.close(); return; }
      // Exit from the current pose, including when an opening is interrupted.
      // An independent exit curve avoids the fast snap of reversing an ease-out.
      transitionRef.current = gsap.timeline({ onComplete: () => dialog.close() })
        .to(card, { ...originOffset(), scale: .84, duration: .56, ease: 'power2.inOut' }, 0)
        .to(copy, { opacity: 0, y: 4, duration: .24, ease: 'sine.inOut' }, 0)
        .to(card, { opacity: 0, filter: 'blur(6px)', duration: .42, ease: 'sine.inOut' }, .08)
        .to(shade, { opacity: 0, duration: .48, ease: 'sine.inOut' }, .04);
    };

    const onMotionChange = () => {
      if (!reduced.matches) return;
      transitionRef.current?.kill();
      if (closingRef.current) dialog.close();
      else settle();
    };
    reduced.addEventListener('change', onMotionChange);
    return () => {
      transitionRef.current?.kill();
      transitionRef.current = null;
      closeMotionRef.current = () => {};
      reduced.removeEventListener('change', onMotionChange);
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPadding;
      if (openerRef.current?.isConnected) openerRef.current.focus({ preventScroll: true });
    };
  }, [active]);

  const openDetail = (_item, index, event) => {
    if (dialogRef.current?.open) return;
    openerRef.current = event.currentTarget;
    setActive(index);
  };
  const close = () => closeMotionRef.current();
  const onBackdropClick = event => {
    if (!cardRef.current?.contains(event.target)) close();
  };

  return <><FlowingMenu
    items={menuItems}
    className="market-flowing"
    ariaLabel="市场调研要点"
    speed={36}
    direction="alternate"
    stretch={0.45}
    duration={0.5}
    magnet={0}
    followCursor={0.25}
    textColor="#171922"
    bgColor="transparent"
    marqueeBgColor="#171922"
    marqueeTextColor="#ffffff"
    borderColor="#e7e7e7"
    align="left"
    intro={false}
    onItemClick={openDetail}
  />
    <dialog ref={dialogRef} id="market-point-dialog" className="market-point-dialog"
      aria-labelledby="market-point-dialog-title" aria-describedby="market-point-dialog-copy"
      onClick={onBackdropClick} onClose={() => setActive(null)}
      onCancel={event => { event.preventDefault(); close(); }}
      onKeyDown={event => {
        // This text-only dialog has no controls; keep keyboard focus on the card.
        if (event.key === 'Tab') { event.preventDefault(); cardRef.current?.focus({ preventScroll: true }); }
      }}>
      <div ref={shadeRef} className="market-point-dialog__shade" aria-hidden="true" />
      <div ref={cardRef} className="market-point-dialog__card" tabIndex={-1}>
        <h3 id="market-point-dialog-title">{active === null ? '' : items[active].text}</h3>
        <p id="market-point-dialog-copy">{active === null ? '' : <EmphasizedDescription text={items[active].description} />}</p>
      </div>
    </dialog>
  </>;
}

if (mount && items.length) createRoot(mount).render(<MarketFlowingMenu />);
