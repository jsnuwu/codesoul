# 27 · Das Mädchen im Kern: Töten oder Retten

Empfohlen: großes Modell, Aufwand groß. Gehört in Phase B und muss **vor Aufgabe 22** fertig sein, weil Ebene 2 auf dieser Entscheidung aufbaut. Vorher Namen, Ton und die Zeilen der Szene kurz mit Jason abstimmen.

## Idee

Der Endkampf in der Herzkammer (`src/enemies/bosses/eye-finale.js`) läuft wie bisher über Klammerhände, dann Augen, dann den **Goldenen Kern**. Neu: Wenn der Kern bricht, liegt darin kein Herz aus Licht, sondern ein kleines Mädchen, das in den Hüter eingebunden war und ihn am Leben hielt. Der Spieler muss sich entscheiden: **töten oder retten**. Diese Wahl legt früh fest, wie die Geschichte auf Ebene 2 weitergeht.

## Ablauf der Szene

- Der Kern bricht auf. Kampf stoppt, Musik bricht ab, Licht wird warm und still. Das Mädchen kniet in den zerfallenden Goldfäden, erschöpft, schaut den Spieler an. Kurzer Text, wenige Zeilen, kein langer Dialog.
- Zwei klare Optionen, gleich gewichtet dargestellt, ohne Zeitdruck:
  - **Retten:** Der Spieler zerschneidet die Fäden und nimmt sie mit.
  - **Töten:** Der Spieler beendet die Bindung endgültig und nimmt die Macht des Kerns an sich.
- Darstellung zurückhaltend: keine Gewaltdarstellung am Kind. „Töten“ wird über Licht, Schnitt der Fäden, Abblende und Ton erzählt, nicht gezeigt.
- Die Wahl ist endgültig und wird im Spielstand gespeichert (`profile.coreChoice`: `'save'` oder `'kill'`), mit Spielstand-Migration. Alte Spielstände, die den Hüter schon besiegt haben, bekommen die Szene beim nächsten Betreten der Herzkammer.

## Folgen

**Retten:**
- Das Mädchen wird Begleiterin auf Ebene 2 (eigene Figur, eigenes Modell, ähnlich dem Kohlenfuchs als `companion`). Sie kämpft nicht direkt, sondern hilft: zeigt verborgene Wege, öffnet versiegelte Tore, heilt gelegentlich ein wenig.
- NPCs reagieren freundlich, einige Händler geben Rabatt.
- Eigenes Gebiet nur auf diesem Pfad, z. B. ihre Heimat.
- Am Ende ein anderer Endboss und ein helles Ende.

**Töten:**
- Der Spieler erhält die Macht des Kerns: eine neue starke Fähigkeit (z. B. Goldene Fäden als Fernangriff oder ein Zeitstopp-Moment), dafür sinkt das maximale Leben leicht oder Heilung wirkt schwächer.
- NPCs weichen aus, manche Händler handeln nicht mehr mit dem Spieler.
- Eigenes Gebiet nur auf diesem Pfad, z. B. das Innere des Hüters.
- Am Ende ein anderer Endboss und ein dunkles Ende.

**Gemeinsam:** Die meisten Gebiete von Ebene 2 sind auf beiden Pfaden gleich, unterscheiden sich aber in Details (Licht, Gegnerauswahl, Hinweise, Texte). Die bisherigen Enden aus `endings` (Lichter der Furt / Erste dunkle Nacht) werden in die beiden Pfade eingearbeitet oder ersetzt.

## Mitziehen

- Aufgabe 22 (Ebene 2) baut auf `coreChoice` auf: zwei Pfade, je ein exklusives Gebiet, zwei Endbosse.
- Erfolge (Aufgabe 26): je einer pro Pfad und einer für beide Enden.
- Spieltest-Agent: wählt vorerst abwechselnd pro Lauf, Bericht nennt die Wahl. Das Aufteilen in zwei feste Läufe kommt später in Aufgabe 28.
- Admin-Modus: `coreChoice` umschaltbar, um beide Pfade anzusehen.
- Modell des Mädchens mit `figureKit`, ruhig und schlicht, keine Figur aus anderen Spielen nachbauen. Vorschau nach `docs/vorschau/maedchen-im-kern.png`.

## Fertig, wenn

Der Kern das Mädchen freigibt, die Wahl klar und ruhig präsentiert wird, sie gespeichert ist, beide Pfade spürbar unterschiedlich weitergehen und Spieltest und Tests grün sind.
