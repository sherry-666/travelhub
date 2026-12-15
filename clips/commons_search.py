"""Search Wikimedia Commons for video files and save titles, sizes, licenses and file URLs."""
import json, os, urllib.request, urllib.parse
HERE = os.path.dirname(os.path.abspath(__file__))
UA = {'User-Agent': 'travelhub-clips/1.0 (github actions)'}
TERMS = ['Kashgar', 'Kashi Xinjiang', 'Kaxgar', 'Id Kah', 'Urumqi', 'Ürümqi bazaar', 'Grand Bazaar Urumqi',
         'Xinjiang bazaar', 'Uyghur', 'Xinjiang', 'Turpan', 'Erdaoqiao']
def api(params):
    u = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode({**params, 'format': 'json'})
    return json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60))
out = {}
for t in TERMS:
    r = api({'action': 'query', 'generator': 'search', 'gsrsearch': f'{t} filetype:video', 'gsrnamespace': 6,
             'gsrlimit': 50, 'prop': 'imageinfo', 'iiprop': 'url|size|extmetadata|mediatype'})
    for p in (r.get('query', {}).get('pages', {}) or {}).values():
        ii = (p.get('imageinfo') or [{}])[0]; em = ii.get('extmetadata', {})
        out[p['title']] = {'term': t, 'url': ii.get('url'), 'w': ii.get('width'), 'h': ii.get('height'),
                           'dur': ii.get('duration'), 'license': em.get('LicenseShortName', {}).get('value'),
                           'artist': em.get('Artist', {}).get('value', '')[:200],
                           'desc': em.get('ImageDescription', {}).get('value', '')[:300],
                           'page': ii.get('descriptionurl')}
json.dump(out, open(os.path.join(HERE, 'commons_videos.json'), 'w'), ensure_ascii=False, indent=1)
print(len(out), 'videos')
