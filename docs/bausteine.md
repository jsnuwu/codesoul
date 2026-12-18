# Vorbereitete Bausteine

Nutzen, nicht neu bauen.

Vorschaubilder aller Modelle liegen in [docs/vorschau](vorschau).

### [src/characters/wearables.js](../src/characters/wearables.js) · Vorschau: [huete-und-umhaenge.png](vorschau/huete-und-umhaenge.png)
- `capeLooks`: wanderer, royal, starry. `hatLooks`: feather, wizard, tricorn.
- `drawCape(kit, id, pose)`, `drawHat(kit, id, pose)`.
- `characters.js` zeichnet beides schon am Spieler, sobald `profile.wardrobe = {hat, cape}` gesetzt ist, inklusive Wehen beim Laufen, Sprinten und Schlagen.

### [src/items/shop-art.js](../src/items/shop-art.js) · Vorschau: [shop-modelle.png](vorschau/shop-modelle.png), [hut-und-umhangladen.png](vorschau/hut-und-umhangladen.png), [dorfbewohner.png](vorschau/dorfbewohner.png), [symbole.png](vorschau/symbole.png)
- `ShopArt`:
  - fortuneTeller, cartographer, bankCounter, scratchKiosk, travelWagon
  - trophyStand(kind: bell, fang, horn, mask, crown, helm, eye), droppedCoins
- `hatShop` (Hutmacher-Stand), `capeShop` (Schneider-Stand mit Puppen).
- `villager(spot, {turn, kind, seed, step})` mit Laufanimation. kind: farmer, maid, elder, merchant, guard, drunk, bard.
- `chicken(spot, {turn, seed})`.
- `heldItem(kit, hand, kind, lift)` für espresso, schnaps, whisky, absinth, cigar, dazu `heldSmoke`.
- `throwingKnife`, `fireBomb` (explode 0–1), `elementArrow` (fire, frost).
- `drawShopIcon(ctx, x, y, size, id)` und `shopIconIds` für Inventar und Läden.

### [src/enemies/minions/depth-art.js](../src/enemies/minions/depth-art.js) – Das Loch und die Tiefe · Vorschau: [loch-eingang.png](vorschau/loch-eingang.png), [loch-ablauf.png](vorschau/loch-ablauf.png), [tiefe-gegner-und-props.png](vorschau/tiefe-gegner-und-props.png), [tiefe-boss-und-begleiter.png](vorschau/tiefe-boss-und-begleiter.png), [beschwoerer-set.png](vorschau/beschwoerer-set.png)
- `DepthArt`:
  - `holeEntrance(spot, {radius, locked, seed})`: zerklüftetes Erdloch mit grauem Felsrand, Rissen, Erdring, Kieseln und dichtem Gras ringsum, violetter Schimmer, wenn benutzbar. Dieselbe Zeichnung (`drawHole`) steckt im Live-Bild der Sequenz.
  - `holeIntro(ctx, width, height, t, {paintScene})`: komplette Sequenz über t = 0–3.2 s. Bild im Bild mit Text „Loch“ (0–1.15), Tritt und Zoom ins Loch (1.15–1.6), Fall durch den Schacht (1.6–2.9), Staubblitz bei der Landung. `paintScene(ctx, radius)` zeichnet das echte Live-Bild der Umgebung in den Kreis. Ohne den Parameter wird ein gemaltes Ersatzbild genutzt.
  - `caveSky(ctx, width, height, {depth: 0–3})`: Höhlenhintergrund statt Himmel und Auge, mit Stalaktiten, Leuchtpunkten, Tropfen, Staub und Nebel. Farbstimmung je Gebiet: 0 Wurzelstollen, 1 Pilzgrotte, 2 Knochengrube, 3 Madenhort.
  - Props: `stalagmite`, `glowShrooms({spore})`, `bonePile`, `rootLift({lift 0–1})` (Wurzelaufzug).
  - Höhle: `caveRock(spot, {rx, ry, height, seed, depth, pillar})` Felsbrocken der Höhlenwände, ab Knochengrube mit Glutrissen. `burrowHole(spot, {turn, burst 0–1})` Wurmloch mit Schleimrand, `burst` lässt Steine und Staub herausplatzen. `caveLight(spot, {kind})` mit `ember` (Glutriss), `crystal`, `shroom`, `root` (Laterne). Vorschau: [tiefe-madenhort-hoehle.png](vorschau/tiefe-madenhort-hoehle.png), [tiefe-pilzgrotte-hoehle.png](vorschau/tiefe-pilzgrotte-hoehle.png)
  - Gegner:
    - `digger({burrow 0–1, pose})`: Gräber
    - `sporeling({puff 0–1})`: Pilzling mit Sporenwolke
    - `batSwarm({count})`: Fledermäuse
    - `boneCrawler({collapse 0–1})`: Knochenkriecher, zerfällt und setzt sich wieder zusammen
    - `worm({emerge 0–1, bite 0–1})`: Höhlenwurm. emerge > 0 steigt aus dem Boden mit Erdring und Zahnmaul, emerge 0 kriecht über den Boden.
  - Boss: `grubMother({pose, phase2, spit 0–1, tear 0–1, half, size})`, die Madenmutter: eine riesige Made mit Ringsegmenten, Stummelbeinen, Schleim und rundem Zahnmaul. Bei spit bäumt sich der Kopf auf und das Maul öffnet sich. Phase 2 rötlich. `tear` schnürt die Mitte mit roter Wunde ein (Teilungsanimation), `half: true` zeichnet eine Hälfte mit Wundstumpf am Ende. Vorschau: [madenmutter-teilung.png](vorschau/madenmutter-teilung.png)
  - `maggot({step, flying 0–1})`: kleine Made, die die Madenmutter ausspuckt (flying während des Flugs) und die danach selbst angreift.
  - Begleiter: `wisp({size, color})` (Irrlicht), `boneHound({pose: 'run'})` (Knochenhund).
