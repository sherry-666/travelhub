'use client';
import Link from 'next/link';
import { useAccount } from './AccountProvider';
import { FootprintToggles, type FpCity } from './FootprintToggles';
import { Heart } from './Heart';
import { cityItem } from './items';

/** City page box: save the city, and mark it Want to go / Been there / Favourite. */
export function CityFootprint({ city }: { city: FpCity }) {
  const { t, lang } = useAccount();
  return (
    <div className="gc-fpc">
      <div className="gc-fpc-hd">
        <h2>{t.myFootprint}</h2>
        <Heart item={cityItem(city.id)} label={city.name} small />
      </div>
      <FootprintToggles city={city} details={false} />
      <Link href={`/${lang}/my-footprint`} className="gc-fpc-a">{t.myFootprint} →</Link>
    </div>
  );
}
