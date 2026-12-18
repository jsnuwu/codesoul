# 16 · Schwierigkeitsstufen

**Status: erledigt (7c20e12)**

Empfohlen: kleines Modell, Aufwand mittel.

Beim Anlegen eines neuen Spielstands soll man zwischen **Leicht**, **Normal** und **Schwer** wählen. Die Wahl gilt für diesen Spielstand dauerhaft.

## Auswahl

- In `drawSaves` (`src/interface.js`) öffnet „Neues Spiel“ auf einem leeren Platz erst eine kleine Auswahl mit den drei Stufen, Normal ist vorausgewählt. Jede Stufe hat eine kurze Zeile darunter, was sie bedeutet.
- Bedienbar mit Maus, Pfeiltasten und Controller wie das restliche Hauptmenü, mit den Menü-Sounds aus Aufgabe 14. Esc geht zurück zur Spielstandliste.
- Die Stufe wird im Profil gespeichert (`profile.difficulty`, Standard `'normal'`). Alte Spielstände ohne Feld laufen als Normal.
- In der Spielstandliste und in der Zusammenfassung im Hauptmenü steht die Stufe mit dabei, z. B. „Spielstand 1 · Mooswiese · Stufe 3 · Schwer“.
- Ein neuer Durchlauf über „Neuen Durchlauf starten?“ behält die Stufe des Spielstands.

## Wirkung

Alle Werte stehen in `difficulties` in `src/data.js`, damit man sie leicht nachstellen kann. Startwerte:

| | Leicht | Normal | Schwer |
|---|---|---|---|
| Schaden der Gegner | ×0,4 | ×1 | ×1,35 |
| Leben der Gegner | ×0,6 | ×1 | ×1,25 |
| Leben der Bosse | ×0,55 | ×1 | ×1,3 |
| Taler und Erfahrung | ×1 | ×1 | ×1,2 |

- Angewendet wird das dort, wo Gegner erzeugt werden (Leben und Schaden in `src/world.js` beim Spawnen) und wo das Ausholen startet. Nicht in jedem Gegnertyp einzeln.
- Normal muss sich exakt wie bisher spielen.
- Der Spieltest-Agent spielt standardmäßig auf Normal. Optional `?difficulty=schwer` usw. für den Lauf.

## Fertig, wenn

Ein neuer Spielstand auf Leicht spürbar weniger Schaden nimmt, auf Schwer spürbar mehr, Normal unverändert ist, die Stufe nach Neuladen erhalten bleibt und `node --test` grün ist.
