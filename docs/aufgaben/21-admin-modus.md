# 21 · Admin-Modus im Hauptmenü

Empfohlen: mittleres Modell, Aufwand mittel. Werkzeug zum schnellen Anschauen, ändert nichts am normalen Spiel.

## Ziel

Im Hauptmenü ein unauffälliger Eintrag „Admin“. Nach Eingabe eines Passworts startet ein eigener Admin-Spielstand, mit dem man jede Karte, jeden Boss und jede Ausrüstung sofort ansehen kann.

## Passwort

- Das Passwort gilt **nur** für den Admin-Modus. Das restliche Spiel bleibt komplett frei wie bisher: kein Login, keine Abfrage beim Start, bei Spielständen oder irgendwo sonst.
- Das Passwort ist fest vorgegeben. Im Code liegt nur sein SHA-256-Hash `3a94e27f6ac4ab91d7c5e3bb523e9aabdd3687a1ec7519d908c1f02e226d89a5`, nicht das Passwort im Klartext. Prüfung über `crypto.subtle.digest('SHA-256', ...)` auf die Eingabe nach `normalize('NFC')`.
- Groß- und Kleinschreibung zählt. Umlaute müssen funktionieren, auch auf Handy-Tastaturen.
- Nach richtiger Eingabe bleibt der Admin-Modus für die Browsersitzung freigeschaltet (`sessionStorage`), nicht dauerhaft.
- Das ist nur ein Riegel gegen Zufallsbesucher, kein echter Schutz.

## Admin-Spielstand

- Eigener Speicherplatz, getrennt von Spielstand 1–3. Normale Spielstände werden nie angefasst. Kein Laufzeit-Timer, zählt nicht für Bestzeiten.
- Start mit allen Waffen, Rüstungen, Hüten, Umhängen, Talismanen, allen Talenten, vollen Tränken, vielen Talern und Materialien. Alle Gebiete, Abkürzungen und Schreine freigeschaltet.

## Admin-Werkzeuge (eigenes Menü im Spiel, z. B. Taste F1 oder Eintrag im Pausemenü)

- **Gott-Modus:** unendlich Leben, Ausdauer und Mana, an und aus schaltbar.
- **Reisen:** Liste aller Gebiete inklusive Tiefe, Casino, Trophäenzimmer. Ein Klick teleportiert dorthin, wahlweise zum Eingang, Schrein oder Boss.
- **Bosse:** jeden Boss einzeln wiederbeleben oder als besiegt markieren, um Auftritte und Kämpfe erneut zu sehen.
- **Gegner:** alle Gegner im Gebiet entfernen oder neu spawnen. Gegner auf passiv schalten, damit man sich alles in Ruhe ansehen kann.
- **Ansicht:** Zeit verlangsamen (z. B. ×0,25), Kamera-Zoom, Karte komplett aufdecken.
- **Schwierigkeit** jederzeit umschalten.
- Sichtbares kleines „ADMIN“-Abzeichen im HUD, damit man es nie mit einem echten Spielstand verwechselt.

## Nicht kaputt machen

- Smoke-Test, Spieltest-Agent und das Hauptmenü funktionieren unverändert. Der Admin-Eintrag darf die Klickwege der Tests (`#result .primary`, `[data-load-slot]`, `[data-active-slot]`) nicht verschieben.
- Keine Spielstand-Migration nötig, weil der Admin-Stand einen eigenen Schlüssel hat.

## Fertig, wenn

Man im Hauptmenü mit dem Passwort in den Admin-Modus kommt, überall hinreisen kann, unsterblich ist, Bosse neu starten kann und die normalen Spielstände unberührt bleiben.
