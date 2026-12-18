# 29 · Easter Egg: Die Ente mit Hut und Messer

Empfohlen: kleines Modell, Aufwand klein. Reine Optik, keine Auswirkung aufs Spiel.

## Idee

Im Teich der Versunkenen Furt schwimmt selten und unauffällig eine kleine gelbe Ente. Sie ist das Profilbild des Entwicklers, also ein kleiner Gruß an Leute, die genau hinschauen.

## Aussehen

- Runde, flauschige, hellgelbe Plüsch-Küken-Ente, fast kugelig, kleine schwarze Knopfaugen, kurzer orangefarbener Schnabel, winzige Stummelflügel.
- Auf dem Kopf ein schwarzer Filzhut (Fedora) mit dunklem Hutband, leicht schräg.
- In einem Flügel ein Küchenmesser mit rosa Griff und breiter, heller Klinge.
- Kein Namensschild, keine Katze, keine Dose, nur Ente, Hut und Messer.
- Modell mit `figureKit` (`blob`, `lathe`, `limb`), Größe etwa wie ein kleiner Gegner. Vorschau nach `docs/vorschau/ente.png`.

## Verhalten

- Schwimmt langsam in kleinen Bögen auf der Wasserfläche der Furt (die Fläche, die in `src/surface.js` als Wasser gilt), wippt leicht auf und ab, kleine Wellenringe um sie herum.
- Dreht sich ab und zu zum Spieler um und hält dabei kurz das Messer hoch.
- Taucht nicht immer auf, z. B. mit 25 % Wahrscheinlichkeit pro Besuch der Furt, damit sie etwas Besonderes bleibt.
- Kommt der Spieler ans Ufer in ihre Nähe, macht sie ein kurzes „Quak“ und schwimmt ein Stück weg. Man kann sie nicht angreifen oder verletzen, Angriffe gehen durch sie hindurch.
- Optional: Erfolg „Die Ente mit dem Messer“ beim ersten Entdecken, wenn Aufgabe 26 (Erfolge) fertig ist, als geheimer Erfolg.
- „Reduzierte Bewegung“: kein Wippen, nur langsames Schwimmen.

## Fertig, wenn

Die Ente selten in der Furt schwimmt, wie beschrieben aussieht, auf den Spieler reagiert, nichts am Spiel verändert und Tests grün sind.
