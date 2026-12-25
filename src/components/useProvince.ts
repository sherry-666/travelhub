'use client';
import { useSyncExternalStore } from 'react';
import NAMES from '@/lib/provinceNames.json';

// The province chosen on the Explore page lives in the address (#provinces/yunnan), so the map, the guide
// below it and the lists always agree, and city guides can link to their own province.
const CHANGED = 'gc-province';

function subscribe(fn: () => void) {
  for (const e of ['hashchange', 'popstate', CHANGED]) window.addEventListener(e, fn);
  return () => { for (const e of ['hashchange', 'popstate', CHANGED]) window.removeEventListener(e, fn); };
}

/** `open`: the province map is showing. `province`: the chosen one, if any. */
export function useProvince() {
  const hash = useSyncExternalStore(subscribe, () => location.hash, () => '');
  const [mode, id] = hash.split('/');
  const open = mode === '#provinces';
  return { open, province: open && id && Object.hasOwn(NAMES, id) ? id : undefined };
}

/** Choose a province, or all of China with no id. The page doesn't scroll. */
export function chooseProvince(id?: string) {
  window.history.replaceState(null, '', id ? `#provinces/${id}` : '#provinces');
  window.dispatchEvent(new Event(CHANGED));
}
