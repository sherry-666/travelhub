'use client';
import { useState } from 'react';
import { fill } from '@/lib/i18nAccount';
import { HeartIcon } from './icons';
import { useAccount, type Item } from './AccountProvider';

/** Save / unsave button. `onImage` puts the heart on a soft white circle for use over photos;
 *  place it with `className` (it is absolutely positioned) so it never changes the card's size. */
export function Heart({ item, label, onImage, className = '', small, style }: {
  item: Item; label: string; onImage?: boolean; className?: string; small?: boolean; style?: React.CSSProperties;
}) {
  const { saved, toggle, t } = useAccount();
  const on = saved(item.type, item.id);
  const [bump, setBump] = useState(0);
  const cls = onImage ? `gc-heart${small ? ' gc-sm' : ''}` : `gc-hrt${small ? ' gc-xs' : ''}`;
  return (
    <button type="button" key={bump} className={`${cls}${on ? ' gc-on' : ''}${bump ? ' gc-bump' : ''} ${className}`} style={style}
      aria-pressed={on} aria-label={fill(on ? t.removeX : t.saveX, { x: label })}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); setBump((b) => b + 1); void toggle(item); }}>
      {onImage ? <i><HeartIcon /></i> : <HeartIcon />}
    </button>
  );
}
