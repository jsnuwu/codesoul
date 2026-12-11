import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const root = process.argv[2] ?? 'playtest-results';
const rows = [];
for (const entry of (await readdir(root, { withFileTypes: true })).filter(entry => entry.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))) {
  const run = JSON.parse(await readFile(join(root, entry.name, 'zusammenfassung.json'), 'utf8').catch(() => 'null'));
  if (!run) {
    rows.push('| ' + entry.name + ' | – | – | – | – | – | keine Zusammenfassung |');
    continue;
  }
  const coverage = run.coverage ?? {};
  rows.push('| ' + run.style + ' | ' + run.plannedEnding + ' | ' + (run.ending ?? 'nicht erreicht') + ' | ' +
    (coverage.areas ?? '–') + ' / ' + (coverage.areasTotal ?? '–') + ' | ' + (coverage.bosses ?? '–') + ' / ' + (coverage.bossesTotal ?? '–') +
    ' | ' + (run.deaths ?? '–') + ' | ' + (run.failure ?? (run.bugs?.length ? run.bugs.join(', ') : run.complete ? 'abgeschlossen' : 'Epilog nicht erreicht')) + ' |');
}
console.log(['## Nächtlicher Playtest', '', '| Stil | Geplantes Ende | Erreichtes Ende | Gebiete | Bosse | Tode | Ergebnis |',
  '|---|---|---|---:|---:|---:|---|', ...rows].join('\n'));
