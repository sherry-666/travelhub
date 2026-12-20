'use client';

import { useState, type ReactNode } from 'react';
import styles from './sight.module.css';

export function CopyName({ name, copy, copied }: { name: string; copy: string; copied: string }) {
  const [done, setDone] = useState(false);
  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(name);
      setDone(true);
      setTimeout(() => setDone(false), 1800);
    } catch {
      window.prompt(copy, name);
    }
  }
  return <button type="button" onClick={handleCopy} aria-live="polite">
    <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M9 9h11v12H9z M6 15H3V3h11v3" /></svg>
    {done ? copied : copy}
  </button>;
}

export function CreatorClips({ label, all, creators, entries }: {
  label: string; all: string;
  creators: { id: string; name: string; avatar: ReactNode }[];
  entries: { id: string; creator: string; body: ReactNode }[];
}) {
  const [selected, setSelected] = useState('');
  const filtered = selected ? entries.filter(e => e.creator === selected) : entries;
  return <>
    {creators.length > 1 && <div className={styles.people} aria-label={label} role="group" id="who-h">
      <button aria-pressed={!selected} onClick={() => setSelected('')}><span>{entries.length}</span>{all}</button>
      {creators.map(c => <button key={c.id} aria-pressed={selected === c.id} onClick={() => setSelected(c.id)}>
        {c.avatar}{c.name}
      </button>)}
    </div>}
    <ul>{filtered.map(e => <li key={e.id}>{e.body}</li>)}</ul>
  </>;
}
