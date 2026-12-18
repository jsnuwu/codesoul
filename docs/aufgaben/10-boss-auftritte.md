# 10 · Eigene Auftritte für alle Bosse

Empfohlen: großes Modell, Aufwand normal. Pro Sitzung 2–3 Bosse, je ein Commit. Baut auf Aufgabe 5 auf, die den Furtplünderer schon so umsetzt.

## Problem

Wenn man in eine Arena kommt oder einem frei laufenden Boss begegnet, steht der Boss einfach da. Danach erscheint nur die Ankündigung (`showEncounter('arrival')` in `src/world.js`, bei Arenen in `updateArena`, bei freien Bossen über `openFight`).

## Ziel

Jeder Boss bekommt einen eigenen, zu ihm passenden Auftritt von 1,5–3 s. Keine zwei Auftritte sollen gleich aussehen.

Vor dem Auftritt macht der Boss etwas Eigenes (Leerlauf-Verhalten), damit er nicht starr herumsteht. Der Auftritt startet, sobald der Spieler die Arena betritt bzw. dem freien Boss nahe kommt. Während des Auftritts ist der Boss unverwundbar und greift nicht an. Danach kommen Ankündigung und Kampfmusik.

| Boss | Leerlauf vorher | Auftritt |
|---|---|---|
| Furtplünderer | unsichtbar unter der Erde | bricht aus dem Boden (siehe Aufgabe 5) |
| Schilfwache | kniet halb im Wasser, Schilf wiegt sich, nur der Kopfbusch schaut heraus | steigt aus dem Wasser, Schilfmantel richtet sich auf, Augen leuchten, Speer wird aus dem Schilf gezogen |
| Wurzelwächter | nicht da, nur ein Wurzelknäuel am Boden, das leicht pulsiert | Wurzeln schießen aus dem Boden und flechten sich zu seinem Körper zusammen, Erde rieselt ab |
| Glockengießer | hämmert mit dem Rücken zum Spieler an einer Glocke, Funken fliegen | dreht sich um, schlägt die Glocke einmal an, Druckwelle und Glockenton, dann die Kampfhaltung |
| Seeschlange | Wasser ruhig, nur Blasen und ein Schatten unter der Oberfläche | taucht mit großer Welle auf, richtet sich hoch auf, brüllt, Gischt fällt herab |
| Reifschwinge | schläft eingerollt auf dem Horst, Atemwolken | hebt den Kopf, entfaltet die Flügel, steigt kurz auf und landet mit Frostwelle |
| Der Tod | wird schon über das Grab gerufen | Hand bricht aus dem Grab, Nebel steigt auf, er zieht sich heraus und reißt die Sense hoch |
| Spinnenkönigin | nicht da, nur vereinzelt huschen winzige Spinnen über den Boden | hunderte kleine schwarze Spinnen strömen aus allen Ecken auf einen Fleck und bauen sie zusammen (siehe Aufgabe 6) |
| Madenmutter | liegt eingerollt im Madenhort, kleine Maden kriechen um sie herum | rollt sich auf, bäumt sich, reißt das Maul auf und spuckt die ersten Maden |
| Hüter des Auges (Endboss) | Koloss reglos, Augen geschlossen | Augen öffnen sich nacheinander, die Klammerhände packen die Bühnenkante, der Koloss zieht sich hoch, Beben |

## Regeln

- Kamera: kurzer Fokus oder Schwenk auf den Boss, danach zurück zum Spieler. Der Spieler kann sich während des Auftritts nicht bewegen, damit nichts ins Leere läuft, oder er ist unverwundbar.
- Beim zweiten und jedem weiteren Versuch (nach einem Tod) ist der Auftritt verkürzt (unter 1 s) oder wird per Taste übersprungen.
- „Reduzierte Bewegung“: kein Kamerawackeln und keine Schwenks, nur eine kurze Einblendung.
- Die Leerlauf-Animationen nur zeichnen, wenn der Boss sichtbar ist (Leistung am Handy).
- Bestehende Modelle erweitern statt neu bauen:
  - `src/foe-art.js`: reedWarden, bellFounder, seaSerpent, sluiceWarden
  - `src/bestiary.js` bzw. `drawHuntBoss`
  - `src/depth-art.js`: grubMother
  - `src/relic-art.js`: drawReaper
  - Koloss in `src/eye-finale.js`
  - Für Erde: `DepthArt.digger` (burrow) und `worm` (emerge)
- Der Spieltest-Agent wartet den Auftritt ab und greift nicht in die Unverwundbarkeit hinein.
- Vorschaubilder der Schlüsselmomente pro Boss nach `docs/vorschau/auftritt-<boss>.png`.

## Fertig, wenn

Jeder Boss hat einen eigenen Leerlauf und Auftritt, Wiederholungen sind kurz, Build und Tests sind grün und der Agent kommt weiter wie vorher.

## Abnahme

Alle zehn Auftritte wurden im Browser ausgelöst und erneut gestartet. Die ersten Auftritte dauern 1,55 bis 2,8 Sekunden. Wiederholungen dauern 0,78 bis 0,9 Sekunden. In der Herzkammer öffnet der Koloss erst die Augen, dann greifen die Klammerhände die Kante. Kamera und Kampfmusik gehen nach dem Auftritt in den normalen Kampf über.

### Vorschauen

| Boss | Bild |
|---|---|
| Furtplünderer | [Bodenausbruch](../vorschau/auftritt-ford-raider.png) |
| Schilfwache | [Aufrichten im Wasser](../vorschau/auftritt-archive-keeper.png) |
| Wurzelwächter | [Wurzelgeflecht](../vorschau/auftritt-root-watcher.png) |
| Glockengießer | [Glockenschlag](../vorschau/auftritt-founder.png) |
| Seeschlange | [Auftauchen](../vorschau/auftritt-sluice-warden.png) |
| Reifschwinge | [Flügelschlag](../vorschau/auftritt-frostwing.png) |
| Der Tod | [Auferstehen am Grab](../vorschau/auftritt-reaper.png) |
| Spinnenkönigin | [Körper aus dem Schwarm](../vorschau/auftritt-spider-queen.png) |
| Madenmutter | [Aufbäumen](../vorschau/auftritt-grub-mother.png) |
| Hüter des Auges | [Aufrichtung des Kolosses](../vorschau/auftritt-eye-keeper.png) |
