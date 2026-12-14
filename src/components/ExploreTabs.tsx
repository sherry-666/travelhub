'use client';
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

type Tab = { id: string; label: string; panel: ReactNode };

/**
 * The Explore page's three parts as tabs. The tab shows in the address (#provinces, #top, #favorites),
 * so a link can open a given part. Hidden panels stay mounted, so the quiz keeps its answers.
 */
export function ExploreTabs({ tabs, label }: { tabs: Tab[]; label: string }) {
  const [on, setOn] = useState(tabs[0].id);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const pick = () => {
      const h = window.location.hash.slice(1);
      if (tabs.some((t) => t.id === h)) setOn(h);
    };
    pick();
    window.addEventListener('hashchange', pick);
    return () => window.removeEventListener('hashchange', pick);
  }, [tabs]);

  const choose = (id: string) => {
    setOn(id);
    history.replaceState(null, '', `#${id}`);
  };
  const onKey = (e: KeyboardEvent, i: number) => {
    const j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -2;
    if (j === -2) return;
    e.preventDefault();
    const k = (j + tabs.length) % tabs.length;
    choose(tabs[k].id);
    refs.current[k]?.focus();
  };

  return (
    <div className="flex flex-col gap-6">
      <div role="tablist" aria-label={label} className="flex flex-wrap gap-2">
        {tabs.map((t, i) => (
          <button key={t.id} ref={(el) => { refs.current[i] = el; }} type="button" role="tab" id={`tab-${t.id}`}
            aria-selected={on === t.id} aria-controls={`panel-${t.id}`} tabIndex={on === t.id ? 0 : -1}
            onClick={() => choose(t.id)} onKeyDown={(e) => onKey(e, i)}
            className={`h-11 px-5 rounded-full text-[15px] font-semibold border transition-colors ${on === t.id ? 'bg-cobalt text-white border-cobalt' : 'bg-white text-ink border-line hover:border-mist'}`}>
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.id} role="tabpanel" id={`panel-${t.id}`} aria-labelledby={`tab-${t.id}`} hidden={on !== t.id}
          className={on === t.id ? 'flex flex-col gap-10' : 'hidden'}>
          {t.panel}
        </div>
      ))}
    </div>
  );
}
