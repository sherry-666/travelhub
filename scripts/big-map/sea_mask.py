"""Sea mask for the home map's moving sea ripples (public/maps/sea-mask.png).
Alpha is high where china-ink-blue.webp already draws sea waves and zero on land, so the
moving ripples in InkMap.tsx stay on the sea. Run from the repo root:
  python scripts/big-map/sea_mask.py public/maps/sea-mask.png
Re-run it whenever china-ink-blue.webp is redrawn. Needs pillow."""
import json, sys
from PIL import Image, ImageDraw, ImageFilter, ImageChops
S=2; W,H=600*S,430*S
P=lambda lng,lat:(((lng-72.5)*8.2+40)*S,((54.5-lat)*10+30)*S)
d=json.load(open('public/geo/land-110m.json'))
land=Image.new('L',(W,H),0); dr=ImageDraw.Draw(land)
for poly in d['features'][0]['geometry']['coordinates']:
    ring=poly[0]
    if not any(50<x<170 and -5<y<70 for x,y in ring): continue
    ring=[(x+360 if x<-100 else x,y) for x,y in ring]
    dr.polygon([P(x,y) for x,y in ring],fill=255)
    for hole in poly[1:]:
        dr.polygon([P(x,y) for x,y in hole],fill=0)
sea=ImageChops.invert(land.filter(ImageFilter.GaussianBlur(3*S)))
base0=Image.open('public/maps/china-ink-blue.webp').convert('L').resize((W,H))
ink=base0.point(lambda v:255 if v<226 else 0)            # wave strokes drawn in the picture
ink=ImageChops.multiply(ink,ImageChops.invert(land.filter(ImageFilter.GaussianBlur(1*S))))
dens=ink.filter(ImageFilter.GaussianBlur(14*S))
mx=max(dens.get_flattened_data()) if hasattr(dens,"get_flattened_data") else max(dens.getdata()) or 1
dens=dens.point(lambda v:min(255,int(v/mx*255*2.6)))
m=ImageChops.multiply(sea,dens)
cut=Image.new('L',(W,H),0); cd=ImageDraw.Draw(cut)
cd.rectangle([P(103,0)[0],int(H*.07),int(W*.93),int(H*.93)],fill=255)
cut=cut.filter(ImageFilter.GaussianBlur(22*S))
m=ImageChops.multiply(m,cut).filter(ImageFilter.GaussianBlur(3*S))
out=Image.new('RGBA',(W,H),(0,0,0,0)); out.putalpha(m)
out.save(sys.argv[1])
