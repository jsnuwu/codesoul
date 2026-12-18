# 28 · Spieltest-Agent in zwei Läufe teilen: Retten und Töten

Empfohlen: mittleres Modell, Aufwand mittel. Bewusst ganz am Ende, erst wenn Aufgabe 27 (Mädchen im Kern) und Aufgabe 22 (Ebene 2) fertig und stabil sind.

## Ziel

Bis hierhin wählt der Spieltest-Agent den Pfad nach dem Kern abwechselnd pro Lauf. Danach soll es zwei feste Agenten-Läufe geben, die parallel laufen:

- **Lauf „Retten“:** spielt die Kampagne und wählt im Kern immer Retten, spielt Ebene 2 mit Begleiterin bis zum hellen Ende.
- **Lauf „Töten“:** wählt immer Töten, nutzt die neue Kern-Fähigkeit und spielt bis zum dunklen Ende.

## Umsetzen

- Einstellung für den Pfad im Agenten (`src/playtest-policy.js`, `scripts/playtest/run.mjs`), z. B. `--path save` / `--path kill`. Ohne Angabe bleibt es beim Abwechseln.
- Die nächtliche Prüfung in `.github/workflows/` startet beide Läufe als eigene Jobs (Matrix), damit sie parallel laufen und getrennte Berichte erzeugen.
- Bis zum Kern sind beide Läufe gleich. Optional: einmal bis zum Kern spielen, den Spielstand sichern und beide Läufe ab dort starten, um Zeit zu sparen.
- Jeder Bericht nennt den Pfad im Titel. Fehler, die nur auf einem Pfad auftreten, werden klar so markiert.
- `BALANCING.md` bekommt getrennte Zeiten und Tode für beide Endbosse.
- Im Hauptmenü unter „Spielagent“ kann man den Pfad auswählen, wenn man den Agenten selbst startet.

## Fertig, wenn

Die nächtliche Prüfung beide Pfade getrennt bis zum jeweiligen Ende spielt, beide Berichte erzeugt und beide grün sind.
