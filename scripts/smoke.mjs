import { parseArgs } from 'node:util';
import { openBrowser } from './playtest/browser.mjs';

const { values } = parseArgs({ options: {
  chromium: { type: 'string', default: process.env.CHROMIUM_BIN ?? 'chromium' },
  'no-sandbox': { type: 'boolean', default: false },
  width: { type:'string', default:'1200' },
  height: { type:'string', default:'800' }
} });
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const browser = await openBrowser({ width: Number(values.width), height: Number(values.height), binary: values.chromium, noSandbox: values['no-sandbox'], build: true });
const problems = [];
try {
  for (const slot of [1, 2]) {
    const page = await browser.page();
    try {
      if (slot === 2) await page.click('.start-saves');
      await page.click(slot === 1 ? '#result .primary' : '[data-load-slot="2"]');
      let rendered = false;
      for (let attempt = 0; attempt < 30 && !rendered; attempt++) {
        await wait(100);
        rendered = await page.evaluate(() => {
          if (!document.querySelector('#result')?.hidden || !document.querySelector('#menu')?.hidden) return false;
          const canvas = document.querySelector('canvas');
          const context = canvas?.getContext('2d');
          if (!context || !canvas.width || !canvas.height) return false;
          const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
          const colors = new Set();
          for (let i = 0; i < data.length; i += 4 * 137) {
            if (data[i + 3]) colors.add(data[i] * 65536 + data[i + 1] * 256 + data[i + 2]);
            if (colors.size >= 24) return true;
          }
          return false;
        });
      }
      if (!rendered) problems.push('Spielstand ' + slot + ' zeigt nach dem Start keine gezeichnete Spielwelt.');
      problems.push(...page.errors.map(error => 'Spielstand ' + slot + ' · JavaScript-Fehler: ' + error));
    } finally {
      await page.close();
    }
  }
} catch (error) {
  problems.push(error.message);
} finally {
  await browser.close();
}
if (problems.length) {
  console.error('index.html startet nicht sauber:\n- ' + problems.join('\n- '));
  process.exit(1);
}
console.log('index.html startet ohne Fehler.');
