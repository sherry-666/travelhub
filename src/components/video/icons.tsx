// Thin line icons for the video page (24px grid, 1.6 stroke, currentColor).
const base = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

export const PlayIcon = ({ size = 12 }: { size?: number }) => (
  <svg viewBox="0 0 12 12" width={size} height={size} aria-hidden="true"><path d="M3 1.8v8.4L10 6z" fill="currentColor" /></svg>
);
export const PinIcon = ({ size = 18 }: { size?: number }) => (
  <svg {...base} width={size} height={size}><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21z" /><circle cx="12" cy="10" r="2.3" /></svg>
);
export const FoldedMapIcon = ({ size = 18 }: { size?: number }) => (
  <svg {...base} width={size} height={size}><path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z" /><path d="M9 4v13.5M15 6.5V20" /></svg>
);
export const ArrowRight = ({ size = 16 }: { size?: number }) => (
  <svg {...base} width={size} height={size}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);
export const ArrowLeft = ({ size = 16 }: { size?: number }) => (
  <svg {...base} width={size} height={size}><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
);
export const CloseIcon = ({ size = 16 }: { size?: number }) => (
  <svg {...base} width={size} height={size}><path d="M6 6l12 12M18 6L6 18" /></svg>
);
