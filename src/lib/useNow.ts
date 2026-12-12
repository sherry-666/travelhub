'use client';
import { useSyncExternalStore } from 'react';

// A clock that ticks once a minute in the browser and is null during server render,
// so relative times ("5 h ago") are always computed against the reader's real time.
const subscribe = (cb: () => void) => { const id = setInterval(cb, 30_000); return () => clearInterval(id); };
const snap = () => Math.floor(Date.now() / 60_000) * 60_000;
export const useNow = () => useSyncExternalStore(subscribe, snap, () => null);
