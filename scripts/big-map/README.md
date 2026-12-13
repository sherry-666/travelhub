# Home page big map (ink wash)

`public/maps/china-ink-blue.webp` is drawn by `ink_blue.py` from Natural Earth data
(`countries50.geojson` = ne_50m_admin_0_countries, plus ne_10m_rivers_lake_centerlines, ne_10m_lakes and ne_10m_geography_regions_polys). The Hengduan
Mountains and Taiwan's Central Range are hand-drawn polygons in the script.

```
pip install numpy pillow shapely cairosvg
python ink_blue.py <folder with the Natural Earth GeoJSON files> <output folder>
```

It writes `map-ink-blue-v2.webp`; copy it to `public/maps/china-ink-blue.webp`.
The picture uses a 600 x 430 frame with x = (lng - 72.5) * 8.2 + 40 and y = (54.5 - lat) * 10 + 30
(China's 520 x 370 box plus a margin for the ink fade), which `src/components/InkMap.tsx` uses to
place pins. Change both together. `PROX_R` and `PROX_E` near the top set how far the fade reaches.

How disputed areas are shown has not been decided yet; the map draws no disputed-claim lines.

`sea_mask.py` makes `public/maps/sea-mask.png` from that picture (and `public/geo/land-110m.json`):
it marks where the picture draws sea waves, so the moving ripples on the home map stay on the sea.
Re-run it after redrawing the map: `python scripts/big-map/sea_mask.py public/maps/sea-mask.png`.
