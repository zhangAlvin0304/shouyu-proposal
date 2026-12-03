import { useLayoutEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { HugeiconsIcon } from '@hugeicons/react';
import { BalanceScaleIcon, Invoice02Icon, PieChart02Icon } from '@hugeicons/core-free-icons';
import BellToggle from './components/BellToggle';
import './market-bell-tabs.css';

const mount = document.querySelector('.market-charts .chart-tabs');
const icons = [BalanceScaleIcon, Invoice02Icon, PieChart02Icon];
const tabs = mount ? [...mount.querySelectorAll('[role=tab]')].map((tab, index) => ({
  label: tab.textContent, id: tab.id, panelId: tab.getAttribute('aria-controls'),
  selected: tab.getAttribute('aria-selected') === 'true', icon: icons[index]
})) : [];

function MarketBellTabs() {
  const [active, setActive] = useState(Math.max(0, tabs.findIndex(tab => tab.selected)));
  useLayoutEffect(() => {
    const handled = !mount.closest('.market-charts').dispatchEvent(new CustomEvent('market:select', {
      cancelable: true, detail: {panelId: tabs[active].panelId},
    }));
    if (!handled) {
      tabs.forEach((tab, index) => { document.getElementById(tab.panelId).hidden = index !== active; });
      window.dispatchEvent(new Event('proposal:layout'));
    }
  }, [active]);

  function navigate(event, index) {
    let next;
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = tabs.length - 1;
    if (next === undefined) return;
    event.preventDefault();
    setActive(next);
    document.getElementById(tabs[next].id)?.focus();
  }

  return tabs.map((tab, index) => <BellToggle key={tab.id}
    offLabel={tab.label} onLabel={tab.label} label={tab.label}
    icon={<HugeiconsIcon icon={tab.icon} size={18} strokeWidth={1.8}/>}
    color="#6c7381" background="#f3f5f8" onColor="var(--on-accent)" onBackground="var(--accent)"
    size="md" radius={22} ringAmplitude={14} ringPasses={4} ringPivot={50}
    ringDuration={650} badge={false} waves={false} pressed={active === index}
    onChange={selected => { if (selected) setActive(index); }}
    buttonProps={{ id: tab.id, role: 'tab', 'aria-selected': active === index,
      'aria-controls': tab.panelId, tabIndex: active === index ? 0 : -1,
      onKeyDown: event => navigate(event, index) }}
  />);
}

if (mount && tabs.length) {
  mount.classList.add('market-bell-tabs');
  createRoot(mount).render(<MarketBellTabs/>);
}
