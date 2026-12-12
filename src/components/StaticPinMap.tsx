'use client';
import { MapView } from './MapView';

export function StaticPinMap({ lng, lat, label }: { lng: number; lat: number; label: string }) {
  return <MapView points={[{ id: 'p', lng, lat, ariaLabel: label, size: 22, active: true, tag: label }]} center={[lng, lat]} zoom={13} label={label} className="h-[340px]" />;
}
