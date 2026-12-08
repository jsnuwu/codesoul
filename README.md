# codesoul

[Demo spielen](https://codesoul.onrender.com/) · [Repository](https://github.com/jsnuwu/codesoul)

Spielstände der [bisherigen Adresse](https://nullschrein-demo.onrender.com/) bleiben dort abrufbar.

## Erkundung

Der westliche Pfad der Mooswiese führt in die Nebelklamm. Am Südhang beginnt ein Weg ins optionale Wurzelgewölbe. Mit `E` liest du Wegsteine, entzündest Signale und öffnest Abkürzungen. Mit `M` öffnest du die Karte der aktuellen Region. Beim Gehen werden erkundete Abschnitte eingetragen. Das Fundbuch mit deinen Hinweisen liegt unter `L`. Nebel, Basalt, Polarlicht und die Zeichentexturen sind von der [ASCII-Magic-Galerie](https://www.ascii-magic.com/ascii) inspiriert.

## Lokal starten

Mit PHP 8 und der eingebauten Entwicklungsumgebung:

```sh
php -S 127.0.0.1:8080
```

[Quellversion im Browser öffnen](http://127.0.0.1:8080/game.html).

## Build für Render

```sh
php scripts/build.php
```

Render veröffentlicht die generierte `index.html`. Änderungen in `game.html`, `styles/` oder `src/` vor dem Veröffentlichen erneut bündeln.

## Automatischer Playtest

Im Startbildschirm oder in den Einstellungen öffnet **Spielagent** das Archiv. **Agent starten** spielt in einer isolierten Vorschau und schreibt Ereignisse, Fehler, Beobachtungen und Vorschläge mit. Das Archiv bleibt in diesem Browser erhalten. Über Export und Import lassen sich Berichte samt Rohlogs zwischen Browsern teilen.

Der Agent erkundet über Kesselstadt hinaus, sammelt Beute, verbessert seine Ausrüstung, lernt Talente und reagiert auf gegnerische Angriffe. Er besucht Händler und NPCs, zeichnet Dialogtexte auf und kann Maras Lieferquest verfolgen. Im Bericht erscheinen eingesetzte Tränke und erledigte Aktionen, die sich im Spielzustand bestätigen lassen.

Mit Node.js ab Version 22 und installiertem Chromium:

```sh
node scripts/playtest/run.mjs
```

Der Agent startet Codesoul lokal in einem temporären Browserprofil. Er prüft die Spielstandauswahl und erkundet die Karte mit echten Tastatur- und Mauseingaben. Ein Bericht mit reproduzierten Bugs, Beobachtungen und Vorschlägen steht unter `playtest-results/`. Im selben Ordner liegen Screenshots und ein NDJSON-Protokoll mit Aktionen und Spielzuständen. Die Telemetrie hilft bei der Fehlersuche. Für Aussagen über das Spielgefühl braucht es zusätzlich menschliche Testläufe.

Mit `--steps 180` lässt sich ein Lauf verlängern. Mit `--fail-on-bug` signalisiert Exit-Code 2 einen reproduzierten Fehler. Über `--chromium` lässt sich ein anderer Chromium-Pfad angeben.

Der Standardlauf arbeitet lokal. Wer Modellentscheidungen testen möchte, kann `OPENAI_API_KEY` setzen und mit `--model MODELLNAME` zusätzlich bis zu drei Erkundungsentscheidungen abfragen. Dabei gehen nur die Region und numerische Spielwerte sowie Zielgebiete an die OpenAI-API. Falls die Abfrage scheitert, setzt der lokale Agent den Lauf fort.

## Aufbau

- `game.html` und `styles/game.css` enthalten Oberfläche und Gestaltung.
- `src/game.js` koordiniert Welt, Kampf und Menüs.
- `src/world.js`, `src/combat.js` und `src/interface.js` betreuen Gebiete und Beute, Kampf und Fähigkeiten sowie HUD und Inventar.
- `src/renderer.js`, `src/lighting.js`, `src/terrain.js`, `src/characters.js`, `src/glyphs.js` und `src/eye.js` zeichnen die Spielwelt.
- `src/data.js` enthält Gebiete, Waffen, Rüstungen, Tränke und Talente. `src/save-store.js` verwaltet Spielstände im Browser.

