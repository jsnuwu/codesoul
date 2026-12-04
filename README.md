# codesould

[Demo spielen](https://nullschrein-demo.onrender.com/)

## Lokal starten

Mit Node.js den Browser-Build erzeugen und `index.html` öffnen.

```sh
node scripts/build.mjs
```

## Aufbau

- `game.html` und `styles/game.css` enthalten Oberfläche und Gestaltung.
- `src/game.js` startet das Spiel und koordiniert Welt, Kampf und Menüs.
- `src/world.js`, `src/combat.js` und `src/interface.js` betreuen Gebiete und Beute, Kampf und Fähigkeiten sowie HUD und Inventar.
- `src/renderer.js`, `src/terrain.js`, `src/characters.js`, `src/glyphs.js` und `src/eye.js` zeichnen die Spielwelt.
- `src/data.js` enthält Gebiete, Waffen, Rüstungen, Tränke und Talente. `src/save-store.js` liest und speichert Spielstände.

Render veröffentlicht die generierte `index.html`. Änderungen in den Quellen vor dem Veröffentlichen mit dem Build-Skript bündeln.

