import { licenceUrl } from '@/lib/cityImages';
import type { Dict } from '@/lib/i18n';

/** "Photo: author, CC BY-SA 4.0, Wikimedia Commons" with links to the file and the licence. */
export function PhotoCredit({ img, d, className = '' }: { img: { artist: string; licence: string; page: string }; d: Dict; className?: string }) {
  const lic = licenceUrl(img.licence);
  return (
    <span className={className}>
      {d.photos.photo} {img.artist}, {lic ? <a href={lic} target="_blank" rel="noopener noreferrer license">{img.licence}</a> : img.licence},{' '}
      <a href={img.page} target="_blank" rel="noopener noreferrer">Wikimedia Commons</a>
    </span>
  );
}
