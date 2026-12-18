# 26 · Erfolge

Empfohlen: mittleres Modell, Aufwand mittel. Später auf Steam-Erfolge übertragbar.

## Umsetzen

- Etwa 30–40 Erfolge in einer Liste in `src/config/data.js` (`achievements`) mit Name, Beschreibung, Symbol und ob er geheim ist, bis man ihn hat.
- Arten:
  - **Fortschritt:** jedes Gebiet betreten, jeden Boss besiegen, beide Enden sehen, Ebene 2 erreichen.
  - **Können:** Boss ohne Treffer, Boss nur mit Fäusten, Madenmutter auf Schwer, Furtplünderer unter 60 Sekunden, 10 Paraden in Folge.
  - **Sammeln:** alle Waffen, alle Hüte und Umhänge, alle Kisten eines Gebiets.
  - **Kurios:** vom Banditen bestohlen werden und ihn trotzdem kriegen, im Casino gewinnen, 100-mal ausweichen.
- Freischalten mit kurzer Einblendung (Symbol, Name, Ton), nicht während eines Bosskampfs, sondern danach.
- Eigener Menüpunkt „Erfolge“ im Hauptmenü mit Fortschritt (z. B. 12 / 36), freigeschaltete farbig, geheime als „???“.
- Erfolge gelten pro Browser für alle Spielstände, nicht pro Spielstand. Eigener Speicher-Schlüssel, nicht im Profil.
- Admin-Spielstand schaltet keine Erfolge frei.
- Spieltest-Agent: Bericht listet, welche Erfolge im Lauf freigeschaltet wurden.

## Fertig, wenn

Erfolge im Spiel freigeschaltet und angezeigt werden, das Menü den Fortschritt zeigt, Admin-Modus nichts freischaltet und Tests grün sind.
