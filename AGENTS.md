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

Vorschaubilder aller Modelle liegen in [docs/vorschau](docs/vorschau).

### [src/wearables.js](src/wearables.js) · Vorschau: [huete-und-umhaenge.png](docs/vorschau/huete-und-umhaenge.png)
- `capeLooks`: wanderer, royal, starry. `hatLooks`: feather, wizard, tricorn.
- `drawCape(kit, id, pose)`, `drawHat(kit, id, pose)`.
- `characters.js` zeichnet beides schon am Spieler, sobald `profile.wardrobe = {hat, cape}` gesetzt ist, inklusive Wehen beim Laufen, Sprinten und Schlagen.

### [src/shop-art.js](src/shop-art.js) · Vorschau: [shop-modelle.png](docs/vorschau/shop-modelle.png), [hut-und-umhangladen.png](docs/vorschau/hut-und-umhangladen.png), [dorfbewohner.png](docs/vorschau/dorfbewohner.png), [symbole.png](docs/vorschau/symbole.png)
- `ShopArt`:
  - fortuneTeller, cartographer, bankCounter, scratchKiosk, travelWagon
  - trophyStand(kind: bell, fang, horn, mask, crown, helm, eye), droppedCoins
- `hatShop` (Hutmacher-Stand), `capeShop` (Schneider-Stand mit Puppen).
- `villager(spot, {turn, kind, seed, step})` mit Laufanimation. kind: farmer, maid, elder, merchant, guard, drunk, bard.
- `chicken(spot, {turn, seed})`.
- `heldItem(kit, hand, kind, lift)` für espresso, schnaps, whisky, absinth, cigar, dazu `heldSmoke`.
- `throwingKnife`, `fireBomb` (explode 0–1), `elementArrow` (fire, frost).
- `drawShopIcon(ctx, x, y, size, id)` und `shopIconIds` für Inventar und Läden.

### [src/depth-art.js](src/depth-art.js) – Das Loch und die Tiefe · Vorschau: [loch-eingang.png](docs/vorschau/loch-eingang.png), [loch-ablauf.png](docs/vorschau/loch-ablauf.png), [tiefe-gegner-und-props.png](docs/vorschau/tiefe-gegner-und-props.png), [tiefe-boss-und-begleiter.png](docs/vorschau/tiefe-boss-und-begleiter.png), [beschwoerer-set.png](docs/vorschau/beschwoerer-set.png)
- `DepthArt`:
  - `holeEntrance(spot, {radius, locked, seed})`: zerklüftetes Erdloch mit grauem Felsrand, Rissen, Erdring, Kieseln und dichtem Gras ringsum, violetter Schimmer, wenn benutzbar. Dieselbe Zeichnung (`drawHole`) steckt im Live-Bild der Sequenz.
  - `holeIntro(ctx, width, height, t, {paintScene})`: komplette Sequenz über t = 0–3.2 s. Bild im Bild mit Text „Loch“ (0–1.15), Tritt und Zoom ins Loch (1.15–1.6), Fall durch den Schacht (1.6–2.9), Staubblitz bei der Landung. `paintScene(ctx, radius)` zeichnet das echte Live-Bild der Wiese in den Kreis. Ohne den Parameter wird ein gemaltes Ersatzbild genutzt.
  - `caveSky(ctx, width, height, {depth: 0–3})`: Höhlenhintergrund statt Himmel und Auge, mit Stalaktiten, Leuchtpunkten, Tropfen, Staub und Nebel. Farbstimmung je Gebiet: 0 Wurzelstollen, 1 Pilzgrotte, 2 Knochengrube, 3 Madenhort.
  - Props: `stalagmite`, `glowShrooms({spore})`, `bonePile`, `rootLift({lift 0–1})` (Wurzelaufzug).
  - Gegner:
    - `digger({burrow 0–1, pose})`: Gräber
    - `sporeling({puff 0–1})`: Pilzling mit Sporenwolke
    - `batSwarm({count})`: Fledermäuse
    - `boneCrawler({collapse 0–1})`: Knochenkriecher, zerfällt und setzt sich wieder zusammen
    - `worm({emerge 0–1, bite 0–1})`: Höhlenwurm. emerge > 0 steigt aus dem Boden mit Erdring und Zahnmaul, emerge 0 kriecht über den Boden.
  - Boss: `grubMother({pose, phase2, spit 0–1, tear 0–1, half, size})`, die Madenmutter: eine riesige Made mit Ringsegmenten, Stummelbeinen, Schleim und rundem Zahnmaul. Bei spit bäumt sich der Kopf auf und das Maul öffnet sich. Phase 2 rötlich. `tear` schnürt die Mitte mit roter Wunde ein (Teilungsanimation), `half: true` zeichnet eine Hälfte mit Wundstumpf am Ende. Vorschau: [madenmutter-teilung.png](docs/vorschau/madenmutter-teilung.png)
  - `maggot({step, flying 0–1})`: kleine Made, die die Madenmutter ausspuckt (flying während des Flugs) und die danach selbst angreift.
  - Begleiter: `wisp({size, color})` (Irrlicht), `boneHound({pose: 'run'})` (Knochenhund).
