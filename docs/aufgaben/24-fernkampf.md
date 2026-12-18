# 24 · Mehr Fernkampf

Empfohlen: großes Modell, Aufwand mittel.

## Ist-Zustand

Fernkampf gibt es nur mit zwei Bögen (Eschenbogen, Eisenholzbogen), Pfeile beim Händler.

## Neue Möglichkeiten

- **Wurfmesser als Nebenwaffe:** schnell, wenig Schaden, mehrere hintereinander werfbar, gut zum Unterbrechen. Begrenzter Vorrat, nachkaufbar.
- **Armbrust:** langsam nachladen, dafür hoher Schaden und Durchschlag (trifft zwei Gegner hintereinander). Nachladen sichtbar animiert.
- **Besondere Pfeile:** Brandpfeile (Schaden über Zeit), Frostpfeile (verlangsamen), Schwere Pfeile (Haltungsschaden). Im Inventar wählbar, beim Händler oder in Kisten.
- **Wurfbomben** ausbauen, falls schon vorhanden (`combatSupplies`), sonst als Verbrauchsgut ergänzen.
- Optional ein später Bogen der Stufe 4–6 als Bossbeute.

## Umsetzen

- Eigene Modelle für Wurfmesser und Armbrust mit dem Waffenbaukasten in `src/weapons/weapon-models.js`, Animation über die Kombo-Logik (`attackFamily`, `attackMove`) oder eigene Fernkampf-Haltung.
- Zielen wie beim Bogen, mit Lock-on.
- Werte in `weapons` / `combatSupplies` in `src/config/data.js`, Waffengrenzen pro Gebiet beachten.
- Ausrüstungsrad, Inventar und Händler zeigen die neuen Waffen und Munition.
- Spieltest-Agent kann die neuen Fernkampfwaffen nutzen und Munition nachkaufen.
- Vorschaubilder nach `docs/vorschau/fernkampf-*.png`.

## Fertig, wenn

Wurfmesser, Armbrust und Spezialpfeile im Spiel kaufbar oder findbar sind, sich unterschiedlich anfühlen und Spieltest und Tests grün sind.
