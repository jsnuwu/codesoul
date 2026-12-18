# 23 · Parieren mit Konter

Empfohlen: großes Modell, Aufwand mittel.

## Ziel

Wer im richtigen Moment pariert, lenkt den Angriff ab und darf einen wuchtigen Konter setzen. Das belohnt gutes Timing und passt zu den neuen Schlaganimationen.

## Umsetzen

- **Parieren:** Kurz vor dem Treffer eines Gegners die Block-Taste antippen. Das Zeitfenster ist eng, etwa 0,15–0,2 s vor dem Treffpunkt. Funktioniert mit jeder Nahkampfwaffe, mit Schild etwas großzügiger (z. B. +0,06 s). Ohne Schild gibt es bisher kein Blocken, also für Waffen eine eigene kurze Parierhaltung einbauen.
- **Fehlversuch:** Wer zu früh oder zu spät drückt, steht kurz offen (etwa 0,35 s) und nimmt vollen Schaden. Dauerdrücken darf nicht funktionieren.
- **Erfolg:** Funken, kurzer Hitstop, deutlicher Ton. Der Gegner taumelt und seine Haltung bricht stark ein. Normale Gegner sind sofort offen für einen Konter.
- **Konter:** Während der Gegner taumelt, löst der nächste Angriff einen eigenen Finisher aus, mit eigener Animation je Waffenfamilie und hohem Schaden (z. B. ×2,5). Bei Bossen erst nach zwei bis drei Paraden oder wenn die Haltung ohnehin fast gebrochen ist.
- **Nicht parierbare Angriffe:** Bossangriffe, Würfe, Flächenangriffe und Greifangriffe sind nicht parierbar und bekommen ein klar anderes Warnsignal (z. B. rotes Aufblitzen statt orange).
- Talent oder Talisman, der das Parierfenster vergrößert, ist optional.
- „Reduzierte Bewegung“: Hitstop und Kamerawackeln abschwächen.

## Mitziehen

- In `enemyMoves` und den Bossmustern festlegen, welche Angriffe parierbar sind.
- Steuerung: Block-Taste auf Tastatur, Maus und Controller, in der Steuerungsübersicht im Hauptmenü erklären.
- Spieltest-Agent: lernt zu parieren, wenn ein parierbarer Angriff ansteht. Im Bericht Paraden, Fehlversuche und Konter zählen.

## Fertig, wenn

Paraden mit sauberem Timing gelingen, der Konter sichtbar und spürbar ist, nicht parierbare Angriffe klar erkennbar sind und Spieltest und Tests grün sind.
