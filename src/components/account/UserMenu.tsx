'use client';
import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { GearIcon, LineHeartIcon, MapIcon, SignOutIcon, UserIcon } from './icons';
import { useAccount } from './AccountProvider';

/** The person icon next to the language picker. Signed in, it shows the round avatar and opens the account menu. */
export function UserMenu() {
  const { lang, t, enabled, user, openSignIn, signOut } = useAccount();
  const [open, setOpen] = useState(false);
  const [broken, setBroken] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const initial = (user?.name ?? '?').trim().charAt(0).toUpperCase() || '?';
  const ava = (cls: string) => user?.image && !broken
    // eslint-disable-next-line @next/next/no-img-element
    ? <img className={cls} src={user.image} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
    : <span className={cls} aria-hidden="true">{initial}</span>;
  const close = () => setOpen(false);

  return (
    <div ref={box} className="relative shrink-0">
      <button ref={btn} type="button" className="gc-user" aria-haspopup="true" aria-expanded={open} aria-controls={id}
        aria-label={user ? `${t.accountMenu}: ${user.name ?? ''}` : t.accountMenu} onClick={() => setOpen((o) => !o)}>
        {user ? ava('gc-ava') : <UserIcon />}
      </button>
      {open && (
        <div id={id} className="gc-menu">
          {user ? (
            <div className="gc-who">{ava('gc-ava')}<div><b>{user.name ?? t.myTrip}</b></div></div>
          ) : enabled ? (
            <button type="button" onClick={() => { close(); openSignIn(); }}><UserIcon />{t.signIn}</button>
          ) : null}
          {!user && enabled && <hr />}
          <Link href={`/${lang}/my-trip`} onClick={close}><LineHeartIcon />{t.myTrip}</Link>
          <Link href={`/${lang}/my-footprint`} onClick={close}><MapIcon />{t.myFootprint}</Link>
          {user && <>
            <Link href={`/${lang}/account`} onClick={close}><GearIcon />{t.settings}</Link>
            <hr />
            <button type="button" onClick={() => { close(); signOut(); }}><SignOutIcon />{t.signOut}</button>
          </>}
        </div>
      )}
    </div>
  );
}
