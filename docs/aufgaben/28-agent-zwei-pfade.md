# 28 · Spieltest-Agent in zwei Läufe teilen: Retten und Töten

Empfohlen: mittleres Modell, Aufwand mittel. Bewusst ganz am Ende, erst wenn Aufgabe 27 (Mädchen im Kern) und Aufgabe 22 (Ebene 2) fertig und stabil sind.

## Ziel

Bis hierhin wählt der Spieltest-Agent den Pfad nach dem Kern abwechselnd pro Lauf. Danach soll es zwei feste Agenten-Läufe geben, die parallel laufen:

- **Lauf „Retten“:** spielt die Kampagne und wählt im Kern immer Retten, spielt Ebene 2 mit Begleiterin bis zum hellen Ende.
- **Lauf „Töten“:** wählt immer Töten, nutzt die neue Kern-Fähigkeit und spielt bis zum dunklen Ende.

## Umsetzen

- Einstellung für den Pfad im Agenten (`src/playtest/playtest-policy.js`, `scripts/playtest/run.mjs`), z. B. `--path save` / `--path kill`. Ohne Angabe bleibt es beim Abwechseln.
- Die nächtliche Prüfung in `.github/workflows/` startet beide Läufe als eigene Jobs (Matrix), damit sie parallel laufen und getrennte Berichte erzeugen.
- Bis zum Kern sind beide Läufe gleich. Optional: einmal bis zum Kern spielen, den Spielstand sichern und beide Läufe ab dort starten, um Zeit zu sparen.
- Jeder Bericht nennt den Pfad im Titel. Fehler, die nur auf einem Pfad auftreten, werden klar so markiert.
- `BALANCING.md` bekommt getrennte Zeiten und Tode für beide Endbosse.
- **Splitscreen im Hauptmenü unter „Spielagent“:** Beide Agenten laufen gleichzeitig nebeneinander, links „Retten“, rechts „Töten“. Jede Hälfte zeigt ihr eigenes Spielbild mit Gebiet, Leben, Laufzeit und letzter Aktion. Am Handy untereinander. Optional kann man eine Hälfte groß ziehen oder nur einen Pfad starten.
- Beide Hälften nutzen getrennte Spielstände, damit sie sich nicht gegenseitig überschreiben. Wenn die Leistung nicht reicht, rendert die gerade nicht fokussierte Hälfte mit weniger Bildern pro Sekunde.

## Fertig, wenn

Die nächtliche Prüfung beide Pfade getrennt bis zum jeweiligen Ende spielt, beide Berichte erzeugt und beide grün sind, und man beide Agenten im Splitscreen nebeneinander zuschauen kann.
