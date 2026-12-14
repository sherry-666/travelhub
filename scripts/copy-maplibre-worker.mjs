// MapLibre loads its tile worker from a separate file next to its own script, which the
// Next bundle does not ship. Copy it into public/ so MapView can point MapLibre at it.
import { copyFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const dist = dirname(require.resolve('maplibre-gl/package.json'));
copyFileSync(join(dist, 'dist', 'maplibre-gl-worker.mjs'), new URL('../public/maplibre-gl-worker.js', import.meta.url));
console.log('Copied the MapLibre worker to public/maplibre-gl-worker.js');
