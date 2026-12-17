# 2 · Spieltest-Agent heilt sich im Bosskampf

Empfohlen: mittleres Modell, Aufwand normal.

## Problem

Letzter Bericht: 4 von 20 Gebieten, 2 von 7 Bossen. Die Bosse sind bewusst schwer und bleiben so. Der Agent verliert vor allem, weil er sich im Bosskampf kaum heilt.

Ursachen in `src/playtest-policy.js` (etwa Zeile 276–295 und 109):
- Er trinkt nur ohne `threat` und wenn nichts gefährlich ist oder der Boss weiter als 2,65 weg ist und ein Konterfenster offen hat. Im Bosskampf ist fast immer etwas gefährlich, also trinkt er praktisch nie.
- Die Schwelle ist absolut (`hpMax - 27` bzw. `- 41`). Gegen Bosstreffer von 34–47 kommt sie zu spät.
- Rückzug erst unter 50 % Leben und nur einen Schritt weg. Schnelle Bosse holen ihn sofort ein.
- Heiltränke kauft er erst nach, wenn er weniger als 2 hat.

## Umsetzen

- Heilen nach Prozent: im Bosskampf unter etwa 55 %, sonst unter etwa 45 %.
- Gezielt trinken, wenn der Boss in `recovery` ist oder nach einer Ausweichrolle auf Abstand.
- Vor jedem Boss Heiltränke bis zum Limit auffüllen. Bar-Buffs vor Bossen nutzen.
- Begleiter und Rüstungs-Sets sinnvoll einsetzen.
- Im Bericht Tode pro Boss ausgeben.

## Fertig, wenn

- Ein Kampagnenlauf zeigt deutlich weniger Tode pro Boss als vorher, ohne dass Bosswerte geändert wurden.
- Die Zahlen vorher und nachher stehen im Commit.
