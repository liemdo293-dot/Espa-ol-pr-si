"""Builds the presentation PWA from the exported Slides deck into dist/."""
import hashlib, html, json, os, re, shutil, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC, DIST = os.path.join(ROOT, 'src'), os.path.join(ROOT, 'docs')
MAP_ID = 'ced21efff3dc74f2ecfc9d25217dc71a'

deck = json.load(open(os.path.join(SRC, 'deck.json'), encoding='utf-8'))
title = deck['title']

if os.path.exists(DIST):
    shutil.rmtree(DIST)
os.makedirs(DIST)
for d in ('img', 'fonts', 'icons'):
    shutil.copytree(os.path.join(SRC, d), os.path.join(DIST, d))


def blob(m):
    oid = m.group(1)
    return 'img/mapa-espana.svg' if oid == MAP_ID else f'img/{oid}.jpg'


slides = []
for sid in deck['order']:
    s = open(os.path.join(SRC, 'slides', sid + '.html'), encoding='utf-8').read().strip()
    if re.match(r'<section[^>]*\shidden[\s>]', s):
        continue  # hidden slides are skipped when presenting
    s = re.sub(r'/_blob/([0-9a-f]{32})', blob, s)
    head, rest = s.split('>', 1)
    head = head.replace(f'id="{sid}"', f'data-id="{sid}" lang="es"', 1)
    rest = re.sub(r'\sid="([^"]+)"', r' data-magic="\1"', rest)  # ids repeat across slides
    slides.append(head + '>' + rest)

css = open(os.path.join(SRC, 'deck.css'), encoding='utf-8').read()
viewer_css = open(os.path.join(SRC, 'viewer.css'), encoding='utf-8').read()
js = open(os.path.join(SRC, 'viewer.js'), encoding='utf-8').read()
# deck rules apply inside the stage only
css = re.sub(r'(^|\n)body \{', r'\1#stage {', css)

page = f'''<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{html.escape(title)}</title>
<meta name="description" content="Presentación de Liem y Anton: España y el turismo.">
<meta name="theme-color" content="#1D2B45">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icons/icon-192.png" type="image/png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="España y turismo">
<link rel="preload" href="fonts/dm-serif-display-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/dm-sans-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<style>
{viewer_css}
/* ---- deck styles ---- */
{css}
</style>
</head>
<body>
<div id="viewport" aria-live="polite"><div id="stage"></div></div>
<template id="slides">
{chr(10).join(slides)}
</template>
<div id="notes" aria-label="Notas del orador"></div>
<nav id="bar" aria-label="Steuerung">
<button id="b-prev" aria-label="Zurück">‹</button>
<span id="count"></span>
<button id="b-next" aria-label="Weiter">›</button>
<button id="b-notes" aria-pressed="false" aria-label="Notizen">Notizen</button>
<button id="b-full" aria-label="Vollbild">⛶</button>
<button id="b-help" aria-label="Hilfe">?</button>
</nav>
<div id="help" role="dialog" aria-label="Hilfe"><div>
<h2>Steuerung</h2>
<kbd>→</kbd> <kbd>Leertaste</kbd> oder rechts tippen / nach links wischen: weiter<br>
<kbd>←</kbd> oder links tippen / nach rechts wischen: zurück<br>
<kbd>N</kbd> Sprechernotizen ein/aus &nbsp; <kbd>F</kbd> Vollbild<br>
<kbd>Pos1</kbd> / <kbd>Ende</kbd> erste / letzte Folie<br>
Unten antippen oder die Maus bewegen zeigt die Leiste.<br>
Funktioniert nach dem ersten Öffnen auch offline.
</div></div>
<script>
{js}
</script>
</body>
</html>
'''
open(os.path.join(DIST, 'index.html'), 'w', encoding='utf-8').write(page)

manifest = {
    'name': title,
    'short_name': 'España y turismo',
    'description': 'Presentación de Liem y Anton: España y el turismo.',
    'lang': 'es',
    'start_url': './',
    'scope': './',
    'display': 'fullscreen',
    'display_override': ['fullscreen', 'standalone'],
    'orientation': 'landscape',
    'background_color': '#1D2B45',
    'theme_color': '#1D2B45',
    'icons': [
        {'src': 'icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png'},
        {'src': 'icons/icon-512.png', 'sizes': '512x512', 'type': 'image/png'},
        {'src': 'icons/icon-maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'},
    ],
}
json.dump(manifest, open(os.path.join(DIST, 'manifest.webmanifest'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)

# service worker: precache everything, version = hash of the files
files = []
for base, _, names in os.walk(DIST):
    for n in sorted(names):
        rel = os.path.relpath(os.path.join(base, n), DIST).replace(os.sep, '/')
        if not rel.endswith('.txt'):
            files.append(rel)
files.sort()
h = hashlib.sha256()
for f in files:
    h.update(f.encode())
    h.update(open(os.path.join(DIST, f), 'rb').read())
version = h.hexdigest()[:10]
sw = open(os.path.join(SRC, 'sw.js'), encoding='utf-8').read()
sw = sw.replace('__VERSION__', version).replace('__FILES__', json.dumps(['./'] + files, indent=1))
open(os.path.join(DIST, 'sw.js'), 'w', encoding='utf-8').write(sw)
open(os.path.join(DIST, '.nojekyll'), 'w').close()
print(f'{len(slides)} slides, {len(files)} files, version {version}')
