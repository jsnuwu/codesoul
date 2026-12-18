# 14 · Feinschliff Hauptmenü

**Status: erledigt (77aefd6)**

Empfohlen: kleines Modell, Aufwand niedrig.

Das Hauptmenü ist fertig (`index.html` im `#result` mit `data-main`, `showWelcome`, `toMainMenu` und `resumeRun` in `src/game.js`, Styles am Ende von `styles/game.css`). Noch zu tun:

- **Lauf-Timer pausieren:** Solange man per Esc im Hauptmenü ist (`ui.pausedRun`), darf die Laufzeit nicht weiterlaufen. Beim Pausieren die Zeit merken und bei `resumeRun` den Start von `profile.runTiming` um die Pausendauer verschieben. Gilt auch, wenn man im Menü den Spielstand wechselt und zurückkommt. Die Laufzeit-Anzeige im HUD stimmt danach.
- **Menü-Sounds:** ein leiser, kurzer Ton beim Wechseln der Auswahl (Hover, Fokus, Pfeiltasten) und ein etwas vollerer beim Bestätigen. Über `game.audio` auf dem Effekt-Kanal, damit die Lautstärke aus Audio gilt. Nicht bei jeder Mausbewegung wiederholen, nur beim Wechsel.
- **Controller:** Steuerkreuz bzw. Stick hoch und runter wählt im Hauptmenü genauso wie die Pfeiltasten, A bestätigt.

## Fertig, wenn

Die Laufzeit über eine Pause hinweg exakt stimmt, die Töne dezent zu hören sind und das Menü komplett mit Tastatur und Controller bedienbar ist.
