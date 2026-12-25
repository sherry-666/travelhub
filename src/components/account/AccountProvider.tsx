'use client';
// Sign-in state, saved items (My China Trip) and footprint (My Footprint) for the whole site.
// Guests keep their list in this browser (localStorage); signed-in users keep it in their account,
// and anything saved as a guest is added to the account after sign-in. Private data is only ever
// fetched here, in the browser, so it never ends up in a cached public page.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { signIn as authSignIn, signOut as authSignOut } from 'next-auth/react';
import { fill, getAccountDict, ordinal, type AccountDict } from '@/lib/i18nAccount';
import { stampFor, stampSVG } from '@/lib/stamps';
import { EMPTY, beenCityIds, isSaved, setFootprint, setSaved, type Fav, type FpPatch, type TargetType, type TripState } from '@/lib/trip';
import type { Locale } from '@/lib/types';
import { FacebookIcon, GoogleIcon, XIcon, ZouMark } from './icons';

export type Item = Omit<Fav, 'at'>;
export type ProviderId = 'google' | 'facebook';
type User = { name: string | null; image: string | null };
type CityMeta = { id: string; name: string; zh: string; seal?: string };
type Toast = { text: string; undo?: () => void; id: number };

type Ctx = {
  lang: Locale; t: AccountDict;
  /** True once the browser has loaded the saved list (guest or account). */
  ready: boolean;
  /** Sign-in is set up on the server (keys present). */
  enabled: boolean;
  providers: ProviderId[];
  user: User | null;
  state: TripState;
  saved: (type: TargetType, id: string) => boolean;
  toggle: (item: Item, on?: boolean) => Promise<boolean>;
  setFootprint: (city: CityMeta, patch: FpPatch, opts?: { quiet?: boolean }) => Promise<void>;
  toast: (text: string, undo?: () => void) => void;
  openSignIn: () => void;
  signOut: () => void;
  deleteAccount: () => Promise<boolean>;
};

const C = createContext<Ctx | null>(null);
export function useAccount() {
  const c = useContext(C);
  if (!c) throw new Error('useAccount outside AccountProvider');
  return c;
}

const GUEST_KEY = 'gc-trip-v1';
const PROMPTED_KEY = 'gc-signin-prompted';
function readGuest(): TripState {
  try {
    const raw = localStorage.getItem(GUEST_KEY);
    const s = raw ? JSON.parse(raw) : null;
    if (s && Array.isArray(s.favs) && Array.isArray(s.fps)) return { favs: s.favs, fps: s.fps };
  } catch { /* storage off or broken */ }
  return EMPTY;
}
function writeGuest(s: TripState) {
  try { localStorage.setItem(GUEST_KEY, JSON.stringify(s)); } catch { /* storage full or off */ }
}
function clearGuest() {
  try { localStorage.removeItem(GUEST_KEY); } catch { /* ignore */ }
}

