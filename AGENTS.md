# Codesoul – Arbeitsstand und offene Aufgaben

Diese Datei ist die verbindliche Aufgabenliste. Vor jeder Arbeit lesen, danach aktualisieren:
erledigte Punkte nach „Erledigt" verschieben (mit Commit-Kurzhash), neue Erkenntnisse ergänzen.

## Regeln im Repo

- Keine Hinweise auf genutzte Assistenten oder Werkzeuge im Repo: nicht in Commits, Kommentaren, Dateien oder Ordnernamen.
- Keine „Co-Authored-By"-Zeilen, keine Punkt-Ordner von Werkzeugen.
- Commits nur als Jason Bay (`156311473+jsnuwu@users.noreply.github.com`).
- Keine Kommentare in neuem Code.
- Keine geschützten Figuren oder Marken nachbauen.
- Direkt auf `main` arbeiten und pushen.
- Render baut mit `npm ci && npm run build` nach `dist`.

## Vorbereitete Bausteine (nutzen, nicht neu bauen)

### src/wearables.js
- `capeLooks`: wanderer, royal, starry. `hatLooks`: feather, wizard, tricorn.
- `drawCape(kit, id, pose)`, `drawHat(kit, id, pose)`.
- `characters.js` zeichnet beides schon am Spieler, sobald `profile.wardrobe = {hat, cape}` gesetzt ist, inklusive Wehen beim Laufen, Sprinten und Schlagen.

### src/shop-art.js
- `ShopArt`:
  - fortuneTeller, cartographer, bankCounter, scratchKiosk, travelWagon
  - trophyStand(kind: bell, fang, horn, mask, crown, helm, eye), droppedCoins
- `hatShop` (Hutmacher-Stand), `capeShop` (Schneider-Stand mit Puppen).
- `villager(spot, {turn, kind, seed, step})` mit Laufanimation. kind: farmer, maid, elder, merchant, guard, drunk, bard.
- `chicken(spot, {turn, seed})`.
- `heldItem(kit, hand, kind, lift)` für espresso, schnaps, whisky, absinth, cigar, dazu `heldSmoke`.
- `throwingKnife`, `fireBomb` (explode 0–1), `elementArrow` (fire, frost).
- `drawShopIcon(ctx, x, y, size, id)` und `shopIconIds` für Inventar und Läden.

### docs/weltkarte-neu.png
Der neue Gebietsaufbau.

## Offen (in dieser Reihenfolge)

### 1. Neuer Gebietsaufbau nach docs/weltkarte-neu.png
- Akt 1 linear nach Osten: Mooswiese -> Versunkene Furt -> Schilfarchiv -> Wurzelgewölbe -> Kesselstadt. Pro Gebiet nur ein Ausgang nach vorne plus der Weg zurück.
- Kesselstadt kommt erst nach diesen drei Bossen. Sie ist der Hub mit Händler, Schmied, Hutmacher, Schneider, Bank, Kartograf, Wagen und der Casino-Tür.
- Akt 2, drei Äste in beliebiger Reihenfolge:
  - Nord: Zisterne -> Alter Schleusengang (Seeschlange)
  - Ost: Aschenwacht -> Schlackenkamm (Glockengießer)
  - Süd: Polarlichtbecken (Reifschwinge) -> Nebelklamm (Der Tod)
- Finale: Tor von Kesselstadt, das nach 3 Bossen aus Akt 2 öffnet -> Spinnenhain -> Schrein des Auges -> Herzkammer (Endboss).
- Abkürzungen zurück nach Kesselstadt vom Ende von Nord-, Ost- und Süd-Ast.
- Jeder Ausgang zeigt in die Himmelsrichtung seines Ziels und hat genau ein Ziel.
- Fundstufen, Händlersortiment und Schmiedefreischaltung an die neue Reihenfolge anpassen.
- Spielstand-Migration: Freigeschaltete Abkürzungen und besiegte Bosse bleiben erhalten.

### 2. Bosszeiten auf Zielwert bringen
- Kampagnenlauf messen, Kampfdauer pro Boss im Bericht ausgeben.
- Leben, Haltung, Schaden und Muster anpassen, bis die Zielzeiten aus BALANCING.md erreicht werden.

