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

## Aufbau

- `game.html` und `styles/game.css` enthalten Oberfläche und Gestaltung.
- `src/game.js` koordiniert Welt, Kampf und Menüs.
- `src/world.js`, `src/combat.js` und `src/interface.js` betreuen Gebiete und Beute, Kampf und Fähigkeiten sowie HUD und Inventar.
- `src/renderer.js`, `src/lighting.js`, `src/terrain.js`, `src/characters.js`, `src/glyphs.js` und `src/eye.js` zeichnen die Spielwelt.
- `src/data.js` enthält Gebiete, Waffen, Rüstungen, Tränke und Talente. `src/save-store.js` verwaltet Spielstände im Browser.

