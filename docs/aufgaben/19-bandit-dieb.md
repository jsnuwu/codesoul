# 19 · Bandit, der Taler stiehlt

Empfohlen: großes Modell, Aufwand normal. Neue Mechanik, gehört in Phase B.

## Idee

Ein vermummter Bandit mit Dolch taucht auf, schleicht sich an, raubt dem Spieler einen Teil seiner Taler und flüchtet. Wer ihn einholt oder ihm den Weg abschneidet, muss gegen ihn kämpfen. Wer ihn besiegt, bekommt die gestohlenen Taler zurück und noch etwas obendrauf.

## Aussehen

Eigenes Design, keine Figur aus einem anderen Spiel nachbauen. Richtung: schlanke Gestalt in dunkler, abgewetzter Kapuze und zerfetztem Umhang, der Kopf liegt im Schatten, dunkle Lederkleidung, leichte Schienen an Armen und Beinen, gebückte, sprungbereite Haltung, in der Hand ein kurzer gebogener Dolch. Dazu ein kleiner Talerbeutel am Gürtel, der nach dem Diebstahl sichtbar prall ist und klimpert.

Modell mit `figureKit` bauen, Umhang mit `drag` wie bei `drawCape`, Vorschau nach `docs/vorschau/bandit.png`.

## Ablauf

- **Auftauchen:** in Außengebieten mit Wegen (z. B. Mooswiese, Furt, Aschenwacht), nicht in Arenen, der Tiefe, Kesselstadt oder während eines Bosskampfs. Nur wenn der Spieler mindestens 40 Taler hat. Selten, höchstens einmal pro Gebietsbesuch.
- **Anschleichen:** kommt von hinten oder aus dem Nebel (`worldReveal`), halb durchsichtig wie die Ambusher, kurzer hörbarer Hinweis (Schritte, Klimpern).
- **Raub:** schneller Griff mit kurzer Ansage. Er nimmt 50 % der Taler. Taler-Anzeige zeigt das deutlich, z. B. rote Zahl und fliegende Münzen.
- **Flucht, aber fangbar:** Er soll sich immer einholen lassen, wenn man sofort hinterher sprintet. Er rennt etwa so schnell wie normales Gehen, also klar langsamer als Sprinten, und nimmt nicht den kürzesten Weg, sondern einen Weg zum gegenüberliegenden Gebietsrand. Nach ein paar Sekunden wird er langsamer, stolpert kurz oder bleibt keuchend stehen. Er rollt höchstens einmal zur Seite. Erst nach etwa 15 Sekunden ohne Treffer oder am Rand ist er mit den Talern weg.
- Mit dem Bogen soll er gut zu treffen sein, ein Treffer stoppt ihn sofort.
- **Stellen:** Wer ihn trifft, ihm den Weg abschneidet oder ihn mit dem Bogen erwischt, zwingt ihn in den Kampf.
- **Kampf:** flinker Gegner mit Dolch: schnelle Doppelstiche, Sprungstich mit klarer Ansage, Ausweichsprung zurück, wirft gelegentlich Sand (kurz langsamer). Wenig Leben, aber schwer zu treffen. Unter 30 % Leben versucht er erneut zu fliehen.
- **Belohnung:** gestohlene Taler zurück plus kleiner Bonus, selten ein Dolch als neue Waffe (eigenes Waffenmodell, passt in die Kombo-Animationen als Schwert-Familie oder eigene schnelle Kombo).
- **Schwierigkeit:** Schaden und Leben folgen den Werten in `difficulties`.

## Technik

- Gegner in `src/bestiary.js` bzw. eigenes kleines Modul, Spawnlogik ähnlich wie `CaveWorms` in `src/cave.js`.
- Gestohlene Taler im Gegner merken, nicht im Profil. Verlässt der Spieler das Gebiet, sind sie weg. Kein neues Speicherfeld nötig, außer für die Dolch-Beute.
- Spieltest-Agent: muss einen flüchtenden Banditen verfolgen oder ihn bewusst laufen lassen. Im Bericht festhalten, wie oft Taler gestohlen und zurückgeholt wurden.

## Fertig, wenn

Der Bandit sichtbar die Hälfte der Taler raubt und flüchtet, man ihn mit Sprinten immer einholen kann, man ihn stellen und besiegen kann, die Taler korrekt zurückkommen, er nie in Arenen oder Bosskämpfen auftaucht und Smoke-Test und Spieltest grün bleiben.
