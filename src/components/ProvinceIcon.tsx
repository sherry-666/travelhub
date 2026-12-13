import { PROVINCE_ICONS } from '@/lib/provinceIcons';

/** A province's icon: white line drawing on a cobalt rounded square (porcelain blue). */
export function ProvinceIcon({ id, size = 44, className = '' }: { id: string; size?: number; className?: string }) {
  const art = PROVINCE_ICONS[id];
  if (!art) return null;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={`shrink-0 ${className}`} aria-hidden="true">
      <rect x="1" y="1" width="62" height="62" rx="15" fill="#1F4FA8" />
      <rect x="4.5" y="4.5" width="55" height="55" rx="11.5" fill="none" stroke="#fff" strokeOpacity="0.28" />
      {/* Our own generated drawing (src/lib/provinceIcons.ts), never user content. */}
      <g fill="none" stroke="#fff" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round"
        dangerouslySetInnerHTML={{ __html: art }} />
    </svg>
  );
}
