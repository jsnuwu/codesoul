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

## So arbeiten

1. Die oberste offene Aufgabe aus der Liste unten nehmen und nur deren Datei lesen.
2. Nur die Dateien öffnen, die dort genannt sind. Fertige Modelle stehen in [docs/bausteine.md](docs/bausteine.md). Nutzen, nicht neu bauen.
3. Erst am Ende einmal prüfen: `npm run build`, `npm test` und den Smoke-Test. Den vollen Kampagnenlauf nur, wenn die Aufgabe es verlangt. Sonst übernimmt das die nächtliche Prüfung.
4. Committen und pushen. In der Liste unten den Status auf erledigt setzen, mit Commit-Kurzhash. Einen kurzen Eintrag in [docs/erledigt.md](docs/erledigt.md) machen.
5. Neue Fehler oder Wünsche als neue Datei in `docs/aufgaben/` anlegen und in die Liste eintragen.

## Aufgaben

| Nr. | Aufgabe | Status |
|---|---|---|
| 1 | [Spieltest-Agent heilt sich im Bosskampf](docs/aufgaben/01-agent-heilen.md) | offen |
| 2 | [Änderungen vom 17.12. im Browser prüfen](docs/aufgaben/02-pruefung-17-12.md) | offen |
| 3 | [Furtplünderer bricht aus dem Boden, Türen zu](docs/aufgaben/03-furtpluenderer-ueberfall.md) | offen |
| 4 | [Eigene Auftritte für alle Bosse](docs/aufgaben/04-boss-auftritte.md) | offen |
| 5 | [Dorfbewohner nur im Dorfkern](docs/aufgaben/05-dorfbewohner.md) | offen |
| 6 | [Loch in die Aschenwacht verlegen](docs/aufgaben/06-loch-aschenwacht.md) | offen |
| 7 | [Bosszeiten messen und volle Kampagne](docs/aufgaben/07-bossmessung.md) | offen |
| 8 | [Neue Schlaganimationen für den Spieler](docs/aufgaben/08-schlaganimationen.md) | offen |
| 9 | [PixiJS-Umstellung fertig machen](docs/aufgaben/09-pixi.md) | offen |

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
