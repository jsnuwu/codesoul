import { parseArgs } from 'node:util';
import { openBrowser } from './playtest/browser.mjs';
import { areas } from '../src/config/data.js';

const { values } = parseArgs({ options: {
  chromium: { type: 'string', default: process.env.CHROMIUM_BIN ?? 'chromium' },
  'no-sandbox': { type: 'boolean', default: false },
  width: { type:'string', default:'1200' },
  height: { type:'string', default:'800' }
} });
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const browser = await openBrowser({ width: Number(values.width), height: Number(values.height), binary: values.chromium, noSandbox: values['no-sandbox'], build: true, forceSoftwareWebGL: true });
const problems = [];
const meadow=areas.find(area=>area.id==='meadow');
if(!meadow || !meadow.entry || !meadow.campfire || meadow.treasure.length!==2 ||
   meadow.treasure.some(chest=>!chest.randomLoot) ||
   meadow.encounter.some(foe=>Math.hypot(foe.x-meadow.entry.x,foe.y-meadow.entry.y)<8.5))
  problems.push('Der Start der Mooswiese ist nicht sicher oder hat nicht zwei Zufallstruhen.');
if(areas.some(area=>!Array.isArray(area.lootTable)||!area.lootTable.length))
  problems.push('Mindestens ein Gebiet hat keine Beutetabelle.');
if(!areas.some(area=>area.id==='meadow') || !areas.find(area=>area.id==='meadow').lootTable)
  problems.push('Die Mooswiese hat keine gültige Beutetabelle.');
try {
  for (const slot of [1, 2]) {
    const page = await browser.page({ search: '?renderer=webgl', disableWebGL: slot === 2 });
    try {
      await page.click('#result .primary');
      await page.click(slot === 1 ? '[data-active-slot]' : '[data-load-slot="2"]');
      await page.evaluate(() => document.querySelector('#menu:not([hidden]) [data-difficulty="normal"]')?.click());
      let rendered = false;
      for (let attempt = 0; attempt < 30 && !rendered; attempt++) {
        await wait(100);
        const ready = await page.evaluate(slot => {
          if (!document.querySelector('#result')?.hidden || !document.querySelector('#menu')?.hidden) return false;
          const canvas = document.querySelector('#gameCanvas');
          const gpu = document.querySelector('.pixi-scene:not([hidden])');
          return slot === 1 ? canvas.dataset.renderer === 'webgl' && Boolean(gpu?.width > 1)
            : !gpu && canvas.width > 1;
        }, slot);
        if (!ready) continue;
        if(await page.evaluate(()=>document.querySelector('#areaName')?.textContent)!=='Mooswiese')
          problems.push('Ein neuer Lauf startet nicht auf der Mooswiese.');
        const screenshot = await page.screenshot();
        rendered = await page.evaluate(async png => {
          const image = new Image();
          image.src = 'data:image/png;base64,' + png;
          await image.decode();
          const canvas = document.createElement('canvas');
          canvas.width = 100;
          canvas.height = 65;
          const context = canvas.getContext('2d');
          // Crop the HUD and touch controls out of the sample.
          context.drawImage(image,image.width*.28,image.height*.23,image.width*.44,image.height*.49,0,0,100,65);
          const { data } = context.getImageData(0,0,100,65);
          const colors = new Set();
          for (let i = 0; i < data.length; i += 28) {
            if (data[i + 3]) colors.add(data[i] * 65536 + data[i + 1] * 256 + data[i + 2]);
            if (colors.size >= 24) return true;
          }
          return false;
        }, screenshot.toString('base64'));
      }
      if (!rendered) problems.push('Spielstand ' + slot + ' zeigt nach dem Start keine gezeichnete Spielwelt.');
      if (slot === 1 && rendered) {
        const lost = await page.evaluate(() => {
          const canvas = document.querySelector('.pixi-scene');
          const context = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
          const extension = context?.getExtension('WEBGL_lose_context');
          extension?.loseContext();
          return Boolean(extension);
        });
        if (!lost) problems.push('Der WebGL-Kontextverlust konnte nicht ausgelöst werden.');
        let fallback = false;
        for (let attempt = 0; lost && attempt < 20 && !fallback; attempt++) {
          await wait(100);
          fallback = await page.evaluate(() => {
            if (document.querySelector('.pixi-scene') || document.querySelector('#gameCanvas').dataset.renderer) return false;
            const ctx = document.querySelector('#gameCanvas').getContext('2d');
            return ctx.getImageData(0,0,1,1).data[3] === 255;
          });
        }
        if (lost && !fallback) problems.push('Nach WebGL-Kontextverlust fehlt der Canvas-Fallback.');
      }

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
