# Growlog

Pflegetagebuch für bis zu zwei Pflanzen, als Web-App für den iPhone-Home-Bildschirm. Läuft offline, alle Daten bleiben auf dem Handy.

## Auf dem iPhone installieren

1. Die Adresse der App in Safari öffnen.
2. Auf **Teilen** tippen, dann **Zum Home-Bildschirm**.
3. Die App ab jetzt über das Icon starten. Sie funktioniert auch ohne Internet.

## Was die App kann

- **Pflanzencheck**: führt in wenigen Fragen durch den Tag. Hat sich etwas geändert (Phase, Beleuchtung, Topf, Lampenabstand, Lichtdauer)? Gegossen (Menge, auf Wunsch mit Dünger und pH/EC)? Etwas gemessen (Klima, Licht)? Sieht die Pflanze gesund aus? Foto oder Notiz? Am Ende steht eine Auswertung, gespeichert wird alles in einem Rutsch. Ein Tag ohne Eintrag ist mit sechs Tipps erledigt. Der Zwischenstand bleibt erhalten, wenn die App zwischendurch geschlossen wird.
- **Schadbilder**: Auffälligkeiten an den Blättern auswählen, die App nennt die wahrscheinlichsten Ursachen anhand der eigenen Messwerte und was zu tun ist. Im Pflanzencheck enthalten und einzeln über die Startseite erreichbar.
- **Gießen** mit Menge von oben und von unten, optional mit Dünger, pH und EC.
- **Klima** (Temperatur, Luftfeuchte, VPD, optional PPFD mit DLI). Bewertet wird gegen Unterphasen, die sich aus den Tagen ergeben: Sämling (vom Keimen bis „Vegetation begonnen“, sonst 14 Tage), Frühes Wachstum (Vegetationstag 1–28), Spätes Wachstum (ab 29), Stretch (Blütetag 1–21), Hochblüte (ab Blütetag 22). Unter **Mehr** → **Licht je Phase** steht eine Tabelle mit den Richtwerten für PPFD und DLI.
- **Düngen**, **Umgebung geändert** (Beleuchtung, Topfgröße, Lampenabstand, Lichtdauer), **Meilenstein** (Samen gesetzt, gekeimt, Vegetation, Blüte, Ernte), **Foto**, **Notiz**.
- **Startseite** mit dem Tag der aktuellen Phase (z. B. „15. Tag der Vegetationsphase“ oder „15. Blütetag“), einer Leiste aller bisherigen Phasen und je einer Zeile für Gießen (wann wieder, zuletzt, Rhythmus), pH/EC, Klima, Licht und Umgebung. Die aktuelle Phase ist immer der jüngste Meilenstein.
- **Verlauf** mit Filtern. Die Einträge eines Pflanzenchecks stehen in einer Zeile, die sich aufklappen lässt.
- **Grafik**: Gießmenge pro Woche und Verläufe von VPD, DLI, pH und EC mit dem Zielbereich der jeweiligen Phase.
- Durchgänge abschließen und archivieren.
- Sicherung exportieren und importieren (eine JSON-Datei inklusive Fotos).
- Gesten wie in iOS: Einträge nach links wischen zum Löschen (mit Rückgängig), lange drücken für ein Menü, Eingabefenster nach unten wegwischen.
- Hell- und Dunkelmodus folgen der iPhone-Einstellung.

## Sicherung

Alle Daten liegen nur auf dem iPhone, im Speicher der installierten App. Wer die App vom Home-Bildschirm löscht, löscht auch die Daten. Die App bittet das iPhone, den Speicher dauerhaft zu behalten. Eine Garantie ist das nicht, deshalb ab und zu sichern:

Unter **Mehr** → **Sicherung exportieren** erzeugt die App eine Datei und öffnet das Teilen-Blatt. Dort **In Dateien sichern** wählen und in iCloud Drive ablegen. Darunter steht, wann zuletzt gesichert wurde. Ein Import ersetzt alle Daten in der App.

## Entwicklung

Reines HTML, CSS und JavaScript ohne Build-Schritt. `package.json` gibt es nur für die Tests.

| Datei | Inhalt |
| --- | --- |
| `index.html`, `style.css` | Gerüst und Aussehen |
| `app.js` | Oberfläche, Speichern (IndexedDB), Eingabefenster, Verlauf, Grafik |
| `logic.js` | Rechenlogik ohne Oberfläche: Phasen, Gießrhythmus, VPD, DLI, Zielwerte |
| `check.js` | Pflanzencheck |
| `doctor.js`, `diag.js` | Schadbilder: Oberfläche und Bewertung der Ursachen |
| `art.js` | Zeichnungen (SVG) |
| `fx.js` | Haptik, Meldungen, Dialoge, Gesten, Zahlenrad |
| `sw.js` | Service Worker: Offline-Betrieb und Updates |

```
npm test                       # Rechenlogik und Diagnose (ohne Browser)
npm install                    # einmalig, für die Oberflächentests
npx playwright install chromium
npm run test:ui                # Oberfläche im Browser (Chromium, iPhone-Größe)
npm start                      # lokal ausprobieren unter http://127.0.0.1:8765/
```

Bei jedem Push auf `main` laufen beide Testläufe automatisch über GitHub Actions (`.github/workflows/test.yml`). Die Seite wird unabhängig davon veröffentlicht, ein roter Lauf hält sie nicht auf.

Nach jeder Änderung an den Dateien in `sw.js` die Konstante `CACHE` hochzählen (z. B. `growlog-v2`), damit installierte Apps die neue Version laden. Die App lädt dann einmal neu, sobald kein Eingabefenster und kein Check offen ist.
