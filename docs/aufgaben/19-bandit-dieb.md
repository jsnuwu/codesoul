# 19 · Bandit, der Taler stiehlt

Empfohlen: großes Modell, Aufwand normal. Neue Mechanik, gehört in Phase B.

## Idee

Ein vermummter Bandit mit Dolch taucht auf, schleicht sich an, raubt dem Spieler einen Teil seiner Taler und flüchtet. Wer ihn einholt oder ihm den Weg abschneidet, muss gegen ihn kämpfen. Wer ihn besiegt, bekommt die gestohlenen Taler zurück und noch etwas obendrauf.

## Aussehen

Dunkel und düster, eigenes Design. Keine Figur aus einem anderen Spiel eins zu eins nachbauen.

- Schlanke, gebückte Gestalt, fast nur Silhouette.
- Weite, abgewetzte Kapuze, die ins Gesicht fällt. Darunter nur Schwärze, kein sichtbares Gesicht.
- Langer, zerfetzter Umhang in verwaschenem Grau-Blau, an den Rändern halb durchscheinend, als würde er im Schatten verschwinden. Weht mit `drag` wie bei `drawCape`.
- Darunter eng anliegende, schwarze Lederrüstung mit geschuppten Schienen an Armen und Beinen, spitze Stiefel, krallenartige Handschuhe.
- In der Hand ein langer, schwarzer, stark gebogener Dolch.
- Ein kleiner Talerbeutel am Gürtel, nach dem Diebstahl prall und klimpernd.
- Sehr wenig Farbe, kaum Glanzlichter, damit er sich vom Spieler und den anderen Gegnern abhebt.

**Das Modell ist fertig**, in Blender gebaut und als Sprites gerendert:

- Code: [src/enemies/minions/bandit-art.js](../../src/enemies/minions/bandit-art.js), Funktion `drawBandit(renderer, spot, {turn, pose, step, vanish, time, size})`
- Sprite-Sheet: [assets/bandit-sheet.png](../../assets/bandit-sheet.png), 9 Bilder × 8 Richtungen, je 192 px
- Blender-Quelle zum Neu-Rendern: [tools/blender/bandit_sprites.py](../../tools/blender/bandit_sprites.py) (`pip install bpy`, dann `python3 tools/blender/bandit_sprites.py -- /tmp/bandit sheet 192` und die Bilder zum Sheet zusammensetzen)
- Vorschau im Spielmaßstab neben dem Spieler: [bandit.png](../vorschau/bandit.png)

Optionen:
- `pose`: `'idle'` (lauern), `'run'` (Flucht, `step` 0–1 für die 6 Laufbilder), `'strike'` (Dolchstich), `'windup'` (Schattenstich ausholen)
- `turn`: Blickrichtung, wird auf 8 Richtungen gerundet
- `vanish` 0–1: blendet ihn aus und lässt Schattenwolken aufsteigen

Nur noch anschließen, nicht neu bauen.

## Ablauf

- **Auftauchen:** in Außengebieten mit Wegen (z. B. Mooswiese, Furt, Aschenwacht), nicht in Arenen, der Tiefe, Kesselstadt oder während eines Bosskampfs. Nur wenn der Spieler mindestens 40 Taler hat. Selten, höchstens einmal pro Gebietsbesuch.
- **Anschleichen:** kommt von hinten oder aus dem Nebel (`worldReveal`), halb durchsichtig wie die Ambusher, kurzer hörbarer Hinweis (Schritte, Klimpern).
- **Raub:** schneller Griff mit kurzer Ansage. Er nimmt 50 % der Taler. Taler-Anzeige zeigt das deutlich, z. B. rote Zahl und fliegende Münzen.
- **Flucht, aber fangbar:** Er soll sich immer einholen lassen, wenn man sofort hinterher sprintet. Er rennt etwa so schnell wie normales Gehen, also klar langsamer als Sprinten, und nimmt nicht den kürzesten Weg, sondern einen Weg zum gegenüberliegenden Gebietsrand. Nach ein paar Sekunden wird er langsamer, stolpert kurz oder bleibt keuchend stehen. Er rollt höchstens einmal zur Seite. Erst nach etwa 15 Sekunden ohne Treffer oder am Rand ist er mit den Talern weg.
- Mit dem Bogen soll er gut zu treffen sein, ein Treffer stoppt ihn sofort.
- **Stellen:** Wer ihn trifft, ihm den Weg abschneidet oder ihn mit dem Bogen erwischt, zwingt ihn in den Kampf.
- **Kampf:** flinker Gegner mit Dolch: schnelle Doppelstiche, Sprungstich mit klarer Ansage, Ausweichsprung zurück, wirft gelegentlich Sand (kurz langsamer). Wenig Leben, aber schwer zu treffen. Unter 30 % Leben versucht er erneut zu fliehen.
- **Spezialfähigkeit Schattenstich:** Im Kampf wird er gelegentlich für 1,5 bis 2 Sekunden unsichtbar und taucht hinter dem Spieler auf, um in den Rücken zu stechen.
  - Muss fair lesbar sein: Beim Verschwinden ein Rauch- und Schattenwirbel, während der Unsichtbarkeit leise Schritte und ein schwaches Flimmern am Boden. Kurz vor dem Stich erscheint er sichtbar hinter dem Spieler mit einer deutlichen Ansage (Klingenblitz, Ton), etwa 0,4 Sekunden Zeit zum Ausweichen.
  - Trifft der Stich, verursacht er 75 % des maximalen Lebens als Schaden (Normal). Die Schwierigkeit wirkt wie bei allem Schaden: auf Leicht entsprechend weniger, auf Schwer mehr.
  - Ausweichrolle oder Blocken nach hinten verhindern den Treffer. Weicht man aus, steht er kurz offen da und ist gut zu bestrafen.
  - Höchstens einmal pro etwa 10 Sekunden, nicht direkt nach dem Raub.
  - Der Spieltest-Agent muss die Ansage erkennen und ausweichen lernen.
- **Belohnung:** gestohlene Taler zurück plus kleiner Bonus, selten ein Dolch als neue Waffe (eigenes Waffenmodell, passt in die Kombo-Animationen als Schwert-Familie oder eigene schnelle Kombo).
- **Schwierigkeit:** Schaden und Leben folgen den Werten in `difficulties`.

## Technik

- Gegner in `src/enemies/bestiary.js` bzw. eigenes kleines Modul, Spawnlogik ähnlich wie `CaveWorms` in `src/world/cave.js`.
- Gestohlene Taler im Gegner merken, nicht im Profil. Verlässt der Spieler das Gebiet, sind sie weg. Kein neues Speicherfeld nötig, außer für die Dolch-Beute.
- Spieltest-Agent: muss einen flüchtenden Banditen verfolgen oder ihn bewusst laufen lassen. Im Bericht festhalten, wie oft Taler gestohlen und zurückgeholt wurden.

## Fertig, wenn

Der Bandit sichtbar die Hälfte der Taler raubt und flüchtet, man ihn mit Sprinten immer einholen kann, man ihn stellen und besiegen kann, die Taler korrekt zurückkommen, er nie in Arenen oder Bosskämpfen auftaucht und Smoke-Test und Spieltest grün bleiben.