async function api<T>(path: string, method: 'GET' | 'POST' | 'DELETE', body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method, cache: 'no-store', credentials: 'same-origin',
    headers: body !== undefined ? { 'content-type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(String(res.status));
  return res.json() as Promise<T>;
}

/** What the server needs to identify an item; for a moment it wants the video id and second. */
const wire = (item: Item) => item.type === 'moment'
  ? { type: 'moment', id: item.videoId, sec: item.sec, poiId: item.poiId }
  : { type: item.type, id: item.id };

export function AccountProvider({ lang, children }: { lang: Locale; children: React.ReactNode }) {
  const t = getAccountDict(lang);
  const [ready, setReady] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [providers, setProviders] = useState<ProviderId[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [state, setStateRaw] = useState<TripState>(EMPTY);
  const stateRef = useRef(state);
  const setState = useCallback((s: TripState) => { stateRef.current = s; setStateRaw(s); }, []);
  const userRef = useRef<User | null>(null);
  const seq = useRef(0);
  const [modal, setModal] = useState(false);
  const [toastMsg, setToast] = useState<Toast | null>(null);
  const [fx, setFx] = useState<{ city: CityMeta; n: number } | null>(null);

  useEffect(() => {
    let off = false;
    const guest = readGuest();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- guest saves live in localStorage, read once after hydration
    setState(guest);
    (async () => {
      try {
        const me = await api<{ enabled: boolean; providers: ProviderId[]; user: User | null; state: TripState | null }>('/api/me', 'GET');
        if (off) return;
        setEnabled(me.enabled);
        setProviders(me.providers ?? []);
        if (me.user && me.state) {
          userRef.current = me.user;
          setUser(me.user);
          let s = me.state;
          if (guest.favs.length || guest.fps.length) {
            try {
              s = (await api<{ state: TripState }>('/api/me/merge', 'POST', guest)).state;
              clearGuest();
            } catch { /* keep the guest copy and try again next visit */ }
          }
          if (!off) setState(s);
        }
      } catch { /* offline or no server: keep the guest list */ }
      if (!off) setReady(true);
    })();
    return () => { off = true; };
  }, [setState]);

  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toast = useCallback((text: string, undo?: () => void) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ text, undo, id: Date.now() });
    toastTimer.current = setTimeout(() => setToast(null), undo ? 5000 : 3200);
  }, []);

  /** Applies a change now and saves it; on failure puts the list back as it was. */
  const commit = useCallback(async (next: TripState, send: () => Promise<{ state: TripState }>) => {
    const before = stateRef.current;
    setState(next);
    if (!userRef.current) { writeGuest(next); return true; }
    const my = ++seq.current;
    try {
      const res = await send();
      if (my === seq.current) setState(res.state);
      return true;
    } catch {
      if (my === seq.current) setState(before);
      toast(t.saveFailed);
      return false;
    }
  }, [setState, toast, t.saveFailed]);

  const maybePrompt = useCallback(() => {
    if (userRef.current || !enabled) return;
    try {
      if (localStorage.getItem(PROMPTED_KEY)) return;
      localStorage.setItem(PROMPTED_KEY, '1');
    } catch { return; }
    setModal(true);
  }, [enabled]);

  const toggleRef = useRef<(item: Item, on?: boolean) => Promise<boolean>>(async () => false);
  const toggle = useCallback(async (item: Item, on?: boolean): Promise<boolean> => {
    const cur = isSaved(stateRef.current, item.type, item.id);
    const want = on ?? !cur;
    if (want === cur) return true;
    const ok = await commit(setSaved(stateRef.current, item, want), () =>
      api('/api/me/favorites', 'POST', { ...wire(item), on: want }));
    if (!ok) return false;
    toast(want ? (item.type === 'moment' ? t.momentSaved : t.saved) : t.removed, () => { void toggleRef.current(item, !want); });
    if (want) maybePrompt();
    return true;
  }, [commit, maybePrompt, toast, t]);
  useEffect(() => { toggleRef.current = toggle; }, [toggle]);

  const setFp = useCallback(async (city: CityMeta, patch: FpPatch, opts?: { quiet?: boolean }) => {
    const before = stateRef.current;
    const { state: next, newStamp } = setFootprint(before, city.id, patch);
    const ok = await commit(next, () => api('/api/me/footprints', 'POST', { cityId: city.id, ...patch }));
    if (!ok || opts?.quiet) return;
    const undo = () => { void commit(before, () => api('/api/me/footprints', 'POST', { cityId: city.id, ...reverse(before, city.id) })); };
    if (patch.been === true) {
      if (newStamp) setFx({ city, n: beenCityIds(next).length });
      else toast(fill(t.backIn, { c: city.name }));
    } else if (patch.been === false) toast(fill(t.removedBeen, { c: city.name }), undo);
    else if (patch.want === true) { toast(fill(t.savedWant, { c: city.name }), undo); maybePrompt(); }
    else if (patch.want === false) toast(fill(t.removedWant, { c: city.name }), undo);
  }, [commit, maybePrompt, toast, t]);

  const doSignOut = useCallback(() => {
    void authSignOut({ redirectTo: window.location.href });
  }, []);

  const deleteAccount = useCallback(async () => {
    try {
      await api('/api/me', 'DELETE');
      clearGuest();
      return true;
    } catch { return false; }
  }, []);

  const value = useMemo<Ctx>(() => ({
    lang, t, ready, enabled, providers, user, state,
    saved: (type, id) => isSaved(state, type, id),
    toggle, setFootprint: setFp, toast,
    openSignIn: () => setModal(true),
    signOut: doSignOut, deleteAccount,
  }), [lang, t, ready, enabled, providers, user, state, toggle, setFp, toast, doSignOut, deleteAccount]);

  return (
    <C.Provider value={value}>
      {children}
      {modal && <SignInModal lang={lang} t={t} enabled={enabled} providers={providers} onClose={() => setModal(false)} />}
      {fx && <StampFx city={fx.city} n={fx.n} lang={lang} t={t} onClose={() => setFx(null)} />}
      {toastMsg && (
        <div className="gc-toast" role="status" key={toastMsg.id}>
          <span>{toastMsg.text}</span>
          {toastMsg.undo && <button type="button" onClick={() => { const u = toastMsg.undo!; setToast(null); u(); }}>{t.undo}</button>}
        </div>
      )}
    </C.Provider>
  );
}

