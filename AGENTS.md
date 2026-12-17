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

### [docs/weltkarte-neu.png](docs/weltkarte-neu.png)
Der neue Gebietsaufbau.

## Offen

### Spieltest-Agent heilt sich im Bosskampf kaum

- Letzter Bericht: 4 von 20 Gebieten, 2 von 7 Bossen. Die Bosse sind jetzt deutlich schwerer, das ist gewollt und bleibt so. Der Agent verliert aber vor allem, weil er sich kaum heilt.
- Vermutete Ursachen in src/playtest-policy.js (um Zeile 276–295):
  - Er trinkt nur, wenn kein `threat` vorliegt und entweder nichts gefährlich ist oder der Boss weiter als 2,65 weg ist und ein Konterfenster offen hat. Im Bosskampf ist fast immer etwas gefährlich, also trinkt er praktisch nie.
  - Die Schwelle ist absolut (`hpMax - 27` bzw. `- 41`), nicht relativ. Gegen Bosstreffer von 34–47 Schaden kommt sie zu spät.
  - Rückzug erst unter 50 % Leben, und nur einen Schritt vom Gegner weg. Schnelle Bosse holen ihn sofort ein.
  - Er kauft Heiltränke nur nach, wenn er weniger als 2 hat (Zeile 109).
- Gewünscht:
  - Heilen nach Prozent (z. B. unter 55 % im Bosskampf).
  - Gezielt in Erholungsphasen trinken, also nach einem Bossangriff in `recovery` oder per Ausweichrolle auf Abstand gehen und dann trinken.
  - Vor jedem Boss Heiltränke bis zum Limit auffüllen und Bar-Buffs nutzen.
  - Den Begleiter und die Rüstungs-Sets sinnvoll einsetzen.
- Messen: Tode pro Boss vorher und nachher im Bericht ausgeben. Ziel: Er schafft die Kampagne mit wenigen Toden, ohne dass die Bosse leichter gemacht werden.

### Dorfbewohner nur im Dorf

- Die Bewohner (src/village-life.js) sollen nur im Dorfkern von Kesselstadt zwischen den Häusern, am Marktplatz und vor den Läden herumlaufen, nicht quer über die ganze Karte.
- `townRoutes` auf den Bereich um `cityBuildings` begrenzen. Lange Routen an den Kartenrand und in Richtung der Ausgänge entfernen, z. B. bis y 11.9 oder x 11.3.
- Keine Bewohner mehr in der Mooswiese (`meadowRoutes` und die Wiesen-Hühner entfernen). Die Hühner bleiben im Dorf.
- Der Betrunkene bleibt vor dem Casino, die Wache patrouilliert nur am Dorfrand innerhalb des Dorfes.

### Loch verlegen: von der Mooswiese in die Aschenwacht

- Das Loch soll nicht im ersten Gebiet liegen, sondern später: im verlassenen Dorf der Aschenwacht (Ost-Ast, Akt 2), versteckt im Gras zwischen den Ruinen am Rand des Marktplatzes.
- `meadowHole` (data.js) samt Absprungpunkt und Bild im Bild in die Aschenwacht verschieben. Das Live-Bild zeigt dann die Umgebung dort statt der Wiese.
- Den Wurzelaufzug als Abkürzung (`meadow-lift`) ebenfalls in die Aschenwacht setzen. Der Rückweg aus der Tiefe endet dort.
- Die Sperre „Zu eng“ bis zum Wurzelwächter entfällt, weil die Aschenwacht ohnehin erst in Akt 2 erreichbar ist.
- Fundstufe der Tiefe bleibt etwa auf Akt-2-Niveau.
- Spielstand-Migration: Wer schon in der Tiefe war oder den Aufzug freigeschaltet hat, behält das.
- Den Spieltest-Agenten anpassen, damit er das Loch in der Aschenwacht findet.

### Bestätigte Fehler aus dem Browser-Test (17.12.)

- Behoben, im Browser noch einmal gegenprüfen:
  - Madenmutter-Hälften und gespuckte Maden landen nur noch innerhalb der Arena (`splitPoint` und `safeLanding` in depth-combat.js).
  - Brandbomben explodieren vor der Wand statt darin und treffen nur Gegner mit freier Linie (`openLine` in combat.js).
- Spieltest-Agent brach nach 3 Toden am Furtplünderer ab:
  - Der Furtplünderer hatte durch Faktor 2.55 × 1.9 rund 900 Leben gegen Startausrüstung. bossPacing ist jetzt auf life 1.3 und posture 260 gesenkt.
  - Der Agent bricht erst nach 6 Toden im selben Gebiet oder 15 insgesamt ab, mit „stuck“-Ereignis im Bericht.
  - Bei der nächsten Messung prüfen, ob 60–90 s erreicht werden, ohne dass der Agent mehr als zweimal stirbt.
- Der Lauf wurde wegen des Nutzungslimits abgebrochen. Die regulären Spielläufe danach erneut starten.

### Bosszeiten und vollständiger Playtest

- Die gezielte Kalibrierung ist eingebaut. Leben, Haltung, Angriffe und Konterfenster wurden angepasst (b8a8151, b06e2e3, 11d6123).
- Der letzte vollständige Lauf vor der Höhlen-Erweiterung erreichte nach sieben Pflichtbossen und zwei Toden den Epilog. Einzelne Kämpfe blieben unter den Zielzeiten aus BALANCING.md. Die nächste Messrunde und die vollständige Kampagnenprüfung des neuen Stands sind zurückgestellt.

### PixiJS-Umstellung

