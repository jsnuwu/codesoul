# 9 · Die Tiefe als echte Höhle: Steinwände und Würmer aus den Wänden

**Status: erledigt (f32908c)**

Empfohlen: großes Modell, Aufwand normal. Pro Gebiet der Tiefe ein Commit. Danach die Bossmessung (Aufgabe 7) für die Tiefe kurz wiederholen.

## Ziel

Die vier Gebiete der Tiefe (Wurzelstollen, Pilzgrotte, Knochengrube, Madenhort) sollen sich wie eine enge, bedrohliche Höhle anfühlen, deutlich „höllischer“ als jetzt.

## Umsetzen

- **Überall Steinwände:**
  - Jedes Gebiet ist von Felswänden umschlossen und bekommt auch innen Felsen, Engstellen, Nischen und Gänge statt einer offenen Fläche.
  - Die Wände werden als echte Hindernisse in `world.blocked` eingetragen und so gezeichnet, dass sie hoch und massiv wirken: geschichteter Fels, Risse, Kanten mit leichtem Lichtschimmer.
- **Boden aus Stein:** Steinplatten, Geröll und Spalten statt Wiesen- oder Erdboden. Dazu Pfützen, Tropfsteine (`stalagmite`), Knochen (`bonePile`) und Wurzeln, je nach Gebiet.
- **Licht:**
  - Dunkler als jetzt, Licht nur von Leuchtpilzen, Kristallen, Laternen und glühenden Rissen.
  - Je tiefer, desto mehr Rot und Glut im Gestein, im Madenhort am stärksten.
  - Der Hintergrund `caveSky` passt dazu.
- **Würmer kriechen aus den Wänden:**
  - Höhlenwürmer (`DepthArt.worm`) brechen in regelmäßigen Abständen aus Löchern in den Felswänden. Jedes Mal bröckeln Steine und Staub.
  - Sie kriechen auf den Spieler zu, greifen an und ziehen sich wieder in die Wand zurück oder bleiben als Gegner.
  - Wandlöcher sichtbar machen: dunkle Öffnungen mit Schleimrand.
  - Nicht endlos spawnen: begrenzte Zahl pro Gebiet bzw. Abklingzeit, damit der Agent und der Spieler nicht überrannt werden.
- Wege, Ausgänge, Rastschreine und der Wurzelaufzug bleiben gut erreichbar. Die Wände dürfen nichts blockieren, was gebraucht wird.
- Am Handy flüssig bleiben, also Wände als statische Teile zeichnen bzw. zwischenspeichern.

## Fertig, wenn

Alle vier Gebiete von Steinwänden umschlossen und gegliedert sind, Würmer sichtbar aus den Wänden kommen, alles begehbar bleibt und der Agent die Tiefe weiterhin durchspielt.
