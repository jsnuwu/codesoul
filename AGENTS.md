# Codesoul – Arbeitsanweisung

Isometrisches Action-RPG im Browser (Vite, Canvas2D mit teilweise PixiJS) mit eingebautem Spieltest-Agenten.
Diese Datei ist kurz gehalten. Die Details jeder Aufgabe stehen in einer eigenen Datei unter `docs/aufgaben/`.

## Regeln im Repo

- Keine Hinweise auf genutzte Assistenten oder Werkzeuge im Repo: nicht in Commits, Kommentaren, Dateien oder Ordnernamen.
- Keine „Co-Authored-By"-Zeilen, keine Punkt-Ordner von Werkzeugen.
- Commits nur als Jason Bay (`156311473+jsnuwu@users.noreply.github.com`).
- Keine Kommentare in neuem Code.
- Keine geschützten Figuren oder Marken nachbauen.
- Direkt auf `main` arbeiten und pushen. Render baut mit `npm ci && npm run build` nach `dist`.
- Ausnahme: Wer nicht direkt auf `main` pushen darf, arbeitet auf einem Branch `feature/<Nr>-<kurzer-name>` (z. B. `feature/16-schwierigkeit`), committet dort und pusht nur diesen Branch. AGENTS.md und docs/erledigt.md dann nicht anfassen.

## So arbeiten

1. Die oberste offene Aufgabe aus der Liste unten nehmen (Reihenfolge der Tabelle, nicht der Nummern) und nur deren Datei lesen.
2. Nur die Dateien öffnen, die dort genannt sind. Fertige Modelle stehen in [docs/bausteine.md](docs/bausteine.md). Nutzen, nicht neu bauen.
3. Erst am Ende einmal prüfen: `npm run build`, `npm test` und den Smoke-Test. Den vollen Kampagnenlauf nur, wenn die Aufgabe es verlangt. Sonst übernimmt das die nächtliche Prüfung.
4. Committen und pushen. In der Liste unten den Status auf erledigt setzen, mit Commit-Kurzhash. Einen kurzen Eintrag in [docs/erledigt.md](docs/erledigt.md) machen.
5. Neue Fehler oder Wünsche als neue Datei in `docs/aufgaben/` anlegen und in die Liste eintragen.

## Aufgaben

Die Reihenfolge ist bewusst so gewählt. Erst kommen Fehler und Testbarkeit, dann wird der Spielaufbau festgezurrt, dann gemessen, zuletzt kommt Optik. Animationen und Pixi kommen erst, wenn Welt, Orte und Bosse feststehen. So wird nichts doppelt gebaut. Nicht vorziehen.

| Nr. | Phase | Aufgabe | Status |
|---|---|---|---|
| 1 | A · Fehler und Testbarkeit | [Änderungen vom 17.12. im Browser prüfen](docs/aufgaben/01-pruefung-17-12.md) | erledigt (e8c4c37) |
| 2 | A · Fehler und Testbarkeit | [Spieltest-Agent heilt sich im Bosskampf](docs/aufgaben/02-agent-heilen.md) | erledigt (0334ab1) |
| 3 | B · Aufbau festzurren | [Loch in die Aschenwacht verlegen](docs/aufgaben/03-loch-aschenwacht.md) | erledigt (4117b44) |
| 4 | B · Aufbau festzurren | [Dorfbewohner nur im Dorfkern](docs/aufgaben/04-dorfbewohner.md) | erledigt (e9ed3b9) |
| 5 | B · Aufbau festzurren | [Furtplünderer bricht aus dem Boden, Türen zu](docs/aufgaben/05-furtpluenderer-ueberfall.md) | erledigt (67aa074) |
| 6 | B · Aufbau festzurren | [Spinnenkönigin im Spinnenhain](docs/aufgaben/06-spinnenkoenigin.md) | erledigt (18b09a9) |
| 7 | C · Balancing | [Bosszeiten messen und volle Kampagne](docs/aufgaben/07-bossmessung.md) | erledigt (be98f2b) |
| 8 | B · Aufbau (Nachtrag) | [Madenmutter schläft im Nest, Hälften stoßen sich ab](docs/aufgaben/08-madenmutter-nest.md) | erledigt (4f96a26) |
| 9 | B · Aufbau (Nachtrag) | [Die Tiefe als echte Höhle mit Steinwänden und Würmern](docs/aufgaben/09-tiefe-hoehle.md) | erledigt (f32908c) |
| 16 | B · Aufbau (Nachtrag) | [Schwierigkeitsstufen Leicht, Normal, Schwer](docs/aufgaben/16-schwierigkeitsstufen.md) | erledigt (7c20e12) |
| 10 | D · Optik | [PixiJS Teil 1: statische Modelle](docs/aufgaben/10-pixi-statisch.md) | offen |
| 11 | D · Optik | [Neue Schlaganimationen für den Spieler](docs/aufgaben/11-schlaganimationen.md) | erledigt (8f32387) |
| 12 | D · Optik | [Eigene Auftritte für alle Bosse](docs/aufgaben/12-boss-auftritte.md) | erledigt (d4fed1b) |
| 14 | D · Optik | [Feinschliff Hauptmenü: Timer-Pause, Menü-Sounds, Controller](docs/aufgaben/14-menue-feinschliff.md) | erledigt (77aefd6) |
| 15 | D · Optik | [Sound und Musik pro Gebiet und Boss](docs/aufgaben/15-sound-und-musik.md) | offen |
| 13 | D · Optik | [PixiJS Teil 2: animierte Figuren](docs/aufgaben/13-pixi-animiert.md) | offen |

Neue Wünsche nach ihrer Phase einsortieren:
- Neue Orte, Bosse und Mechaniken gehören in Phase B, also vor Balancing und Optik.
- Reine Optik gehört in Phase D.
- Kommt nach Phase C noch etwas in Phase B dazu, die Bossmessung (Aufgabe 7) danach kurz wiederholen.

## Gilt bei jeder Änderung

- Spielstand-Migration für jede neue oder geänderte Speicherstruktur.
- Der Spieltest-Agent muss den aktuellen Aufbau verstehen. Neue Orte, Läden oder Mechaniken bringt man ihm bei.
- Smoke-Test, GitHub-Prüfung und der nächtliche Spieltest bleiben grün.
- Am Handy flüssig. „Reduzierte Bewegung“ respektieren.
- Die Bosse sind bewusst schwer. Nicht leichter machen, um Tests grün zu bekommen.

## Wichtige Orte im Code

- Gebiete, Gegner, Bosse, Preise: `src/data.js` (`areas`, `bossPacing`, `bossRooms`, `shopCatalog`)
- Welt, Arenen, Interaktionen, offene Bosskämpfe (`openFight`): `src/world.js`
- Kampf: `src/combat.js`, `src/bestiary.js`, Tiefe: `src/depth-combat.js`
- Spieltest-Agent: `src/playtest-policy.js`, `src/playtest-runner.js`, `src/playtest-state.js`
- Balancing-Ziele: `BALANCING.md`
