# 6 · Neuer Boss im Spinnenhain: die Spinnenkönigin

Empfohlen: großes Modell, Aufwand normal. Zuerst das Modell mit Vorschaubild, dann das Verhalten.

## Ort und Auftritt (keine Arena)

- Gebiet `webwood` (Spinnenhain). Eingang im Westen von Kesselstadt (y 1.1), Ausgang im Osten zum Schrein des Auges (y 1.1).
- Keine Arena, freier Kampf über `openFight` wie Furtplünderer und Madenmutter.
- **Auftritt: Sie baut sich aus Spinnen zusammen.** Sobald der Spieler zum ersten Mal die Osthälfte erreicht (etwa x > 4 auf dem Weg zum Ausgang), passiert Folgendes:
  - Aus allen Ecken, Rändern, Büschen und Netzen strömen hunderte winzige schwarze Spinnen (als günstige Partikel, nicht als einzelne Gegner) auf einen Fleck einige Felder vor dem Spieler, in Richtung Ausgang.
  - Dort türmen sie sich zu einem wimmelnden Haufen. Aus dem Haufen formen sich erst die Beine, dann der Körper, bis die Spinnenkönigin fertig dasteht. Die letzten kleinen Spinnen verschwinden in ihrem Körper.
  - Dauer etwa 2,5–3 s. Danach Schrei, Ankündigung, Musik. Während des Aufbaus unverwundbar.
- **Bei Treffern** spritzen jedes Mal ein paar winzige schwarze Spinnen aus der Trefferstelle und krabbeln davon bzw. lösen sich auf. Das ist reine Optik, sie greifen nicht an.
  - Bei abgehackten Beinen gibt es einen größeren Schwall.
  - Das passt zum Ende, wenn der Körper platzt und die angreifenden kleinen Spinnen herauskommen.
- Vorschlag: Der Ostausgang zum Schrein bleibt zu, solange sie lebt, so wie beim Furtplünderer.
- Nach einem Tod setzt sie sich beim nächsten Annähern erneut zusammen. Der Auftritt ist dann kurz, unter 1 s.

## Kampf in drei Stufen

1. **Beine abhacken**
   - Riesige Spinne, etwa 2,5-mal so groß wie die großen Hainspinnen. 8 Beine, jedes mit eigenem Leben.
   - Treffer gehen an das Bein, das dem Treffpunkt am nächsten ist. Der Körper nimmt in dieser Stufe kaum Schaden.
   - Ein abgehacktes Bein fällt ab und bleibt als Trümmer auf dem Boden liegen, bis das Gebiet verlassen wird.
   - Mit jedem verlorenen Bein humpelt sie stärker, wird langsamer und kippt zur fehlenden Seite. Angriffe mit fehlenden Beinen fallen weg.
   - Die Beine sollen erkennbar trefferbar sein, zum Beispiel kurz aufblitzen, wenn sie getroffen werden.
2. **Nur noch Körper**
   - Ohne Beine sackt der Körper zu Boden und zappelt. Jetzt nimmt er vollen Schaden, man hämmert drauf ein.
   - Sie spuckt in dieser Stufe weiter Netze und erneuert das Giftfeld.
3. **Platzen**
   - Stirbt der Körper, schwillt er an und platzt. Grüne Flüssigkeit spritzt, und viele kleine Spinnen (10–14) strömen heraus und greifen sofort an.
   - Erst wenn alle kleinen Spinnen tot sind, ist der Kampf vorbei und die Beute fällt.

## Angriffe

- **Beinschlag:** Stich oder Fegen mit den Vorderbeinen. Klares Ausholen, Ausweichrolle möglich.
- **Netz spucken:** Ein Geschoss, das am Boden ein Netzfeld hinterlässt. Wer hineingerät, wird stark verlangsamt oder kurz festgeklebt. Rollen bzw. Freikämpfen löst das.
- **Giftfeld:** Sie verseucht einen großen Bereich, etwa 4–5 Radius, für einige Sekunden mit Gift, das Schaden über Zeit macht. Vorher deutlich sichtbare Warnung, grüner Nebel am Boden.

## Daran denken

- Modell: auf `creepySpider` und `spiderLair` in `src/foe-art.js` aufbauen, aber eigenes, viel größeres Modell mit einzeln abtrennbaren Beinen, abgehackten Beinen am Boden, Körper-ohne-Beine-Zustand und Platz-Animation, dazu die Schwarm-Partikel für Aufbau und Treffer. Die Partikel als einfache Punkte mit Beinchen zeichnen, gebündelt gezeichnet und am Handy begrenzt. Vorschaubild nach `docs/vorschau/spinnenkoenigin.png`.
- Die kleinen Spinnen: vorhandene Hainspinnen in klein (`small`) verwenden.
- Werte, Beute und Zielzeit in `BALANCING.md`. Die Beute ist noch offen, also etwas Passendes vorschlagen, zum Beispiel aus Spinnenseide.
- Den bisherigen „big“-Spinnengegner im Hain behalten oder entfernen, falls er mit dem Boss verwechselt wird.
- Spielstand-Migration (neuer Boss in `defeatedBosses`, Trophäe fürs Trophäenzimmer).
- Der Spieltest-Agent muss lernen, die Beine zu treffen, aus Netz und Gift zu rollen und die kleinen Spinnen am Ende zu erledigen.
- „Reduzierte Bewegung“: kein Beben.

## Fertig, wenn

sie sich im Hain aus einem Schwarm kleiner Spinnen zusammensetzt, bei Treffern kleine Spinnen wegspritzen, Beine einzeln abfallen und liegen bleiben, der Körper geknackt wird, viele kleine Spinnen herausplatzen und der Agent den Kampf schafft.
