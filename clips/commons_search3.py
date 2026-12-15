"""Search Wikimedia Commons for video files and save titles, sizes, licenses and file URLs."""
import json, os, time, urllib.request, urllib.parse, urllib.error
HERE = os.path.dirname(os.path.abspath(__file__))
UA = {'User-Agent': 'GoChinaClipRender/1.0 (finds preview video footage; https://github.com/sherry-666/travelhub)'}
TERMS = ['Xiamen', 'Gulangyu', 'Kulangsu', 'Fujian Tulou', 'Tulou', 'Yongding', 'Nanjing County Fujian', 'Hakka earth building', 'Inner Mongolia', 'Hulunbuir', 'Hulun Buir', 'Kubuqi', 'Xiangshawan', 'Hohhot', 'Badain Jaran', 'Arxan', 'Xilingol', 'Naadam', 'Ordos']
def api(params):
    u = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode({**params, 'format': 'json'})
    for attempt in range(6):
        try:
            return json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60))
        except urllib.error.HTTPError as e:
            if e.code != 429: raise
            wait = int(e.headers.get('Retry-After') or 10 * (attempt + 1)); print('429, waiting', wait, flush=True); time.sleep(min(wait, 60))
    return {}
out = {}
for t in TERMS:
    time.sleep(2)
    r = api({'action': 'query', 'generator': 'search', 'gsrsearch': f'{t} filetype:video', 'gsrnamespace': 6,
             'gsrlimit': 50, 'prop': 'imageinfo', 'iiprop': 'url|size|extmetadata|mediatype'})
    for p in (r.get('query', {}).get('pages', {}) or {}).values():
        ii = (p.get('imageinfo') or [{}])[0]; em = ii.get('extmetadata', {})
        out[p['title']] = {'term': t, 'url': ii.get('url'), 'w': ii.get('width'), 'h': ii.get('height'),
                           'dur': ii.get('duration'), 'license': em.get('LicenseShortName', {}).get('value'),
                           'artist': em.get('Artist', {}).get('value', '')[:200],
                           'desc': em.get('ImageDescription', {}).get('value', '')[:300],
                           'page': ii.get('descriptionurl')}
json.dump(out, open(os.path.join(HERE, 'commons_videos3.json'), 'w'), ensure_ascii=False, indent=1)
print(len(out), 'videos')
