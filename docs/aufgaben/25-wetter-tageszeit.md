# 25 · Wetter und Tageszeiten

Empfohlen: großes Modell, Aufwand mittel. Reine Optik und Stimmung, darf die Lesbarkeit von Angriffen nie verschlechtern.

## Ziel

Die Außengebiete wirken lebendiger, weil sich Licht und Wetter ändern.

## Umsetzen

- **Tageszeit:** Ein langsamer Zyklus (z. B. 12–15 Minuten Spielzeit für einen ganzen Tag) mit Morgen, Tag, Abend und Nacht. Beeinflusst Himmel, Lichtfarbe (`src/world/lighting.js`), Schatten und Laternen, die nachts angehen.
- **Wetter pro Gebiet** mit passender Auswahl, z. B. Regen und Nebel in der Furt, Wind und fliegende Blätter auf der Mooswiese, Ascheregen in der Aschenwacht, Schnee in der Nebelklamm oder dem Aurorafeld. Unterirdische Gebiete und die Tiefe haben kein Wetter.
- **Effekte:** Regentropfen und Pfützenringe, Nebelschwaden, Wind bewegt Gras, Umhang und Hut (`drag`), Blitze in der Ferne.
- **Kleine Spielwirkung (optional, dezent):** nachts erscheinen manche Gegner nur dann, Regen löscht Brandpfeile schneller. Nichts, was einen Kampf unfair macht.
- **Leistung:** am Handy flüssig, Partikel begrenzen. „Reduzierte Bewegung“ schaltet bewegte Wettereffekte ab.
- **Einstellung** im Grafikmenü: Wetter an/aus.
- Admin-Modus: Tageszeit und Wetter direkt einstellbar.

## Fertig, wenn

Mehrere Gebiete sichtbar Tageszeit und eigenes Wetter haben, Angriffe weiter gut lesbar sind, das Spiel am Handy flüssig bleibt und Tests grün sind.
