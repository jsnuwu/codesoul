# 18 · Auswahl der Schwierigkeit schöner machen

Empfohlen: kleines Modell, Aufwand mittel. Reine Optik und Bedienung, die Werte in `difficulties` (`src/config/data.js`) bleiben gleich.

## Ist-Zustand

„Neues Spiel“ auf einem leeren Platz in `drawSaves` (`src/ui/interface.js`) zeigt drei normale Menüknöpfe Leicht, Normal und Schwer untereinander, dazu „Zurück“. Das wirkt wie eine Liste, nicht wie eine Entscheidung.

## Ziel

- Drei nebeneinanderliegende Karten im Stil des Hauptmenüs (gleiche Schrift, Goldlinie, keine generischen Verläufe). Am Handy untereinander.
- Jede Karte mit Name, einem kurzen Satz und drei kleinen Kennzahlen: erlittener Schaden, Gegnerleben und Belohnung, z. B. als Balken oder Prozent.
- Normal ist vorausgewählt und als „empfohlen“ markiert. Die gewählte Karte hebt sich deutlich ab.
- Ein klarer Bestätigen-Knopf „Spiel starten“ unter den Karten. Ein Klick auf eine Karte wählt nur aus, ein Doppelklick oder Enter startet.
- Bedienung mit Maus, Pfeiltasten links/rechts und Controller. Menü-Sounds wie im restlichen Hauptmenü. Esc führt zurück zur Spielstandliste.
- Kurzer Hinweis, dass die Stufe für diesen Spielstand fest bleibt.
- „Reduzierte Bewegung“ respektieren.

## Nicht kaputt machen

- Die Normal-Karte behält `data-difficulty="normal"` und muss per Klick sofort starten können, sonst bleiben Smoke-Test und Spieltest-Agent hängen (`scripts/smoke.mjs`, `scripts/playtest/run.mjs`, `src/playtest/playtest-runner.js` klicken sie an). Entweder dort den neuen Ablauf nachziehen oder den Klick auf die Normal-Karte direkt starten lassen.

## Fertig, wenn

Die Auswahl wie ein eigener kleiner Bildschirm wirkt, mit Maus, Tastatur und Controller bedienbar ist und Smoke-Test und Spieltest grün bleiben.
