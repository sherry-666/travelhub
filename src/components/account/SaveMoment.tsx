'use client';
import { useState } from 'react';
import { HeartIcon } from './icons';
import { useAccount, type Item } from './AccountProvider';

/**
 * "Save this moment" pill on the video page: saves the current second of the video.
 * The second keeps moving while the video plays, so the pill shows "saved" when any moment
 * of this video at the current stop is saved (or, with no stop, one within 10 seconds),
 * and pressing it again removes that saved moment.
 */
export function SaveMoment({ item }: { item: Item }) {
  const { state, toggle, t } = useAccount();
  const match = state.favs.find((f) => f.type === 'moment' && f.videoId === item.videoId && (
    item.poiId ? f.poiId === item.poiId : Math.abs((f.sec ?? -999) - (item.sec ?? 0)) <= 10));
  const on = !!match;
  const [bump, setBump] = useState(0);
  return (
    <button type="button" key={bump} aria-pressed={on}
      className={`gc-savem${on ? ' gc-on' : ''}${bump ? ' gc-bump' : ''}`}
      onClick={() => {
        setBump((b) => b + 1);
        if (match) { const { at: _at, ...saved } = match; void _at; void toggle(saved, false); }
        else void toggle(item, true);
      }}>
      <HeartIcon />{on ? t.momentSaved : t.saveMoment}
    </button>
  );
}
