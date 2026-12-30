"""Adds one freely licensed photo to the news library (assets/news/).
    python -X utf8 scripts/news-photo.py <id> "<File title on Wikimedia Commons>" "<Persian description>" [--top 0..1]
Only Creative Commons, CC0 and public domain photos pass. Photographer, licence and page address come from Commons itself.
Photos of newspapers and news agencies are never copied here: the news links to the original story instead."""
import sys, json, re, html, io, os, time, urllib.parse, urllib.request
from PIL import Image
here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'news')
args = sys.argv[1:]; top = .5
if '--top' in args: i = args.index('--top'); top = float(args[i + 1]); del args[i:i + 2]
pid, title, alt = args; assert re.fullmatch(r'[a-z0-9-]+', pid); title = 'File:' + title.removeprefix('File:')
def get(u):
    for wait in (0, 15, 40, 90):
        time.sleep(wait)
        try: return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'news-page-builder/1.0'}), timeout=60).read()
        except urllib.error.HTTPError as e:
            if e.code not in (429, 503): raise
    sys.exit('Commons is busy; try again later')
q = urllib.parse.urlencode(dict(action='query', format='json', titles=title, prop='imageinfo', iiprop='url|size|extmetadata', iiurlwidth=1920))
info = next(iter(json.loads(get('https://commons.wikimedia.org/w/api.php?' + q))['query']['pages'].values()))['imageinfo'][0]
m = info['extmetadata']; text = lambda k: re.sub(r'\s+', ' ', re.sub('<[^>]+>', ' ', html.unescape(m.get(k, {}).get('value', '')))).strip()
lic = text('LicenseShortName'); assert re.match(r'CC BY|CC0|Public domain', lic) and 'NC' not in lic and 'ND' not in lic, f'not free enough: {lic}'
im = Image.open(io.BytesIO(get(info.get('thumburl') or info['url']))).convert('RGB'); w, h = im.size
assert w >= 1200, 'too small'
ch = round(w * 9 / 16)
if ch <= h: y = round((h - ch) * top); im = im.crop((0, y, w, y + ch))
else: cw = round(h * 16 / 9); x = (w - cw) // 2; im = im.crop((x, 0, x + cw, h))
im.resize((1200, 675), Image.LANCZOS).save(os.path.join(here, pid + '.jpg'), quality=82, optimize=True, progressive=True)
path = os.path.join(here, 'photos.json'); lib = json.load(open(path, encoding='utf8')) if os.path.exists(path) else {}
lib[pid] = dict(alt=alt, by=re.sub(r'\s*>.*', '', text('Artist')) or 'نامعلوم', licence=lic, licenceUrl=text('LicenseUrl'), page=info['descriptionurl'], taken=text('DateTimeOriginal')[:4])
json.dump(lib, open(path, 'w', encoding='utf8'), ensure_ascii=False, indent=1); print(pid, lib[pid])
