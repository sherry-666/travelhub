import { TAG_STYLE } from '@/lib/tags';
import type { Tag } from '@/lib/types';

export type TagLabels = Record<Tag, string>;

/** One round icon. The name is the accessible label and shows on hover. */
export function TagIcon({ tag, label, size = 28, plain = false }: { tag: Tag; label?: string; size?: number; plain?: boolean }) {
  const s = TAG_STYLE[tag];
  const icon = (
    <svg width={Math.round(size * 0.58)} height={Math.round(size * 0.58)} viewBox="0 0 24 24" fill="none" stroke={plain ? 'currentColor' : s.color}
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={s.path} /></svg>
  );
  if (plain) return icon;
  return (
    <span role="img" aria-label={label} title={label} className="shrink-0 inline-flex items-center justify-center rounded-full"
      style={{ width: size, height: size, background: s.bg }}>{icon}</span>
  );
}

export function TagIcons({ tags, labels, size = 28 }: { tags: Tag[]; labels: TagLabels; size?: number }) {
  if (!tags.length) return null;
  return <span className="inline-flex items-center gap-1.5">{tags.map((t) => <TagIcon key={t} tag={t} label={labels[t]} size={size} />)}</span>;
}
