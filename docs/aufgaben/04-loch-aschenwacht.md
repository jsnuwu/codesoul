# 4 · Loch in die Aschenwacht verlegen

Empfohlen: mittleres Modell, Aufwand normal.

Das Loch zur Tiefe liegt aktuell in der Mooswiese, dem ersten Gebiet. Es soll erst später kommen: im verlassenen Dorf der Aschenwacht (Ost-Ast, Akt 2), versteckt im Gras zwischen den Ruinen am Rand des Marktplatzes.

- `meadowHole` (`src/data.js`) samt Absprungpunkt in die Aschenwacht verschieben. Nicht in `ashenwatchWalls` oder `ashenwatchHouses` setzen.
- Das Bild im Bild der Loch-Sequenz (`holeIntro` mit `paintScene`) zeigt dann die Umgebung dort.
- Den Wurzelaufzug als Abkürzung (`meadow-lift`) ebenfalls in die Aschenwacht setzen. Der Rückweg aus der Tiefe endet dort.
- Die Sperre „Zu eng“ bis zum Wurzelwächter entfällt.
- Die Fundstufe der Tiefe bleibt etwa auf Akt-2-Niveau.
- Spielstand-Migration: Wer schon in der Tiefe war oder den Aufzug freigeschaltet hat, behält das.
- Der Spieltest-Agent findet das Loch in der Aschenwacht.

## Fertig, wenn

Man in der Mooswiese kein Loch mehr findet, in der Aschenwacht hineinfällt, die Tiefe spielt und über den Aufzug in die Aschenwacht zurückkommt.
