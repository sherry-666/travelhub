'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAccount, type ProviderId } from './AccountProvider';
import { LineHeartIcon, MapIcon, SignOutIcon } from './icons';
import { fill } from '@/lib/i18nAccount';

const PROVIDER_NAMES: Record<ProviderId, string> = { google: 'Google', facebook: 'Facebook' };

/** /[lang]/account: who is signed in, sign out, and delete the account with everything saved in it. */
export function AccountSettings() {
  const { lang, t, ready, enabled, providers, user, openSignIn, signOut, deleteAccount } = useAccount();
  const [err, setErr] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const e = new URLSearchParams(window.location.search).get('error');
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the sign-in error is only in the address bar, read once after hydration
    if (e) setErr(e === 'OAuthAccountNotLinked' ? t.errLinked : t.errGeneric);
  }, [t]);

  const del = async () => {
    setBusy(true); setFailed(false);
    const ok = await deleteAccount();
    setBusy(false);
    if (!ok) { setFailed(true); return; }
    setDone(true);
    setTimeout(() => { window.location.replace(`${window.location.origin}/${lang}`); }, 2200);
  };

  // Names only the sign-ins that are switched on: "Google", or "Google or Facebook".
  const from = new Intl.ListFormat(lang, { type: 'disjunction' }).format(providers.map((p) => PROVIDER_NAMES[p]));
  const privacy = from && <p className="gc-acct-small">{fill(t.privacy, { p: from })} <Link href={`/${lang}/privacy`}>{t.privacyPolicy}</Link></p>;

  if (done) return <div className="gc-acct"><h1>{t.acctTitle}</h1><p role="status">{t.deleted}</p></div>;

  return (
    <div className="gc-acct">
      <h1>{user ? t.acctTitle : t.acctSignedOut}</h1>
      {err && <div className="gc-err" role="alert">{err}</div>}
      {!ready ? <p>{t.loading}</p> : user ? <>
        <div className="gc-box gc-acct-who">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {user.image ? <img className="gc-ava" src={user.image} alt="" referrerPolicy="no-referrer" />
            : <span className="gc-ava" aria-hidden="true">{(user.name ?? '?').charAt(0).toUpperCase()}</span>}
          <div><b>{user.name}</b><small>{fill(t.signedInAs, { n: user.name ?? '' })}</small></div>
        </div>
        <div className="gc-box gc-acct-links">
          <Link href={`/${lang}/my-trip`}><LineHeartIcon />{t.myTrip}</Link>
          <Link href={`/${lang}/my-footprint`}><MapIcon />{t.myFootprint}</Link>
          <button type="button" onClick={signOut}><SignOutIcon />{t.signOut}</button>
        </div>
        {privacy}
        <div className="gc-box gc-danger">
          <h2>{t.deleteTitle}</h2>
          <p>{t.deleteLede}</p>
          {!confirming
            ? <button type="button" className="gc-btn gc-del" onClick={() => setConfirming(true)}>{t.deleteBtn}</button>
            : <>
              <p role="alert"><b>{t.deleteConfirm}</b></p>
              <div className="gc-acct-row">
                <button type="button" className="gc-btn gc-del gc-solid" onClick={() => void del()} disabled={busy}>{busy ? <span className="gc-spin" /> : t.deleteBtn}</button>
                <button type="button" className="gc-later" onClick={() => setConfirming(false)} disabled={busy}>{t.later}</button>
              </div>
            </>}
          {failed && <div className="gc-err" role="alert">{t.errGeneric}</div>}
        </div>
      </> : <>
        <p>{t.acctLede}</p>
        {enabled
          ? <button type="button" className="gc-btn gc-pri" onClick={openSignIn}>{t.signIn}</button>
          : <p className="gc-acct-small">{t.unavailable}</p>}
        {privacy}
        <div className="gc-box gc-acct-links">
          <Link href={`/${lang}/my-trip`}><LineHeartIcon />{t.myTrip}</Link>
          <Link href={`/${lang}/my-footprint`}><MapIcon />{t.myFootprint}</Link>
        </div>
      </>}
    </div>
  );
}
