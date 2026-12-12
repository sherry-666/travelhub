// Builds the offline land layer used under the map tiles.
// Source: Natural Earth via the world-atlas package (public domain).
import { readFileSync, writeFileSync } from 'node:fs';
import { feature } from 'topojson-client';

for (const res of ['110m']) {
  const topo = JSON.parse(readFileSync(`node_modules/world-atlas/land-${res}.json`, 'utf8'));
  const geo = feature(topo, topo.objects.land);
  // Round coordinates to 3 decimals to keep the file small.
  const round = (c) => (typeof c[0] === 'number' ? [+c[0].toFixed(3), +c[1].toFixed(3)] : c.map(round));
  for (const f of geo.features) f.geometry.coordinates = round(f.geometry.coordinates);
  writeFileSync(`public/geo/land-${res}.json`, JSON.stringify(geo));
  console.log(res, Math.round(JSON.stringify(geo).length / 1024), 'KB');
}
