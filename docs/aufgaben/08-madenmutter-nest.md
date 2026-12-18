# 8 · Madenmutter schläft im Nest, Hälften stoßen sich ab

**Status: erledigt (4f96a26)**

Empfohlen: mittleres Modell, Aufwand normal. Danach die Bossmessung (Aufgabe 7) für die Madenmutter kurz wiederholen.

## Nest und Schlaf

- Die Madenmutter liegt im Madenhort schlafend in einem **Nest**: eine Mulde aus Erde, Schleimfäden, Knochen und alten Hüllen, ringsum ein paar Eier bzw. Kokons.
- Schlafen:
  - eingerollt (`grubMother` hat schon `coil`)
  - langsames, tiefes Atmen, bei dem der Körper sich hebt und senkt
  - ab und zu ein Zucken
  - kleine Maden kriechen über sie und den Nestrand
  - optional leises Schnarchen bzw. Blubbern und schwebende „z“-Blasen aus Schleim
- **Aufwachen**, wenn der Spieler nahe kommt (etwa 7 Felder) oder sie trifft:
  1. Sie zuckt, rollt sich auf und hebt den Kopf.
  2. Sie reißt das Maul auf und spuckt die ersten Maden.
  3. Danach beginnt der Kampf.
  - Das ersetzt bzw. erweitert ihren bisherigen Auftritt aus Aufgabe 12.
- Nach einem Tod liegt sie wieder schlafend im Nest. Beim nächsten Mal wacht sie schneller auf.
- Das Nest-Modell in `src/depth-art.js` ergänzen (`grubNest`) und ein Vorschaubild nach `docs/vorschau/madenmutter-nest.png` legen.

## Phase 2: Hälften dürfen nicht ineinander laufen

- Nach der Teilung können die beiden Hälften aktuell übereinander bzw. ineinander laufen.
- Die beiden Hälften bekommen eine gegenseitige Kollision. Sie halten Abstand nach ihrem Körperradius und schieben sich weich auseinander, statt zu überlappen.
- Das gilt auch beim Teilen selbst: Die Startpunkte dürfen sich nicht überschneiden.
- Sie sollen bewusst von zwei Seiten kommen, also nicht beide denselben Weg nehmen.
- Gegen die kleinen Maden gilt das nicht. Die dürfen um sie herumwuseln.

## Fertig, wenn

Sie sichtbar schlafend im Nest liegt, beim Annähern aufwacht, die Hälften in Phase 2 nie überlappen, der Agent den Kampf schafft und die Messung aktualisiert ist.
