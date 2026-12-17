'use client';
import { useState } from 'react';
import { HeartIcon } from './icons';
import { useAccount, type Item } from './AccountProvider';

/** "Save this moment" pill on the video page: saves the current second of the video. */
export function SaveMoment({ item }: { item: Item }) {
  const { saved, toggle, t } = useAccount();
  const on = saved(item.type, item.id);
  const [bump, setBump] = useState(0);
  return (
    <button type="button" key={bump} aria-pressed={on}
      className={`gc-savem${on ? ' gc-on' : ''}${bump ? ' gc-bump' : ''}`}
      onClick={() => { setBump((b) => b + 1); void toggle(item); }}>
      <HeartIcon />{on ? t.momentSaved : t.saveMoment}
    </button>
  );
}
