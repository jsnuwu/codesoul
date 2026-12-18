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
4. Committen und pushen. Die Aufgabe aus der Liste unten und ihre Datei in `docs/aufgaben/` löschen. Einen kurzen Eintrag mit Commit-Kurzhash in [docs/erledigt.md](docs/erledigt.md) machen.
5. Neue Fehler oder Wünsche als neue Datei in `docs/aufgaben/` anlegen und in die Liste eintragen.

## Aufgaben

Die Reihenfolge ist bewusst so gewählt. Erst kommen Fehler und Testbarkeit, dann wird der Spielaufbau festgezurrt, dann gemessen, zuletzt kommt Optik. Animationen und Pixi kommen erst, wenn Welt, Orte und Bosse feststehen. So wird nichts doppelt gebaut. Nicht vorziehen.

| Nr. | Phase | Aufgabe | Status |
|---|---|---|---|
| 20 | B · Aufbau (Nachtrag) | [Mooswiese umbauen: ruhiger Start, weniger Kisten, Zufallsbeute](docs/aufgaben/20-startgebiet-umbau.md) | offen |
| 19 | B · Aufbau (Nachtrag) | [Bandit, der Taler stiehlt und flüchtet](docs/aufgaben/19-bandit-dieb.md) | offen |
| 23 | B · Aufbau (Nachtrag) | [Parieren mit Konter](docs/aufgaben/23-parieren.md) | offen |
| 24 | B · Aufbau (Nachtrag) | [Mehr Fernkampf: Wurfmesser, Armbrust, Spezialpfeile](docs/aufgaben/24-fernkampf.md) | offen |
| 27 | B · Aufbau (Nachtrag) | [Das Mädchen im Kern: Töten oder Retten](docs/aufgaben/27-maedchen-im-kern.md) | offen |
| 22 | B · Aufbau (Nachtrag) | [Ebene 2: Hüter wird Torwächter, neue Gebiete und neuer Endboss](docs/aufgaben/22-ebene-zwei.md) | offen |
| 17 | C · Balancing | [Bossmessung nach allen Aufbau-Änderungen](docs/aufgaben/17-bossmessung-tiefe.md) | offen |
| 18 | D · Optik | [Auswahl der Schwierigkeit schöner machen](docs/aufgaben/18-schwierigkeit-menue.md) | offen |
| 25 | D · Optik | [Wetter und Tageszeiten](docs/aufgaben/25-wetter-tageszeit.md) | offen |
| 26 | D · Optik | [Erfolge](docs/aufgaben/26-erfolge.md) | offen |
| 30 | D · Optik | [Wasser reagiert: Wellen beim Durchlaufen, Ente schaukelt mit](docs/aufgaben/30-wasser-wellen.md) | offen |
| 10 | D · Optik | [PixiJS Teil 1: statische Modelle](docs/aufgaben/10-pixi-statisch.md) | offen |
| 15 | D · Optik | [Sound und Musik pro Gebiet und Boss](docs/aufgaben/15-sound-und-musik.md) | offen |
| 13 | D · Optik | [PixiJS Teil 2: animierte Figuren](docs/aufgaben/13-pixi-animiert.md) | offen |
| 28 | E · Später | [Spieltest-Agent im Splitscreen: Retten und Töten](docs/aufgaben/28-agent-zwei-pfade.md) | offen |

Erledigte Aufgaben werden aus Liste und Ordner entfernt. Was umgesetzt wurde, steht in [docs/erledigt.md](docs/erledigt.md).

Neue Wünsche nach ihrer Phase einsortieren:
- Neue Orte, Bosse und Mechaniken gehören in Phase B, also vor Balancing und Optik.
- Reine Optik gehört in Phase D.
- Phase E ist für später. Erst angehen, wenn alles davor erledigt ist.
- Kommt nach Phase C noch etwas in Phase B dazu, danach eine Bossmessung machen: vollständiger Kampagnenlauf, Zeiten und Tode in `BALANCING.md`.

## Gilt bei jeder Änderung

- Spielstand-Migration für jede neue oder geänderte Speicherstruktur.
- Der Spieltest-Agent muss den aktuellen Aufbau verstehen. Neue Orte, Läden oder Mechaniken bringt man ihm bei.
- Smoke-Test, GitHub-Prüfung und der nächtliche Spieltest bleiben grün.
- Am Handy flüssig. „Reduzierte Bewegung“ respektieren.
- Die Bosse sind bewusst schwer. Nicht leichter machen, um Tests grün zu bekommen.

## Wichtige Orte im Code

- Gebiete, Gegner, Bosse, Preise: `src/config/data.js` (`areas`, `bossPacing`, `bossRooms`, `shopCatalog`)
- Welt, Arenen, Interaktionen, offene Bosskämpfe (`openFight`): `src/world/world.js`
- Kampf: `src/combat/combat.js`, `src/enemies/bestiary.js`, Tiefe: `src/enemies/minions/depth-combat.js`
- Spieltest-Agent: `src/playtest/playtest-policy.js`, `src/playtest/playtest-runner.js`, `src/playtest/playtest-state.js`
- Balancing-Ziele: `BALANCING.md`
