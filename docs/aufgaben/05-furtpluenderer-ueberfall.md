# 5 · Furtplünderer bricht aus dem Boden

Empfohlen: mittleres Modell, Aufwand normal.

## Ist-Zustand

- Der Furtplünderer (`courierCaptain` in `src/data.js`, kind `stalker`, gezeichnet als Grashüpfer in `src/characters.js`) ist der erste Boss in der Versunkenen Furt.
- Er kämpft schon frei ohne Arena. Gespawnt wird er über `spawnCourier()` in `src/world.js`, beim Betreten der Furt und über die Spur zu Maras Karren.
- Ausgänge der Furt (`connect` in `data.js`): West zurück zur Mooswiese (y 0.55), Ost zum Schilfarchiv (y 1.8, schon an `boss:'ford-raider'` gebunden).

## Ziel: Überraschungs-Überfall

- Bis zum Auslöser ist der Boss **nicht sichtbar**.
- **Auslöser:** Der Spieler nähert sich auf der Straße dem Ostausgang zum Schilfarchiv. Etwa 10 Felder vor der Tür, also wenn er zum ersten Mal näher als ca. 10 an den Ostausgang kommt.
- **Auftritt:** Zwischen Spieler und Tür, etwa 4–5 Felder vor dem Ausgang auf der Straße, bricht der Grashüpfer aus dem Boden:
  - Der Boden bebt kurz (Kamerawackeln, Staub).
  - Ein Erdhügel wölbt sich auf, dann springt er mit Erdbrocken heraus und landet.
  - Kurzer Schrei bzw. Sound, danach Boss-Ankündigung und Kampfmusik (`openFight`).
  - Für die Erdhügel und Brocken kann man sich an `DepthArt.digger` (`burrow`) und `worm` (`emerge`) orientieren.
  - Während des Auftauchens etwa 1 s unverwundbar und ohne Angriff, damit es fair bleibt.
- **Türen zu, solange er lebt:**
  - Der Ostausgang zum Schilfarchiv und der Westausgang zurück zur Mooswiese sind gesperrt.
  - Sichtbar machen, zum Beispiel mit Dornen- oder Schilfranken bzw. einem Erdwall vor der Tür und dem Hinweis „Der Weg ist versperrt“ bei Annäherung.
  - Nach dem Sieg öffnen sich beide mit kurzer Animation und Sound.
  - Die Rast am Schrein bleibt erreichbar, weil der Schrein in der Furt selbst liegt.
- **Nach einem Tod:** Der Spieler wacht am Schrein auf. Der Boss wartet wieder unter der Erde und bricht beim nächsten Annähern erneut hervor. Der Überraschungs-Auftritt darf dann kürzer sein.
- Maras Warenballen bzw. die Karrenspur lösen den Boss nicht mehr aus. Die Belohnung dort bleibt.

## Daran denken

- Spielstand-Migration: Wer den Furtplünderer schon besiegt hat, sieht nichts davon.
- Der Spieltest-Agent muss damit umgehen: Er erkennt den Überfall, kämpft, rastet bei Bedarf am Schrein und weiß, dass die Türen erst nach dem Sieg aufgehen.
- „Reduzierte Bewegung“: kein Kamerawackeln.

## Fertig, wenn

Man in der Furt ahnungslos Richtung Schilfarchiv läuft, der Grashüpfer vor der Tür aus dem Boden bricht, beide Türen bis zum Sieg zu sind und der Agent den Kampf schafft.

## Abnahme

Im Browser geprüft wurden der Auslöser auf der Straße, beide kollidierenden Dornensperren, die sichere Auftauchphase, die Rast während des Überfalls, der Neustart am Furt-Schrein nach einem Tod und der offene Weg nach dem Sieg. Alte Spielstände mit besiegtem Furtplünderer lösen den Überfall nicht erneut aus. Die Karrenspur bleibt untersuchbar, und Maras Warenballen bleiben nach dem Sieg abholbar. Bei reduzierter Bewegung bleibt die Kamera ruhig.

Der Spieltest-Agent hat den Überfall vom Spielstart aus ausgelöst, den Boss besiegt und ist weiter ins Schilfarchiv gelaufen. Mit leerem Heiltrankvorrat und niedrigem Leben wählte er im gezielten Browserfall den Rückzug zum Furt-Schrein.