- `drawSummonerRobe`, `drawSummonerHood`: Rüstungsoptik des Beschwörer-Sets.

### [src/enemies/minions/bandit-art.js](../src/enemies/minions/bandit-art.js) – Bandit (Blender-Sprites) · Vorschau: [bandit.png](vorschau/bandit.png)
- `drawBandit(r, spot, {turn, pose: 'idle'|'run'|'strike'|'windup', step, vanish 0–1, time, size})`: zeichnet den Banditen aus [assets/bandit-sheet.png](../assets/bandit-sheet.png) (9 Bilder × 8 Richtungen). Erster Gegner, der in Blender modelliert und gerendert wurde, Quelle in [tools/blender/bandit_sprites.py](../tools/blender/bandit_sprites.py). Für Aufgabe 19.

### [src/enemies/bosses/spider-art.js](../src/enemies/bosses/spider-art.js) – Spinnenkönigin · Vorschau: [spinnenkoenigin.png](vorschau/spinnenkoenigin.png), [spinnenkoenigin-nah.png](vorschau/spinnenkoenigin-nah.png), [spinnenkoenigin-schwarm.png](vorschau/spinnenkoenigin-schwarm.png)
- `SpiderArt.queen(spot, {turn, pose: idle|walk|windup|attack, legs: [8 × 0/1], assemble 0–1, burst 0–1, phase2, web 0–1, poison 0–1, size})`
  - Über Körper und Beine krabbeln ständig winzige schwarze Spinnen (`crawlers`).
  - `legs`: fehlende Beine werden nicht gezeichnet, sie humpelt und kippt zur fehlenden Seite. Bei 0 Beinen sackt der Körper zu Boden.
  - `assemble` unter 0.6: der Schwarm strömt aus allen Richtungen zu einem Haufen (`swarm`). Ab 0.6 steht sie, und die Krabbler blenden ein.
  - `burst`: der Körper schwillt an, platzt mit grünen Wunden, Spritzern und herausströmenden kleinen Spinnen.
  - `phase2`: rötlicher Hinterleib, orange Augen. `web`: fliegender Netzklumpen. `poison`: großes Giftfeld mit Blasen.
- `severedLeg(spot, {turn, twitch})`: abgehacktes Bein am Boden mit grünem Stumpf.
- `hitSpray(point, {age 0–1, count})`: kleine Spinnen, die bei einem Treffer wegspritzen.

### [docs/weltkarte-neu.png](weltkarte-neu.png)
Der neue Gebietsaufbau.

### Schon angeschlossen

- `characters.js` zeichnet Hut und Umhang (`profile.wardrobe`) sowie Beschwörerrobe und -kapuze (`armor.body === 'summonerRobe'`, `armor.head === 'summonerHood'`).
- `renderer.js` zeichnet `caveSky` statt Himmel und Auge in Gebieten mit `depth: true`.
- [src/world/cave.js](../src/world/cave.js): Grundriss jeder Höhle (`caveLayouts` mit Hallen, Säulen und Lichtern), `caveOpen` für `world.blocked`, `caveRocks` für die Wände, `caveBurrows` für Wurmlöcher und `CaveWorms`, das Würmer aus den Wänden schickt.
