import { parseArgs } from 'node:util';
import { openBrowser } from './playtest/browser.mjs';

const { values } = parseArgs({ options: {
  chromium: { type: 'string', default: process.env.CHROMIUM_BIN ?? 'chromium' },
  'no-sandbox': { type: 'boolean', default: false }
} });
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const browser = await openBrowser({ width: 1200, height: 800, binary: values.chromium, noSandbox: values['no-sandbox'], build: true });
const problems = [];
try {
  const page = await browser.page();
  await wait(1500);
  await page.click('#result .primary');
  await wait(3000);
  const view = await page.evaluate(() => {
    const canvas = document.querySelector('canvas');
    return { started: Boolean(document.querySelector('#result')?.hidden), canvas: Boolean(canvas?.width && canvas?.height) };
  });
  if (!view.started) problems.push('Das Startmenü schließt sich nach „Spielen“ nicht.');
  if (!view.canvas) problems.push('Es wird keine Spielfläche gezeichnet.');
  problems.push(...page.errors.map(error => 'JavaScript-Fehler: ' + error));
  await page.close();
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
