# Growlog

Pflegetagebuch für bis zu zwei Pflanzen, als Web-App für den iPhone-Home-Bildschirm. Läuft offline, alle Daten bleiben auf dem Handy.

## Auf dem iPhone installieren

1. Die Adresse der App in Safari öffnen.
2. Auf **Teilen** tippen, dann **Zum Home-Bildschirm**.
3. Die App ab jetzt über das Icon starten. Sie funktioniert auch ohne Internet.

## Was die App kann

- **Pflanzencheck**: führt Frage für Frage durch Phase, Gießen (Menge, Dünger, pH/EC), Klima, Licht, Setup, Foto und Notiz, bewertet VPD und DLI sofort und speichert alles in einem Rutsch.
- **Gießen** mit Menge von oben und von unten, optional mit Dünger.
- **Klima** (Temperatur, Luftfeuchte, VPD, optional PPFD mit DLI). Bewertet wird gegen Unterphasen, die sich aus den Tagen ergeben: Sämling (vom Keimen bis „Vegetation begonnen“, sonst 14 Tage), Frühes Wachstum (Vegetationstag 1–28), Spätes Wachstum (ab 29), Stretch (Blütetag 1–21), Hochblüte (ab Blütetag 22). Der Pflanzencheck endet mit einer Auswertung inkl. pH und EC (Richtwerte für Erde), optional **pH und EC** beim Gießen.
- **Düngen**, **Umgebung geändert** (Beleuchtung, Topfgröße, Lampenabstand), **Meilenstein** (Samen gesetzt, gekeimt, Vegetation, Blüte, Ernte), **Foto**, **Notiz**.
- Startseite mit dem Tag der aktuellen Phase (z. B. „15. Tag der Vegetationsphase“ oder „15. Blütetag“), einer Leiste aller bisherigen Phasen, dem durchschnittlichen Gießintervall in dieser Phase, wann wieder gegossen werden sollte, und „zuletzt gegossen“ pro Pflanze. Die aktuelle Phase ist immer der jüngste Meilenstein.
- Verlauf mit Filtern, Gießgrafik pro Woche, Durchgänge abschließen und archivieren.
- Sicherung exportieren und importieren (eine JSON-Datei inklusive Fotos).
- Gesten wie in iOS: Einträge nach links wischen zum Löschen (mit Rückgängig), lange drücken für ein Menü, Eingabefenster nach unten wegwischen.
- Hell- und Dunkelmodus folgen der iPhone-Einstellung.

## Sicherung

Unter **Mehr** → **Sicherung exportieren** erzeugt die App eine Datei und öffnet das Teilen-Blatt. Dort **In Dateien sichern** wählen und in iCloud Drive ablegen. Ein Import ersetzt alle Daten in der App.

## Entwicklung

Reines HTML, CSS und JavaScript ohne Build-Schritt.

```
node --test logic.test.mjs     # Tests der Rechenlogik
python -m http.server 8765     # lokal ausprobieren unter http://127.0.0.1:8765/
```

Nach jeder Änderung an den Dateien in `sw.js` die Konstante `CACHE` hochzählen (z. B. `growlog-v2`), damit installierte Apps die neue Version laden.
