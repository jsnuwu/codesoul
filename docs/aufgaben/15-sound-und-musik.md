# 15 · Sound und Musik pro Gebiet und Boss

Empfohlen: mittleres Modell, Aufwand normal. Pro Gebietsgruppe ein Commit.

## Ist-Zustand

- `src/audio/audio.js` erzeugt Musik und Effekte prozedural über WebAudio, mit Kanälen für master, music und effects.
- Die Musik ist bisher eine einfache Grundstimmung. `src/audio/spatial-audio.js` steuert die Kampfmusik über `arenaFight` bzw. `openFight`.

## Ziel

Jedes Gebiet klingt eigen, jeder Boss hat sein eigenes Kampfthema. Weiter prozedural oder mit kleinen eigenen Dateien, ohne fremde, geschützte Musik.

- **Gebiets-Stimmungen**, ruhig, als Schleife, mit sanftem Übergang beim Gebietswechsel:
  - Mooswiese hell und luftig
  - Furt mit Wasser
  - Schilfarchiv mit Wind und Rascheln
  - Wurzelgewölbe dumpf
  - Kesselstadt mit Leben und Glocken
  - Casino mit Barpiano
  - Aschenwacht trostlos mit Glut
  - Zisterne und Schleusengang hallend
  - Polarlichtbecken kalt und glitzernd
  - Nebelklamm unheimlich
  - Spinnenhain mit Krabbeln und Zirpen
  - Schrein und Herzkammer sakral
  - die Tiefe dröhnend, je tiefer, desto bedrohlicher
- **Boss-Themen:** Jeder der zehn Bosse bekommt ein eigenes Kampfthema mit eigenem Tempo, Grundton und Leitinstrument. Es startet mit dem Auftritt und wird in Phase 2 intensiver (mehr Schlagwerk, höher, schneller). Beim Sieg gibt es einen kurzen Abschluss-Akkord, danach zurück zur Gebietsstimmung.
- **Umgebungsgeräusche**, leise und räumlich über `spatial-audio.js`: Wasserfall, Schmiede, Dorfbewohner, Tropfen in der Tiefe, Würmer in den Wänden.
- Alles hängt an den Lautstärke-Reglern aus dem Audio-Menü. Am Handy sparsam, also wenige gleichzeitige Stimmen.

## Fertig, wenn

Jedes Gebiet und jeder Boss hörbar eigen klingt, die Übergänge weich sind, alles über die Regler steuerbar ist und das Spiel weiterhin flüssig läuft.
