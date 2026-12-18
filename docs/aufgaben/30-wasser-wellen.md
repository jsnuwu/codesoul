# 30 · Wasser reagiert: Wellen beim Durchlaufen, die Ente schaukelt mit

Empfohlen: mittleres Modell, Aufwand mittel. Reine Optik, keine Auswirkung auf Kampf oder Bewegung.

## Ziel

Wasser soll lebendig reagieren. Wer durch flaches Wasser läuft (Furt, Zisterne, Schleusengang, Teiche), erzeugt Wellen, die sich ausbreiten und an Ufern abklingen. Die Ente aus `src/characters/duck.js` reitet auf diesen Wellen und schaukelt mit.

## Umsetzen

- **Wellenfeld:** Ein kleines, grobes Gitter nur über den Wasserflächen (Wasser wie in `TerrainSurface.water` in `src/world/surface.js`), mit einfacher Wellengleichung (Höhe und Geschwindigkeit pro Zelle, Dämpfung, Ränder am Ufer dämpfen). Grob genug, dass es am Handy flüssig bleibt, z. B. 4–6 Zellen pro Feld und nur der sichtbare Ausschnitt wird gerechnet.
- **Anregung:** Spieler, Begleiter und Gegner im Wasser stoßen beim Laufen kleine Impulse an (stärker beim Sprinten und bei Ausweichrollen). Treffer, Bomben und landende Gegner im Wasser erzeugen einen größeren Ring. Spritzer als kleine Tropfen.
- **Darstellung:** Wellen als helle, weiche Ringe und Glanzlinien auf dem Wasser, keine harte Geometrie. Bugwelle hinter laufenden Figuren.
- **Ente:** Ihre Höhe und Neigung folgen dem Wellenfeld an ihrer Position (Steigung → Kippen nach vorne/hinten und zur Seite). Läuft man nah an ihr vorbei, schaukelt sie sichtbar. Ihre eigenen Schwimmringe kommen dann auch aus dem Wellenfeld statt aus festen Ellipsen.
- **Optional:** Treibende Blätter oder Lichtreflexe bewegen sich mit den Wellen.
- **Einstellungen:** Effektstärke (`effectStrength`) skaliert die Wellen. „Reduzierte Bewegung“ schaltet die Wellen ab und lässt nur ruhige Ringe.

## Fertig, wenn

Laufen durch Wasser sichtbare, sich ausbreitende Wellen erzeugt, die Ente auf ihnen schaukelt, das Spiel am Handy flüssig bleibt und Tests grün sind.
