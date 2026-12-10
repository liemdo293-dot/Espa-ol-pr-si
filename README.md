# España y el turismo – Liem y Anton

Unsere Spanisch-Präsentation (Q2) als Web-App (PWA). Sie läuft im Browser, lässt sich auf iPad, iPhone, Android und PC installieren und funktioniert nach dem ersten Öffnen auch offline.

**Link:** https://liemdo293-dot.github.io/Espa-ol-pr-si/ (leitet weiter auf `/docs/`)

## Bedienung

| Aktion | Tastatur | Touch |
| --- | --- | --- |
| Weiter (auch Quiz-Lösung) | → / Leertaste / Bild ↓ | rechts tippen oder nach links wischen |
| Zurück | ← / Bild ↑ | links tippen oder nach rechts wischen |
| Sprechernotizen | N | unten tippen → „Notizen“ |
| Vollbild | F | unten tippen → ⛶ |
| Erste / letzte Folie | Pos1 / Ende | – |

Eine bestimmte Folie öffnet man direkt mit `#Nummer`, z. B. `…/Espa-ol-pr-si/#40`.

## Installieren

- **iPad / iPhone:** Link in Safari öffnen → Teilen → „Zum Home-Bildschirm“.
- **Android:** Link in Chrome öffnen → Menü ⋮ → „App installieren“.
- **PC (Chrome/Edge):** Installieren-Symbol rechts in der Adressleiste.

## Aufbau

- `src/slides/` – die Folien (HTML), `src/deck.css` – das Design, `src/img/` – Fotos und Karte
- `src/viewer.js`, `src/viewer.css` – der Präsentations-Player (Übergänge, Zoom auf der Karte, Quiz-Lösungen, Notizen)
- `build.py` – baut daraus die fertige Seite in `docs/` (`python3 build.py`)
- `docs/` – die veröffentlichte Seite; `index.html` im Hauptordner leitet dorthin weiter (GitHub Pages: Branch `main`, Ordner `/` oder `/docs`)

Fotos: Wikimedia Commons (Lizenzen auf der letzten Folie) und eigene Auswahl. Karte: es-atlas und Natural Earth. Schriften: DM Sans und DM Serif Display (SIL Open Font License, siehe `src/fonts/`).
