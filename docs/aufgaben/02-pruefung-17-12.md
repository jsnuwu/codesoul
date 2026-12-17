# 2 · Änderungen vom 17.12. im Browser prüfen

Empfohlen: mittleres Modell, Aufwand niedrig. Nur gezielt prüfen und kleine Fehler beheben.

Diese Änderungen sind eingebaut, wurden aber noch nicht im Browser angesehen:

- **Furtplünderer und Madenmutter kämpfen frei ohne Arena** (`bossRooms.ford` und `depthGrubs` entfernt).
  - Neuer offener Kampf in `src/world.js` (`openFight`, `openSeen`): Ankündigung beim ersten Kontakt, Kampfmusik, solange der Boss in der Nähe ist.
  - Prüfen: Ankündigung, Musik, Bossleiste, Rückweg nach einem Tod.
  - Die Teilung der Madenmutter im offenen Gelände (`splitPoint`, `safeLanding` in depth-combat.js): Hälften und gespuckte Maden landen nur auf begehbarem Boden.
- **Größere Arenen**, die Wände werden aus `bounds` gebaut:
  - Schilfwache 10 × 10,5, Säulen und Felsen entfernt, Truhe vor dem Tor.
  - Tod 9 × 13,5, Grab nach x 4.05 verlegt, Basaltfels aus der Arena.
  - Wurzelwächter 10,8 × 11,2, Käfer vor die Arena.
  - Prüfen: Nichts steckt in Wänden, die Tore sind erreichbar, die Bosse starten mittig, der Agent findet hinein.
- **Furtplünderer:** bossPacing life 1.3, posture 260 (vorher rund 900 Leben gegen Startausrüstung). Startpunkt weiter weg von Maras Warenballen.
- **Schilfwache bewegt sich** (`updateHuntBoss` in bestiary.js, `reedWarden` mit `walk`): Sie läuft heran, umkreist in den Erholungsphasen und hat eine Laufanimation. Prüfen: Sie läuft nicht in Wände und bleibt gut ausweichbar.
- **Brandbombe** explodiert vor der Wand und trifft nur Gegner mit freier Linie (`openLine` in combat.js).
- **Spieltest-Runner** bricht erst nach 6 Toden im selben Gebiet oder 15 insgesamt ab, mit „stuck“-Ereignis.

## Fertig, wenn

Alle Punkte einmal im Browser gesehen sind und gefundene Fehler behoben oder als neue Aufgabe eingetragen sind.