### 3. Mehr Gründe, Taler auszugeben
- Bar im Casino:
  - Espresso (Ausdauer-Regeneration), Schnaps (Schaden, leichtes Torkeln), Whisky (Haltung), Absinth (Mana-Regeneration, grünliche Verzerrung), Zigarre (langsame Lebensregeneration).
  - Jeweils 60–120 s, nur ein Bar-Buff gleichzeitig, Trinkanimation mit heldItem.
- Casino:
  - Losbude mit Rubbellosen (scratchKiosk).
  - Wahrsagerin, die die Schwäche des nächsten Bosses oder ein Gebietsgeheimnis verrät (fortuneTeller).
- Händler: Wurfmesser, Brandbomben, Waffenöle (Gift, Frost, Feuer, Licht), Feuer- und Frostpfeile, Futter für den Kohlenfuchs.
- Schmied: Wetzstein (+8 % Schaden bis zur nächsten Rast), Rüstung färben in den sechs Farben.
- Kesselstadt:
  - Kartograf (cartographer)
  - Wagenfahrt als Schnellreise (travelWagon)
  - Talente zurücksetzen und Inventarplätze, mit steigendem Preis
  - Trophäenzimmer (trophyStand)
- Taler beim Tod:
  - Sie fallen am Todesort zu Boden (droppedCoins).
  - Erneut sterben, bevor man sie aufgesammelt hat, heißt sie verlieren.
- Bank (bankCounter): Eingezahlte Taler sind beim Tod sicher, 5 % Gebühr.
- Preise in BALANCING.md, passend zu den Taler-Einnahmen pro Abschnitt.

### 4. Hüte und Umhänge für den Spieler (nur diese beiden Kategorien)
- Zwei eigene Läden in Kesselstadt:
  - Hutmacher (ShopArt.hatShop) verkauft die 3 Hüte.
  - Schneider (ShopArt.capeShop) verkauft die 3 Umhänge.
- Preise in BALANCING.md als Taler-Sink, z. B. 150 / 400 / 900.
- Im Inventar ein eigener Reiter „Garderobe" mit zwei Plätzen, Hut und Umhang, beide auch leer wählbar.
- Rein optisch, keine Werte.
- Symbole: hatFeather, hatWizard, hatTricorn, capeWanderer, capeRoyal, capeStarry über drawShopIcon.
- Rüstungsvorschau (previewArmor) zeigt Hut und Umhang mit.
- Spielstand-Migration: `wardrobe {hat:null, cape:null}`, gekaufte Teile in `wardrobeOwned`.

### 5. Mehr Leben im Dorf
- Kesselstadt (und etwas weniger in der Mooswiese) mit 8–14 herumlaufenden Bewohnern (villager in allen kinds), dazu ein paar Hühner (chicken).
- Verhalten:
  - Sie laufen zufällig zwischen Wegpunkten, bleiben stehen, drehen sich und weichen Spieler und Gebäuden aus, ohne Kollision mit dem Spieler.
  - Der Betrunkene torkelt vor dem Casino, die Wache patrouilliert, der Barde steht am Platz.
  - Ab und zu kurze Sprechblasen, z. B. „Schönes Wetter heute.“ oder „Hast du die Glocke gehört?“.
- Nur im sichtbaren Bereich animieren. Bei „reduzierter Bewegung“ stehen sie still.

### 6. PixiJS-Umstellung fertig machen
- Statische Modelle (Bäume, Häuser, Props, Casino, sitzende NPCs, Shop-Modelle) als Texturen.
- Danach animierte Figuren, Gegner, Bosse und Dorfbewohner. Hut und Umhang des Spielers bleiben animiert.
- Aussehen beibehalten, Canvas2D-Fallback behalten. FPS vorher und nachher im Commit nennen.

### 7. Das Loch (geheime Unterwelt)
- **Eingang:**
  - Ein kleines, unscheinbares Erdloch versteckt im hohen Gras der Mooswiese. Es lässt sich erst benutzen, wenn der Wurzelwächter besiegt ist, vorher steht „Zu eng“.
  - Interaktion zeigt ein kleines Live-Bild (Bild im Bild) der Wiese ringsum mit dem Loch in der Mitte, Text „Loch“.
  - Kurz darauf zoomt die Kamera ins Loch, als würde man hineingetreten (kurzer Ruck von hinten).
  - Dann der Fall: dunkler Schacht, Erdbrocken und Wurzeln fliegen nach oben, harte Landung mit Staub.
