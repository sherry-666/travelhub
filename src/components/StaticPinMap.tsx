'use client';
import { MapView } from './MapView';

export function StaticPinMap({ lng, lat, label, zoom = 13 }: { lng: number; lat: number; label: string; zoom?: number }) {
  return <MapView points={[{ id: 'p', lng, lat, ariaLabel: label, size: 22, active: true, tag: label }]} center={[lng, lat]} zoom={zoom} label={label} className="h-[340px]" />;
}
