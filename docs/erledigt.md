# Erledigt

- Mooswiese umgebaut: Start auf einer ruhigen Lichtung im Westen mit Lagerfeuer und Schrein, kein Gegner im Umkreis von 8,5 Feldern, danach Einzelgegner, kleine Gruppe und ein Schleicher vor dem Ausgang. Nur noch zwei Kisten. Kisten in allen Gebieten würfeln ihre Beute beim ersten Öffnen aus gewichteten Tabellen (bronze, silber, violett, rot), Talentpunkte und Bossbeute bleiben fest. Gewürfelte Beute wird im Spielstand gemerkt (`chestLoot`) (2e78dae).
- Easter Egg: Im Teich am Wasserfall der Furt schwimmt immer genau eine gelbe Plüsch-Ente ziellos herum mit schwarzem Filzhut und Messer im Teich, hält das Messer hoch, wenn man zuschaut, quakt und schwimmt weg, wenn man nah kommt. Modell in `src/characters/duck.js`, Vorschau `docs/vorschau/ente.png` (165b541).
- Admin-Modus im Hauptmenü mit Passwort: eigener Spielstand mit allem freigeschaltet, Gott-Modus, Gegner passiv, Zeitlupe, Zoom, Schwierigkeit, Reisen in jedes Gebiet, Bosse neu starten oder als besiegt markieren, Gegner entfernen oder neu laden, Karte aufdecken. F1 öffnet die Werkzeuge, ADMIN-Abzeichen im HUD. Normale Spielstände bleiben unberührt (684a761).
- Neue Schlaganimationen: Jede Nahkampfwaffe hat eine Dreier-Kombo (Schwert, Großschwert und Axt, Speer, Sense) mit Ausholen, schnellem Schlag, Überschwingen, Körperdrehung, Ausfallschritt und passender Waffenspur. Die Kette startet nach einer halben Sekunde Pause neu. Trefferzeiten und Reichweiten sind unverändert, bei reduzierter Bewegung gibt es keine Spur und weniger Drehung. Vorschau unter docs/vorschau/schlaege-*.png (8f32387).
- Die Tiefe ist jetzt eine Höhle: Hallen und Gänge mit Felswänden und Säulen, Steinplatten mit Glutrissen, dunkleres Licht, ab der Knochengrube rötlich. Würmer brechen aus Wandlöchern, greifen an und ziehen sich teils zurück, begrenzt pro Besuch. Ein Test prüft, dass alles Wichtige erreichbar bleibt (f32908c).
- Schwierigkeitsstufen Leicht, Normal und Schwer, beim Anlegen eines Spielstands wählbar und in der Spielstandliste angezeigt. Sie wirken auf Gegnerschaden, Gegner- und Bossleben sowie auf Schwer auf Taler und Erfahrung (7c20e12).
- Die Madenmutter schläft im Nest im Madenbau und wacht auf, wenn man näher als 7 Felder kommt oder sie trifft. Ab dem zweiten Versuch wacht sie schneller auf. In Phase 2 stoßen sich die Hälften ab und greifen von zwei Seiten an (4f96a26).
- Im Hauptmenü pausiert die Laufzeit, Auswahl und Bestätigen haben dezente Töne, Bedienung auch mit Controller (77aefd6).
- Zehn eigene Bossauftritte mit Kamera, kurzen Wiederholungen und Vorschauen. Der Spieltest wartet auf das Ende der Auftritte (d4fed1b).
- Vollständiger Lauf bis zum Epilog mit zehn Bossen, vier Gebieten der Tiefe und einem Tod. Konterfenster und Haltungsgrenzen angepasst, Ausweichen im Wurzelgewölbe und Schleusengang verbessert und die Phasen der Herzkammer durchgängig erfasst. Messwerte und Abweichungen stehen in BALANCING.md (be98f2b).

- Die Spinnenkönigin setzt sich im östlichen Spinnenhain aus einem Schwarm zusammen. Acht abtrennbare Beine, Netze, Gift und zwölf Jungtiere bilden den Kampf. Erst nach der letzten Spinne gibt es den Spinnenseidenmantel, Sternstahl und die Trophäe, und der Weg zum Schrein des Auges wird frei. Der Spieltest von Kesselstadt zum Schrein endete mit 0 Toden (18b09a9).
- Der Furtplünderer bricht auf der Straße zum Schilfarchiv aus dem Boden. Dornensperren halten beide Ausgänge bis zum Sieg geschlossen. Nach einem Tod beginnt der nächste Versuch am Furt-Schrein. Der Spieltest-Agent hat den Überfall ausgelöst, den Boss besiegt und das Schilfarchiv erreicht (67aa074).
- Der Spieltest-Agent trinkt im Bosskampf ab unter 55 % Leben in sicheren Fenstern, kauft bei Mara bis zum jeweiligen Tranklimit nach, nutzt Vorräte am Raststein und holt vor Ausflügen aus Kesselstadt einen Bar-Buff. Der Bericht erfasst Tode auch in offenen Bosskämpfen. Im Kampagnenvergleich besiegte er den Wurzelwächter mit 0 Toden. Der vorherige Lauf endete dort nach 15 Toden (0334ab1).
- Tiefeneingang am Marktplatz der Aschenwacht. Leiter und freigeschalteter Wurzelaufzug führen dorthin zurück. Frühere Entdeckungen, Fortschritt in der Tiefe und Aufzug-Freischaltungen bleiben im Spielstand erhalten. Abstieg, beide Rückwege und Wiedereinstieg im Browser geprüft (4117b44).
- Bewohner und Hühner bleiben in Kesselstadt. Der Betrunkene bleibt am Casino und die Wachen laufen am Dorfrand. Die Routen hielten in 720 Stichproben Häuserwände, Ladeneingänge und Übergänge frei (e9ed3b9).
- Offene Bosskämpfe, Arenazugänge, Madenlandungen, Brandbomben und Todesgrenzen des Spieltests im Browser geprüft. Die Bossleiste blendet beim Rückzug aus einem offenen Kampf aus (e8c4c37).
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

## Verlauf

- 2026-12-18: Hauptmenü neu gestaltet (Titel in Monospace, Schrein-Motiv, Pfeiltasten), Esc führt ins Hauptmenü und Weiterspielen setzt fort, Spielwelt wird im Hauptmenü nicht gerendert.

- 2026-12-18: Hauptmenü: Spielen (öffnet die Spielstände, dort pro Slot Spielen oder Neues Spiel), Audio, Grafik (Effektstärke, GPU-Darstellung per WebGL, gespeichert in localStorage `codesoul-renderer`), Spielagent. Einstellungen im Menü legen keinen leeren Spielstand an und gehen in ein neues Spiel mit. Smoke- und Spieltest-Skripte klicken jetzt Spielen → Slot (`[data-active-slot]` bzw. `[data-load-slot]`).

- 2026-12-17: Modell der Spinnenkönigin (spider-art.js) mit krabbelnden Mini-Spinnen, abtrennbaren Beinen, Schwarm-Aufbau, Platzen, Netz und Giftfeld.

- 2026-12-17: Schilfwache bewegt sich: läuft bis auf etwa 3,4 heran statt aus 6,8 Entfernung zu werfen, umkreist den Spieler in den Erholungsphasen und hat jetzt eine Laufanimation. Dadurch sieht man sie auch von vorne und von der Seite.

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
