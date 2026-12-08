import { readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = file => readFile(new URL(file, root), 'utf8');
const modules = [
  'data', 'math', 'controls', 'landscape', 'cartography', 'save-store', 'audio', 'world', 'debris-art', 'eye-encounter', 'companion', 'bestiary', 'combat', 'item-art', 'playtest-archive', 'interface',
  'world-reveal', 'frontier', 'lighting', 'surface', 'ability-art', 'passage-art', 'rift-art', 'world-art', 'renderer', 'terrain', 'characters', 'glyphs', 'eye', 'game', 'playtest-policy', 'playtest-navigation', 'playtest-state', 'playtest-runner', 'main'
];

const [template, css, ...sources] = await Promise.all([
  read('game.html'),
  read('styles/game.css'),
  ...modules.map(name => read('src/' + name + '.js'))
]);

const bundled = sources.map((source, i) => {
  const script = source
    .replace(/^import .+;\r?$/gm, '')
    .replace(/^export /gm, '')
    .trim();
  return '// src/' + modules[i] + '.js\n' + script;
}).join('\n\n');

const html = template
  .replace('<!doctype html>', '<!doctype html>\n<!-- Generated from game.html, styles/game.css and src/. Run node scripts/build.mjs. -->')
  .replace('<link rel="stylesheet" href="./styles/game.css">', () => '<style>\n' + css + '</style>')
  .replace('<script type="module" src="./src/main.js"></script>', () => '<script type="module">\n' + bundled + '\n</script>');

await writeFile(new URL('index.html', root), html, 'utf8');
