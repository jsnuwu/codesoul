# 20 · Mooswiese umbauen: ruhiger Start, weniger Kisten, zufälliger Kisteninhalt

Empfohlen: großes Modell, Aufwand normal. Gehört in Phase B, weil sich Aufbau und Balance am Anfang ändern.

## Ist-Zustand

- Start bei (-2, 2). Gegner werden ab 8,5 Feldern aufmerksam, die ersten Käfer stehen nur 5–6 Felder entfernt und greifen sofort an.
- Vier Kisten mit festem Inhalt (Axt, Fokus, Gewebe-Rüstung, Kapuze), alles in den ersten Minuten.
- Kisteninhalt ist überall fest in `areas[...].treasure[].loot` (`src/config/data.js`) eingetragen.

## Umsetzen

**Aufbau der Mooswiese als Weg von West nach Ost:**
1. **Ruhige Lichtung im Westen** mit Schrein und Lagerfeuer als Startpunkt. Im Umkreis von etwa 8 Feldern kein Gegner, auch keiner, der hineinläuft. Keine Tutorial-Hinweise oder Schilder.
2. **Erster Kampf allein:** ein einzelner, schwacher Käfer gut sichtbar auf dem Weg.
3. **Kleine Gruppe:** zwei Käfer und eine Milbe weiter östlich an einer Engstelle am Hügel.
4. **Vor dem Ausgang:** Schleicher im hohen Gras.
5. Die Spinne verschwindet aus der Mooswiese oder wandert in die Furt.

**Nur noch zwei Kisten:**
- Eine Kiste an der Lichtung.
- Eine versteckte Kiste abseits vom Weg als Belohnung fürs Erkunden.
- Die bisherigen festen Gegenstände (Axt, Fokus, Gewebe, Kapuze) wandern in die Zufallstabellen, in die Furt oder zum Händler.

**Zufälliger Kisteninhalt (für alle Gebiete):**
- Jedes Gebiet bekommt eine Beutetabelle mit Gewichtung: Taler, Splitter, Heiltränke, Material und seltener Waffen oder Rüstungsteile, passend zur Stufe des Gebiets. `areaWeaponCaps` gilt weiter.
- Gewürfelt wird beim ersten Öffnen. Danach ist die Kiste leer wie bisher (`collected`, `claimedLoot`).
- Feste Belohnungen bleiben fest, wo sie für den Fortschritt wichtig sind: Talentpunkte (`sigil`), Quest- und Bossbeute, versiegelte Kisten mit `requiresBoss`, Rüstungen von Bossen.
- Spielstand-Migration: Alte Spielstände mit schon geöffneten Kisten bleiben gültig.

**Mitziehen:**
- Spieltest-Agent, Smoke-Test und `scripts/gameplay.test.mjs` an den neuen Start und die neuen Kisten anpassen.
- Weil man schwächer in der Furt ankommt, kurz prüfen, ob der Furtplünderer noch im Ziel aus `BALANCING.md` liegt.

## Fertig, wenn

Man auf der Lichtung startet, ohne angegriffen zu werden, die Mooswiese von ruhig über Einzelgegner zur Gruppe ansteigt, nur zwei Kisten da sind, Kisten zufällige Beute geben und Tests und Spieltest grün sind.
