# 22 · Ebene 2: Der Hüter des Auges wird zum Torwächter, danach geht es weiter

Empfohlen: großes Modell, Aufwand groß. In mehreren Sitzungen, ein Commit pro Gebiet bzw. Boss. Vorher mit Jason die Richtung der Ebene (Thema, Namen, Bossidee) kurz abstimmen und hier eintragen.

## Ziel

Das Spiel braucht mehr zum Erkunden und ein Ende, das wirklich beeindruckt. Der bisherige Endboss, der **Hüter des Auges** in der Herzkammer, wird zum Torwächter. Wer ihn besiegt, öffnet den Weg auf eine zweite Ebene mit neuen Gebieten, neuen Gegnern und einem neuen, deutlich schwereren Endboss.

## Zwei Pfade

Ebene 2 baut auf der Wahl aus Aufgabe 27 auf (`profile.coreChoice`: retten oder töten). Gemeinsame Gebiete unterscheiden sich in Details, dazu je ein exklusives Gebiet pro Pfad und **zwei verschiedene Endbosse** mit eigenem Ende. Der Abschnitt „Neuer Endboss“ unten gilt für beide.

## Umbau des bisherigen Endes

- Nach dem Sieg über den Hüter öffnet sich in der Herzkammer ein Durchgang (Treppe, Riss oder Portal) zur Ebene 2. Der Hinweis „Durchlauf abgeschlossen“ verschwindet.
- Die beiden Enden (`endings`, Lichter der Furt / Erste dunkle Nacht) und der Epilog wandern ans Ende von Ebene 2 und werden mit den Pfaden aus Aufgabe 27 verbunden.
- Laufzeit-Timer: Ziel ist jetzt der neue Endboss. Alte Spielstände, die den Hüter schon besiegt haben, öffnen den Durchgang automatisch (Spielstand-Migration).

## Ebene 2

- **4–6 neue Gebiete** mit eigenem Biom und eigener Stimmung, klar anders als Ebene 1. Vorschläge zur Auswahl: versunkene Kathedrale, Glasdünen, Uhrwerk-Stadt, Dornenwald über Wolken, Asche-Ozean. Jedes Gebiet mit eigenem Schrein, Kisten (Zufallsbeute aus Aufgabe 20), Geheimnissen und Abkürzungen.
- **Neue Gegnertypen**, mindestens 6, mit eigenen Modellen und Mustern. Stärker als Ebene 1, Waffengrenzen (`areaWeaponCaps`) entsprechend höher.
- **2–3 neue Zwischenbosse** mit eigenem Auftritt (wie Aufgabe 12) und eigener Beute.
- **Neuer Händler oder Schmied** auf Ebene 2 mit Ausrüstung der neuen Stufe.
- Karte, Fundbuch und Trophäenzimmer kennen die neuen Gebiete und Bosse.

## Neuer Endboss

- Deutlich schwerer und beeindruckender als der Hüter: groß, mehrphasig (mindestens 3 Phasen), mit Arena, die sich pro Phase verändert (z. B. Boden bricht weg, Licht geht aus, Wände rücken näher).
- Eigener langer Auftritt, eigene Musik (siehe Aufgabe 15), Phasenwechsel mit kurzer Zwischensequenz.
- Faire Ansagen für jeden Angriff, einige Angriffe parierbar (Aufgabe 23), einige nur ausweichbar.
- Belohnung: eigenes Rüstungsset oder Waffe, Eintrag im Trophäenzimmer.
- Zielzeit und Tode in `BALANCING.md` festlegen.

## Mitziehen

- Spieltest-Agent lernt Ebene 2 und den neuen Endboss. Der nächtliche Lauf geht bis zum neuen Ende.
- Admin-Modus kennt alle neuen Gebiete und Bosse.
- Vorschaubilder der neuen Gegner und Bosse nach `docs/vorschau/`, Modelle in `docs/bausteine.md` eintragen.

## Fertig, wenn

Der Hüter den Weg zu Ebene 2 öffnet, alle neuen Gebiete erreichbar und gefüllt sind, der neue Endboss die Enden und den Epilog auslöst und Spieltest und Tests grün sind.
