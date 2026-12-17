'use client';
import { useState, useSyncExternalStore } from 'react';
import type { Dict } from '@/lib/i18n';

// Grid columns follow Tailwind's sm (640px) and lg (1024px) breakpoints: 1, 2 or 3 columns.
const QUERIES = ['(min-width: 1024px)', '(min-width: 640px)'];
function subscribe(cb: () => void) {
  const mqs = QUERIES.map((q) => window.matchMedia(q));
  mqs.forEach((m) => m.addEventListener('change', cb));
  return () => mqs.forEach((m) => m.removeEventListener('change', cb));
}
const columns = () => (window.matchMedia(QUERIES[0]).matches ? 3 : window.matchMedia(QUERIES[1]).matches ? 2 : 1);

/**
 * Shows `rows` rows of a 1/2/3-column grid at a time. The page goes back to the first
 * whenever `resetKey` changes (e.g. a filter).
 */
export function usePaged<T>(items: T[], rows: number | undefined, resetKey: string) {
  const cols = useSyncExternalStore(subscribe, columns, () => 3);
  const [state, setState] = useState({ key: resetKey, page: 0 });
  const size = rows ? rows * cols : items.length || 1;
  const pages = Math.max(1, Math.ceil(items.length / size));
  const page = state.key === resetKey ? Math.min(state.page, pages - 1) : 0;
  return {
    shown: rows ? items.slice(page * size, page * size + size) : items,
    page, pages,
    setPage: (p: number) => setState({ key: resetKey, page: p }),
  };
}

/** ‹ 1 2 3 › under a paged grid; nothing when there is one page. */
export function Pager({ page, pages, setPage, d }: { page: number; pages: number; setPage: (p: number) => void; d: Dict }) {
  if (pages <= 1) return null;
  const btn = (on: boolean) => `min-w-9 h-9 px-2.5 rounded-full text-sm font-semibold border disabled:opacity-40 ${on ? 'bg-cobalt text-white border-cobalt' : 'bg-white text-ink border-line hover:border-mist'}`;
  // Show every page when there are few, otherwise the first, last and the ones around the current page.
  const nums = [...Array(pages).keys()].filter((i) => pages <= 7 || i === 0 || i === pages - 1 || Math.abs(i - page) <= 1);
  return (
    <nav aria-label={d.common.pages} className="flex flex-wrap items-center justify-center gap-1.5">
      <button type="button" className={btn(false)} disabled={page === 0} onClick={() => setPage(page - 1)} aria-label={d.common.prevPage}>‹</button>
      {nums.map((i, k) => (
        <span key={i} className="contents">
          {k > 0 && i - nums[k - 1] > 1 && <span aria-hidden="true" className="px-1 text-muted">…</span>}
          <button type="button" className={btn(i === page)} aria-current={i === page ? 'page' : undefined} onClick={() => setPage(i)}>{i + 1}</button>
        </span>
      ))}
      <button type="button" className={btn(false)} disabled={page === pages - 1} onClick={() => setPage(page + 1)} aria-label={d.common.nextPage}>›</button>
    </nav>
  );
}
