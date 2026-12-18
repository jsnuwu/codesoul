# 11 · Neue Schlaganimationen für den Spieler

**Status: erledigt (8f32387)**

Empfohlen: großes Modell, Aufwand normal. In 2–3 Sitzungen, je Waffengruppe ein Commit.

## Ist-Zustand

- Jeder Waffentyp hat genau eine Pose mit wenigen Zahlen (`attackPoses` in `src/weapon-models.js`: draw, sweep, pull, reach, lift, drop, twist).
- `weaponAttackPose(weapon, remaining)` berechnet daraus nur Ausholen, Zuschlagen und Zurückgehen.
- Gezeichnet wird in `src/characters.js` (`clothPose`, `swingSide`, `drawWeapon`). `combat.swingSide` wechselt nur die Seite.
- Ergebnis: Alle Schläge sehen gleich und steif aus. Der Körper macht kaum mit, es gibt keine Kombo-Abfolge.

## Ziel

Schläge sollen wuchtig, lesbar und abwechslungsreich wirken, im Stil moderner Action-RPGs. Die Treffer-Zeitpunkte und Reichweiten aus `data.js` (`duration`, `impact`, `reach`, `arc`) bleiben gleich, damit das Balancing nicht kippt.

## Umsetzen

- **Kombo-Ketten** pro Waffentyp mit 3 Schlägen, die sich erkennbar unterscheiden. Nach einer kurzen Pause beginnt die Kette von vorn.
  - Schwert: Schräghieb von rechts oben → Rückhand von links → Stich oder Drehhieb als Abschluss.
  - Großschwert und Axt: Überkopfschlag von oben → flacher Rundumschlag → Aufwärtshieb mit Gewicht.
  - Speer: schneller Stoß → Doppelstoß → weiter Schwung mit dem Schaft.
  - Sense: weiter Bogen → umgekehrter Bogen → Drehung um die eigene Achse.
  - Bogen: Spannen mit Zurücklehnen, Loslassen mit Rückstoß, Pfeil aus dem Köcher nachziehen.
- **Ganzkörper statt nur Arm:**
  - Hüfte und Schultern drehen gegeneinander, das Gewicht verlagert sich auf das vordere Bein.
  - Ausfallschritt beim Zuschlagen, leichtes Nachfedern danach.
  - Der freie Arm gleicht aus.
- **Anticipation und Follow-through:**
  - Kurzes, deutliches Ausholen.
  - Sehr schneller Schlag.
  - Die Waffe schwingt über den Trefferpunkt hinaus und kommt sauber in die Grundhaltung zurück.
- **Waffenspur:** Ein dünner, kurz sichtbarer Bogen entlang der Klingenspitze (Farbe der Waffe bzw. ihres Öls), passend zum jeweiligen Kombo-Schlag.
- **Schwere Waffen** wirken schwerer: längeres Ausholen, mehr Körpereinsatz, kurzes Nachziehen.
- Hut und Umhang (`drawCape`, `drawHat`) schwingen mit. `drag` existiert dafür schon.
- Ausweichrolle und Haltungsbruch-Finisher bekommen eine eigene kurze Animation, falls noch nicht vorhanden.
- „Reduzierte Bewegung“: Waffenspur aus, Körperdrehung reduziert.

## Technisch

- `attackPoses` zu Keyframe-Folgen pro Kombo-Schritt erweitern, zum Beispiel `{t, angle, front, lift, twist, hip, step}` mit Ease-Kurven, statt einer einzigen Pose.
- Kombo-Zähler in `combat.js` beim Angriff hochzählen und nach einer Pause zurücksetzen. Ihn an `weaponAttackPose` und `characters.js` weiterreichen.
- Die Trefferabfrage nicht verändern. Nur die Darstellung folgt dem Kombo-Schritt.
- Vorschaubilder der Schlüsselposen je Waffe nach `docs/vorschau/schlaege-<waffe>.png` legen.

## Fertig, wenn

- Jeder Waffentyp hat eine sichtbare 3er-Kombo mit Körpereinsatz und Waffenspur.
- Build und Tests sind grün, am Handy ohne Ruckler.
- Der Spieltest-Agent trifft genauso gut wie vorher, denn die Trefferzeitpunkte bleiben gleich.