/** The patch that puts a city back the way it was in `s` (for Undo). */
function reverse(s: TripState, cityId: string): FpPatch {
  const fp = s.fps.find((f) => f.cityId === cityId);
  const saved = isSaved(s, 'city', cityId);
  if (fp?.status === 'been') return { been: true };
  if (saved) return { want: true };
  return { want: false, been: false };
}

function useEscape(onClose: () => void) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [onClose]);
}

export function SignInModal({ lang, t, enabled, providers, onClose }: { lang: Locale; t: AccountDict; enabled: boolean; providers: ProviderId[]; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  useEscape(onClose);
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => { first.current?.focus(); }, []);
  const go = (p: ProviderId) => { setBusy(true); void authSignIn(p, { redirectTo: window.location.href }); };
  return (
    <div className="gc-scrim" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="gc-signin" role="dialog" aria-modal="true" aria-labelledby="gc-si-t">
        <svg className="gc-ink" viewBox="0 0 350 120" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
          <defs><linearGradient id="gc-sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#EEF3FA" /><stop offset="1" stopColor="#fff" /></linearGradient></defs>
          <rect width="350" height="120" fill="url(#gc-sg)" />
          <path d="M-10 100 Q30 62 62 86 Q92 46 128 84 Q150 66 170 82 Q200 40 238 80 Q266 58 294 84 Q322 66 360 92" fill="none" stroke="#9DBBE6" strokeWidth="1.4" />
          <path d="M-10 110 Q50 94 100 104 Q170 90 240 104 Q300 94 360 106" fill="none" stroke="#C7D7EE" strokeWidth="1.2" />
          <path d="M250 30 q4 -4 8 0 q4 -4 8 0 M276 20 q3 -3 6 0 q3 -3 6 0" fill="none" stroke="#3F74C0" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
        <button type="button" className="gc-x" onClick={onClose} aria-label={t.close}><XIcon /></button>
        <span className="gc-mark" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#1F4FA8' }}><span style={{ width: '78%', height: '78%', display: 'flex' }}><ZouMark /></span></span>
        <h3 id="gc-si-t">{t.modalTitle}</h3>
        <p>{t.modalLede}</p>
        {!enabled || !providers.length ? <p className="gc-legal" style={{ fontSize: 14 }}>{t.unavailable}</p>
          : busy ? <button type="button" className="gc-oauth" disabled><span className="gc-spin" />{t.signingIn}</button>
          : <>
            {providers.includes('google') && <button ref={first} type="button" className="gc-oauth" onClick={() => go('google')}><GoogleIcon />{t.google}</button>}
            {providers.includes('facebook') && <button ref={providers.includes('google') ? undefined : first} type="button" className="gc-oauth gc-fb" onClick={() => go('facebook')}><FacebookIcon />{t.facebook}</button>}
          </>}
        <button type="button" className="gc-later" onClick={onClose}>{t.later}</button>
        <p className="gc-legal">{t.legal} <a href={`/${lang}/privacy`} target="_blank">{t.privacyPolicy}</a></p>
      </div>
    </div>
  );
}

function StampFx({ city, n, lang, t, onClose }: { city: CityMeta; n: number; lang: Locale; t: AccountDict; onClose: () => void }) {
  useEscape(onClose);
  const s = stampFor({ id: city.id, zh: city.zh, en: city.name, seal: city.seal });
  const btn = useRef<HTMLAnchorElement>(null);
  useEffect(() => { btn.current?.focus(); }, []);
  return (
    <div className="gc-stampfx" role="dialog" aria-modal="true" aria-label={t.newStamp} style={{ ['--c' as string]: s.color }}>
      <div className="gc-st"><span className="gc-bleed" /><span dangerouslySetInnerHTML={{ __html: stampSVG(s, { uid: 'fx-' + city.id }) }} style={{ display: 'block', width: '100%', height: '100%' }} /></div>
      <div className="gc-msg">
        <small>{t.newStamp}</small>
        <h3>{city.name}<span lang="zh">{city.zh}</span></h3>
        <p>{fill(t.nthCity, { nth: ordinal(n, lang) })}</p>
        <div className="gc-btns">
          <a ref={btn} className="gc-btn gc-pri" href={`/${lang}/my-footprint#passport`} onClick={(e) => {
            // Already on the page: close and scroll instead of reloading.
            if (window.location.pathname === `/${lang}/my-footprint`) {
              e.preventDefault(); onClose();
              window.dispatchEvent(new CustomEvent('gc-passport', { detail: city.id }));
            }
          }}>{t.viewPassport}</a>
          <button type="button" className="gc-later" onClick={onClose}>{t.close}</button>
        </div>
      </div>
    </div>
  );
}
