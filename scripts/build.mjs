import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const root = new URL('../', import.meta.url);
const read = file => readFile(new URL(file, root), 'utf8');
const check = process.argv.includes('--check');
const modules = [
  'data', 'math', 'controls', 'landscape', 'cartography', 'save-store', 'audio', 'world', 'debris-art', 'eye-encounter', 'eye-finale', 'venue-art', 'encounter-art', 'hud-art', 'prop-art', 'nature-art', 'foe-art', 'biome-art', 'world-extra-art', 'companion', 'bestiary', 'combat', 'weapon-models', 'item-art', 'playtest-archive', 'interface',
  'world-reveal', 'frontier', 'lighting', 'surface', 'ability-art', 'passage-art', 'rift-art', 'world-art', 'relic-art', 'renderer', 'terrain', 'characters', 'glyphs', 'eye', 'game', 'playtest-policy', 'playtest-navigation', 'playtest-state', 'playtest-runner', 'main'
];

const [template, css, ...sources] = await Promise.all([
  read('game.html'),
  read('styles/game.css'),
  ...modules.map(name => read('src/' + name + '.js'))
]);

const scripts = sources.map(source => source
  .replace(/^import .+;\r?$/gm, '')
  .replace(/^export /gm, '')
  .trim());

const declarations = new Map();
scripts.forEach((script, i) => {
  for (const [, name] of script.matchAll(/^(?:async\s+)?(?:function\*?|class|const|let|var)\s+([A-Za-z_$][\w$]*)/gm)) {
    if (declarations.has(name)) {
      console.error('Doppelte Deklaration „' + name + '“ in src/' + declarations.get(name) + '.js und src/' + modules[i] + '.js');
      process.exitCode = 1;
    } else declarations.set(name, modules[i]);
  }
});

const bundled = scripts.map((script, i) => '// src/' + modules[i] + '.js\n' + script).join('\n\n');

const directory = await mkdtemp(join(tmpdir(), 'codesoul-'));
try {
  await writeFile(join(directory, 'bundle.mjs'), bundled, 'utf8');
  await promisify(execFile)(process.execPath, ['--check', join(directory, 'bundle.mjs')]);
} catch (error) {
  console.error(error.stderr || error.message);
  process.exitCode = 1;
} finally {
  await rm(directory, { recursive: true, force: true });
}
if (process.exitCode) process.exit();

const html = template
  .replace('<!doctype html>', '<!doctype html>\n<!-- Generated from game.html, styles/game.css and src/. Run node scripts/build.mjs. -->')
  .replace('<link rel="stylesheet" href="./styles/game.css">', () => '<style>\n' + css + '</style>')
  .replace('<script type="module" src="./src/main.js"></script>', () => '<script type="module">\n' + bundled + '\n</script>');

if (check) {
  if ((await read('index.html')) !== html) {
    console.error('index.html ist veraltet. Führe node scripts/build.mjs aus und committe das Ergebnis.');
    process.exit(1);
  }
  console.log('index.html ist aktuell.');
} else await writeFile(new URL('index.html', root), html, 'utf8');