- Statische Modelle (Bäume, Häuser, Props, Casino, sitzende NPCs und Shop-Modelle) als Texturen.
- Danach animierte Figuren, Gegner, Bosse und Dorfbewohner. Hut und Umhang des Spielers bleiben animiert.
- Aussehen und Canvas2D-Fallback beibehalten. FPS vorher und nachher im Commit nennen.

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

- Trophäenzimmer in Kesselstadt mit Ausstellungsstücken aus besiegten Bossen. Mara verkauft Wurfmesser, Brandbomben, vier Waffenöle, Feuer- und Frostpfeile sowie Kohlenfuchsfutter. Preise stehen in BALANCING.md (b1b1fee).
- Hutmacher, Schneider, Garderobe und Vorschau für drei Hüte und drei Umhänge. Bewohner und Hühner beleben Kesselstadt und die Mooswiese (be09771).
- Loch mit Bildausschnitt aus der Spielszene, vier Höhlen, Madenmutter mit Teilungsphase, garantierte Robe, käufliche Kapuze, zwei Beschwörungen und Wurzelaufzug. Start- und Beleuchtungsfehler behoben (cc9ac68, b1b1fee).
- Gezielte Browserprüfungen für den Abstieg, alle vier Höhlen, Boss-Teilung, Beute, Rückweg und Beschwörer-Set sowie für Händlerwaren, Kampfbedarf, Garderobe und Trophäenzimmer. Build, Unit-Tests und Startprüfung an Desktop- und Handybreite erfolgreich (b1b1fee).
- Casino-Bar mit fünf zeitlich begrenzten Effekten und den vorbereiteten Trinkmodellen (5de1791).
- Bank, fünf Prozent Einzahlungsgebühr und wiederauffindbare Taler am Todesort (095099b).
- Losbude, Wahrsagerei, Kartograf und Reisewagen (1e900c2).
- Gildenangebote für Waffenplätze und Talentpunkte, Wetzstein und sechs Rüstungsfarben (5022578).
- Neuer Gebietsaufbau nach der Weltkarte mit linearem Akt 1, Kesselstadt als Verteiler, drei Außenästen, Rückwegen und der Herzkammer als Finalarena. Die Kampagne erreicht den Epilog mit dem neuen Aufbau (000e302).
- Progression, Beute-Obergrenzen, Schmied mit Materialien, Mana-Leiste und Manatränke.
- Bögen mit Pfeilen, Haltung und Taumeln, Inventar mit 12 Plätzen (Doppelte werden zu Talern und Splittern).
- Koloss-Hände als Angriffe, Aschenwacht, teilweise Pixi (Boden, Teppich, Schatten, Licht, Nebel, Zeichenebene).
- Bosse rund 30 % mehr Leben und höhere Haltung (901a85b).
- Sense des Todes heilt an Bossen nicht.
- Modelle für Shop-Waren, Dorfbewohner, Hüte, Umhänge und Läden (356f298, f71d7c6, 6a210b9).
- Modelle für das Loch und die Tiefe (depth-art.js).

## Neu hinzugekommen

Neue Wünsche und vorbereitete Bausteine werden hier mit Datum eingetragen und danach oben unter „Offen“ einsortiert.

- 2026-12-17: Spieltest-Agent soll sich im Bosskampf richtig heilen (Bosse bleiben schwer).
- 2026-12-17: Furtplünderer und Madenmutter kämpfen frei ohne Arena (bossRooms ford und depthGrubs entfernt). Neuer offener Kampf in world.js (`openFight`): Ankündigung beim ersten Kontakt, Kampfmusik solange der Boss in der Nähe ist. Im Browser prüfen: Ankündigung, Musik, Bossleiste, Teilung der Madenmutter im offenen Gelände, Agent findet und besiegt beide.
- 2026-12-17: Arenen vergrößert: Tod 9 × 13,5 (Grab nach x 4.05 verlegt, Basaltfels aus der Arena), Wurzelwächter 10,8 × 11,2 (Käfer vor die Arena). Bossstarts mittig. Bei der nächsten Browserprüfung Wände, Tore und Agent-Navigation in den drei Arenen ansehen.
- 2026-12-17: Dorfbewohner nur im Dorfkern von Kesselstadt, nicht über die ganze Karte und nicht in der Mooswiese.
- 2026-12-17: Schilfwache-Arena vergrößert (bounds 2.85/1.30 bis 12.85/11.85, Tor y 6.3), die zwei Säulen und der Felsen in der Arena entfernt, Boss mittiger. Bei der nächsten Messung Kampfzeit und Agent-Navigation dort prüfen.
- 2026-12-17: Loch von der Mooswiese ins verlassene Dorf der Aschenwacht verlegen.
- 2026-12-17: Madenmutter teilt sich bei halbem Leben in zwei kleinere, schnellere Hälften (Modell mit tear/half fertig).
- 2026-12-17: Loch detaillierter (zerklüftet mit Wiese), Höhlenwürmer neu, Boss ist jetzt die Madenmutter (riesige Made, spuckt kleine Maden, die angreifen) statt des Hirten.
- 2026-12-17: Modelle für das Loch fertig (depth-art.js): Loch, Fall-Sequenz, Höhlenhintergrund ohne Auge, 4 Gegner, Hirte, Irrlicht, Knochenhund, Beschwörer-Set. Vorschaubilder in docs/vorschau.
- 2026-12-17: Das Loch – geheime Unterwelt mit 4 Gebieten, Madenmutter, Beschwörer-Set (Robe vom Boss, Kapuze teuer beim Händler, +2 Begleiter).
- 2026-12-17: Hüte und Umhänge (wearables.js), Hut- und Umhangladen, Dorfbewohner, Shop-Waren, neue Weltkarte.
