# 4 · Dorfbewohner nur im Dorfkern

Empfohlen: kleines Modell, Aufwand normal.

Datei: `src/village-life.js`

- Die Bewohner laufen nur im Dorfkern von Kesselstadt: zwischen den Häusern (`cityBuildings`), am Marktplatz und vor den Läden.
- `townRoutes` kürzen bzw. ersetzen. Routen, die bis an den Kartenrand oder zu den Ausgängen führen (z. B. bis y 11.9 oder x 11.3), fliegen raus.
- Keine Bewohner und keine Hühner mehr in der Mooswiese (`meadowRoutes` und die Wiesen-Hühner entfernen). Hühner bleiben im Dorf.
- Der Betrunkene bleibt vor dem Casino. Die Wache patrouilliert am Dorfrand, aber innerhalb des Dorfes.
- Niemand läuft durch Häuser oder blockiert Türen und Ladeneingänge.

## Fertig, wenn

Im Browser alle Bewohner im Dorf bleiben und der Spieltest-Agent nicht blockiert wird.