- **Unterwelt „Die Tiefe“:** eigene Ebene mit 4 Gebieten, linear:
  1. Wurzelstollen
  2. Pilzgrotte mit leuchtenden Pilzen als Lichtquelle
  3. Knochengrube
  4. Hallen des Hirten mit Boss
- **Eigene Gegner, nur dort:**
  - Gräber (taucht in den Boden ab und springt unter dem Spieler hoch)
  - Pilzling (Sporenwolke, verlangsamt)
  - Höhlenfledermäuse (Schwarm)
  - Knochenkriecher (zerfällt und setzt sich wieder zusammen, wenn man ihn nicht schnell erledigt)
- **Boss „Der Hirte der Tiefe“:**
  - Beschwört selbst Diener, Phase 2 mit mehr Dienern.
  - Droppt garantiert die „Beschwörerrobe“.
- **Beschwörer-Set aus 2 Teilen:**
  - Beschwörerrobe (Körper): garantierter Drop vom Hirten der Tiefe.
  - Beschwörerkapuze (Kopf): nur beim Händler in Kesselstadt kaufbar, sehr teuer (Richtwert 2500 Taler, in BALANCING.md festlegen). Erscheint im Sortiment erst, wenn der Hirte besiegt ist.
  - Set-Bonus mit beiden Teilen: „Beschwörer: +2 Begleiter“, ein Irrlicht (Fernangriff) und ein Knochenhund (Nahkampf), zusätzlich zum Kohlenfuchs. Sie respawnen nach dem Tod an der nächsten Rast.
  - Einzeln haben die Teile nur normale Rüstungswerte.
- Rückweg: Wurzelaufzug am Ende von Gebiet 4 zurück zum Loch, danach Abkürzung zwischen Loch und Gebiet 4.
- Fundstufe der Tiefe etwa wie Akt 2. Werte in BALANCING.md.
- Playtest-Bot findet das Loch, spielt die Tiefe durch, besiegt den Hirten, kauft die Kapuze und rüstet das Set aus.
- Spielstand-Migration: neue Gebiete, Boss-Status, beide Set-Teile.

## Absicherung bei jeder Änderung

- Playtest-Bot:
  - Er muss den aktuellen Aufbau verstehen und das ganze Spiel inklusive Endphase durchspielen.
  - Er nutzt Bar-Buffs, kauft beim Händler, nutzt die Bank und sammelt verlorene Taler ein.
  - Er kauft einmal einen Hut und einen Umhang und rüstet sie aus.
  - Die Dorfbewohner dürfen ihn nicht blockieren.
- Spielstand-Migration für jede neue Speicherstruktur.
- Smoke-Test, GitHub-Prüfung und der nächtliche Playtest müssen grün bleiben.
- Am Handy flüssig, auch mit vielen Dorfbewohnern. „Reduzierte Bewegung“ respektieren.

## Erledigt

- Progression, Beute-Obergrenzen, Schmied mit Materialien, Mana-Leiste und Manatränke.
- Bögen mit Pfeilen, Haltung und Taumeln, Inventar mit 12 Plätzen (Doppelte werden zu Talern und Splittern).
- Koloss-Hände als Angriffe, Aschenwacht, teilweise Pixi (Boden, Teppich, Schatten, Licht, Nebel, Zeichenebene).
- Bosse rund 30 % mehr Leben und höhere Haltung (901a85b).
- Sense des Todes heilt an Bossen nicht.
- Modelle für Shop-Waren, Dorfbewohner, Hüte, Umhänge und Läden (356f298, f71d7c6, 6a210b9).

## Neu hinzugekommen

Neue Wünsche und vorbereitete Bausteine werden hier mit Datum eingetragen und danach oben unter „Offen“ einsortiert.

- 2026-12-17: Das Loch – geheime Unterwelt mit 4 Gebieten, Hirte der Tiefe, Beschwörer-Set (Robe vom Boss, Kapuze teuer beim Händler, +2 Begleiter).
- 2026-12-17: Hüte und Umhänge (wearables.js), Hut- und Umhangladen, Dorfbewohner, Shop-Waren, neue Weltkarte.