- `drawSummonerRobe`, `drawSummonerHood`: Rüstungsoptik des Beschwörer-Sets.
- Schon angeschlossen:
  - `characters.js` zeichnet Robe und Kapuze, sobald `armor.body === 'summonerRobe'` bzw. `armor.head === 'summonerHood'`. Fehlt nur der Eintrag in `armorItems` (data.js). Bei `colors` dunkles Violett angeben, damit der Rückenumhang passt.
  - `renderer.js` zeichnet statt Himmel und Auge `caveSky`, sobald das Gebiet `depth: true` hat (Stimmung über `depthLevel`). Die Bodenmarken des Auges entfallen dort.

### [docs/weltkarte-neu.png](docs/weltkarte-neu.png)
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
- Modelle und Sequenz sind fertig in [src/depth-art.js](src/depth-art.js), siehe oben. Diese verwenden und das Gameplay dazu umsetzen.
- Das Live-Bild über `holeIntro(..., {paintScene})` aus der echten Szene rund um das Loch rendern.
- **Unterwelt „Die Tiefe“:** eigene Ebene mit 4 Gebieten, linear. Alle Gebiete bekommen `depth: true` und `depthLevel` 0–3, damit kein Auge im Hintergrund erscheint, sondern Höhlenstimmung (dunkler, Licht nur von Pilzen, Laternen und Kristallen):
  1. Wurzelstollen
  2. Pilzgrotte mit leuchtenden Pilzen als Lichtquelle
  3. Knochengrube
  4. Madenhort mit Boss
- **Eigene Gegner, nur dort:**
  - Höhlenwürmer (brechen aus dem Boden, beißen und tauchen wieder ab, kriechen auch offen herum)
  - Gräber (taucht in den Boden ab und springt unter dem Spieler hoch)
  - Pilzling (Sporenwolke, verlangsamt)
  - Höhlenfledermäuse (Schwarm)
  - Knochenkriecher (zerfällt und setzt sich wieder zusammen, wenn man ihn nicht schnell erledigt)
- **Boss „Die Madenmutter“:**
  - Eine riesige Made (grubMother).
  - Spuckt kleine Maden (maggot), die landen und den Spieler selbst angreifen. In Phase 2 spuckt sie mehr und öfter, ist rötlich und walzt sich nach vorne.
  - Bei halbem Leben teilt sie sich: Die Mitte reißt auf (tear 0 → 1 über ca. 1,2 s, kurz unverwundbar), dann werden daraus zwei Hälften (`half: true`, size ca. 1.35).
  - Die Hälften sind kleiner, aber deutlich schneller (ca. 1,6-fache Laufgeschwindigkeit, kürzere Pausen), haben je die Hälfte des Restlebens, spucken weiter Maden und greifen von zwei Seiten an.
  - Der Kampf ist gewonnen, wenn beide Hälften tot sind. Die Robe droppt bei der zweiten.
  - Droppt garantiert die „Beschwörerrobe“.
- **Beschwörer-Set aus 2 Teilen:**
  - Beschwörerrobe (Körper): garantierter Drop von der Madenmutter.
  - Beschwörerkapuze (Kopf): nur beim Händler in Kesselstadt kaufbar, sehr teuer (Richtwert 2500 Taler, in BALANCING.md festlegen). Erscheint im Sortiment erst, wenn die Madenmutter besiegt ist.
  - Set-Bonus mit beiden Teilen: „Beschwörer: +2 Begleiter“, ein Irrlicht (Fernangriff) und ein Knochenhund (Nahkampf), zusätzlich zum Kohlenfuchs. Sie respawnen nach dem Tod an der nächsten Rast.
  - Einzeln haben die Teile nur normale Rüstungswerte.
- Rückweg: Wurzelaufzug am Ende von Gebiet 4 zurück zum Loch, danach Abkürzung zwischen Loch und Gebiet 4.
- Fundstufe der Tiefe etwa wie Akt 2. Werte in BALANCING.md.
- Playtest-Bot findet das Loch, spielt die Tiefe durch, besiegt die Madenmutter, kauft die Kapuze und rüstet das Set aus.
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
- Modelle für das Loch und die Tiefe (depth-art.js).

## Neu hinzugekommen

Neue Wünsche und vorbereitete Bausteine werden hier mit Datum eingetragen und danach oben unter „Offen“ einsortiert.

- 2026-12-17: Madenmutter teilt sich bei halbem Leben in zwei kleinere, schnellere Hälften (Modell mit tear/half fertig).
- 2026-12-17: Loch detaillierter (zerklüftet mit Wiese), Höhlenwürmer neu, Boss ist jetzt die Madenmutter (riesige Made, spuckt kleine Maden, die angreifen) statt des Hirten.
- 2026-12-17: Modelle für das Loch fertig (depth-art.js): Loch, Fall-Sequenz, Höhlenhintergrund ohne Auge, 4 Gegner, Hirte, Irrlicht, Knochenhund, Beschwörer-Set. Vorschaubilder in docs/vorschau.
- 2026-12-17: Das Loch – geheime Unterwelt mit 4 Gebieten, Madenmutter, Beschwörer-Set (Robe vom Boss, Kapuze teuer beim Händler, +2 Begleiter).
- 2026-12-17: Hüte und Umhänge (wearables.js), Hut- und Umhangladen, Dorfbewohner, Shop-Waren, neue Weltkarte.
