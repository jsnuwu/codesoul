import { mkdir, open, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { openBrowser } from './browser.mjs';
import { chooseAction, createPlaytestPlan, modelStrategy, playtestEndings, playtestStyles, playtestModes } from './policy.mjs';
import { playtestConsequences, playtestLogState, playtestExplorationReport } from '../../src/playtest/playtest-state.js';
import { bossIndex } from '../../src/config/data.js';

const { values } = parseArgs({ options: {
  steps: { type: 'string', default: '9000' },
  output: { type: 'string' },
  chromium: { type: 'string', default: process.env.CHROMIUM_BIN ?? 'chromium' },
  'no-sandbox': { type: 'boolean', default: false },
  'all-bosses': { type: 'boolean', default: false },
  model: { type: 'string' },
  'fail-on-bug': { type: 'boolean', default: false },
  'require-completion': { type: 'boolean', default: false },
  mode: { type: 'string', default: 'campaign' },
  style: { type: 'string', default: 'entdecker' },
  ending: { type: 'string', default: 'share' },
  'max-deaths': { type: 'string', default: '2' },
  help: { type: 'boolean', default: false }
} });
if (values.help) {
  console.log('node scripts/playtest/run.mjs [--steps 9000] [--mode campaign|explore] [--style ' + Object.keys(playtestStyles).join('|') + '] [--ending ' +
    playtestEndings.join('|') + '] [--max-deaths 2] [--output PFAD] [--chromium PFAD] [--model NAME] [--no-sandbox] [--fail-on-bug] [--require-completion] [--all-bosses]');
  process.exit(0);
}
const steps = Number(values.steps);
if (!Number.isInteger(steps) || steps < 1 || steps > 20000) throw new Error('--steps muss zwischen 1 und 20000 liegen.');
const maxDeaths = Number(values['max-deaths']);
if (!Number.isInteger(maxDeaths) || maxDeaths < 0) throw new Error('--max-deaths muss eine ganze Zahl ab 0 sein.');
if (!playtestModes.includes(values.mode)) throw new Error('--mode muss campaign oder explore sein.');
if (!playtestStyles[values.style]) throw new Error('--style muss einer von ' + Object.keys(playtestStyles).join(', ') + ' sein.');
if (!playtestEndings.includes(values.ending)) throw new Error('--ending muss einer von ' + playtestEndings.join(', ') + ' sein.');
if (values.model && !process.env.OPENAI_API_KEY) throw new Error('--model benötigt OPENAI_API_KEY.');
const started = new Date();
const out = resolve(values.output ?? join('playtest-results', started.toISOString().replaceAll(':', '-')));
await mkdir(out, { recursive: true });

const journal = await open(join(out, 'ereignisse.ndjson'), 'w');
const events = [], bugs = [], observations = [], proposals = [];
let logWrites = Promise.resolve();
function log(type, payload) {
  const event = { id: events.length + 1, type, ...payload };
  events.push(event);
  logWrites = logWrites.then(() => journal.write(JSON.stringify(event) + '\n'));
  return event;
}
const screenshot = async (page, file) => {
  await writeFile(join(out, file), await page.screenshot());
  return file;
};
let browser;
let failure;
let summary = {};
try {
  browser = await openBrowser({ width: 1200, height: 800, binary: values.chromium, noSandbox: values['no-sandbox'] });
  const saveAttempts = [];
  for (let attempt = 1; attempt <= 2; attempt++) {
    const page = await browser.page();
    try {
      await page.click('#result .primary');
      await page.click('[data-load-slot="2"]');
      await page.evaluate(() => document.querySelector('#menu:not([hidden]) [data-difficulty="normal"]')?.click());
      const state = await page.advance(100);
      const success = state.active && state.menu === '';
      const image = !success && attempt === 1 ? await screenshot(page, 'spielstand-slot.png') : null;
      const event = log('save-slot', { attempt, success, errors: [...page.errors], menu: state.menu, screenshot: image });
      saveAttempts.push(event);
      if (success) break;
    } catch (error) {
      saveAttempts.push(log('save-slot', { attempt, success: false, errors: [error.message, ...page.errors] }));
    } finally { await page.close(); }
  }
  const repeated = saveAttempts.length === 2 && saveAttempts.every(attempt => !attempt.success) &&
    saveAttempts[0].errors.some(error => saveAttempts[1].errors.includes(error));
  if (repeated) {
    bugs.push({
      title: 'Neuer Spielstand in Slot 2 startet nicht',
      reproduction: 'Frisches Browserprofil öffnen → Spielstände → Neues Spiel in Slot 2.',
      expected: 'Das Menü schließt sich und die Mooswiese startet.',
      actual: saveAttempts[0].errors[0] ?? 'Das Spielstandmenü bleibt offen.',
      refs: saveAttempts.map(attempt => attempt.id),
      screenshot: saveAttempts[0].screenshot
    });
  } else if (saveAttempts.some(attempt => !attempt.success)) {
    observations.push({ title: 'Spielstandprüfung fehlgeschlagen', text: 'Der Fehler ließ sich nicht identisch wiederholen.', refs: saveAttempts.map(a => a.id) });
  }

  const page = await browser.page();
  try {
    await page.click('#result .primary');
    await page.click('[data-active-slot]');
    await page.evaluate(() => document.querySelector('#menu:not([hidden]) [data-difficulty="normal"]')?.click());
    const before = await page.advance(100);
    const explored = new Set([before.area]);
    const planning = { style: values.style, ending: values.ending, mode: values.mode, allBosses: values['all-bosses'] };
    let plan = createPlaytestPlan(planning);
    const areaTime = {}, areaDeaths = {}, fights = {}, progression = {};
    let potions = 0;
    const map = await page.keys(['m'], 50);
    const mapShot = map.menu === 'map' ? await screenshot(page, 'karte.png') : null;
    const mapEvent = log('map', { success: map.menu === 'map', state: map, screenshot: mapShot });
    await page.keys(['Escape'], 50);
    let state = await page.read();
    let strategy = 'weiter', modelRequests = 0, deaths = 0, attacks = 0, dodges = 0, damage = 0, shrineEvent = 0, travelEvent = 0;
    for (let turn = 0; turn < steps; turn++) {
      if (!state.active) {
        const fallen = state;
        state = await page.advance(920);
        if (!state.result || state.active) break;
        deaths++;
        areaDeaths[fallen.region] = (areaDeaths[fallen.region] ?? 0) + 1;
        if (fallen.bossFight && fights[fallen.bossFight.id]) fights[fallen.bossFight.id].deaths++;
        log('death', { state, screenshot: deaths === 1 ? await screenshot(page, 'tod.png') : null });
        if (deaths > maxDeaths) break;
        await page.click('#result .primary');
        state = await page.advance(50);
        plan = createPlaytestPlan({ ...planning, survey: plan.survey, retries: deaths });
        if(values.style==='speedrun' && deaths===1)
          log('strategy', { strategy: 'Vor dem nächsten Versuch Ausrüstung und Rastplätze sichern' });
        continue;
      }
      if (values.model && turn % 24 === 0 && modelRequests < 3) {
        modelRequests++;
        try {
          strategy = await modelStrategy(values.model, state);
          log('strategy', { strategy, model: values.model });
        } catch (error) {
          log('model-fallback', { reason: error.message });
          strategy = 'weiter';
        }
      }
      const action = chooseAction(state, plan, strategy);
      for (const { type, ...stuck } of plan.events.splice(0)) log(type, stuck);
      const previous = state;
      attacks += Number(action.keys.includes('j'));
      dodges += Number(action.keys.includes(' '));
      try{
      if(action.click){
        await page.click('#menuContent '+action.click);
        state=await page.advance(action.ms);
      }else state = await page.keys(action.keys, action.ms);
      }catch(error){
        const crash = log('crash', { action, area: previous.area, error: error.message, errors: [...page.errors] });
        bugs.push({ title: 'Spiel stürzt in ' + previous.region + ' ab',
          reproduction: 'Freier Lauf · letzte Aktion: ' + action.name + ' in ' + previous.region + '.',
          expected: 'Das Spiel läuft weiter.', actual: error.message.split('\n')[0], refs: [crash.id] });
        state = previous;
        break;
      }
      const lost = Math.max(0, previous.player.hp - state.player.hp);
      const drunk = Math.max(0, (previous.stock.heal ?? 0) - (state.stock.heal ?? 0));
      damage += lost;
      potions += drunk;
      areaTime[previous.region] = (areaTime[previous.region] ?? 0) + Math.max(0, state.ms - previous.ms);
      const activeBoss = previous.bossFight ?? state.bossFight;
      if (activeBoss) {
        const fight = fights[activeBoss.id] ??= { name: activeBoss.boss, area: previous.region, start: previous.ms,
          end: null, duration: 0, damage: 0, deaths: 0, potions: 0, weaponCount: previous.weaponCount };
        if(fight.end===null && !previous.bossArrival) fight.duration+=Math.max(0,state.ms-previous.ms);
        fight.damage += lost;
        fight.potions += drunk;
      }
      const event = log('action', { action, state:playtestLogState(state) });
      for (const { type, ...effect } of playtestConsequences(previous, state, action)) {
        if (type === 'boss' && fights[effect.boss]) fights[effect.boss].end = state.ms;
        log(type, effect);
      }
      if (!previous.shrine.active && state.shrine.active && previous.area === state.area) shrineEvent ||= event.id;
      if (previous.area !== state.area) {
        progression[previous.region] ??= progressionSample(previous);
        explored.add(state.area);
        travelEvent ||= event.id;
        log('region', { from: previous.area, to: state.area, screenshot: await screenshot(page, state.area + '.png') });
      }
      if (state.ending && state.menu === 'epilogue') break;
    }
    progression[state.region] ??= progressionSample(state);
    const stuck = events.filter(event => event.type === 'stuck');
    for (const [region, entries] of Object.entries(Object.groupBy(stuck, event => event.region)))
      observations.push({ title: 'Hänger in ' + region,
        text: entries.map(event => event.message + ' (' + event.reason + (event.notice ? ' · Hinweis: „' + event.notice + '“' : '') + ')').join(' · '),
        refs: entries.map(event => event.id) });
    const last = log('last', { state, screenshot: await screenshot(page, 'spielende.png'), errors: page.errors });
    if (page.errors.length && !bugs.some(bug => bug.title.startsWith('Spiel stürzt'))) bugs.push({
      title: 'Unbehandelter JavaScript-Fehler im freien Lauf',
      reproduction: 'Ereignisprotokoll des freien Laufs bis zum letzten Spielbildschirm prüfen.',
      expected: 'Der Browser meldet im laufenden Spiel keine unbehandelten Fehler.',
      actual: [...new Set(page.errors)].join(' | '),
      refs: [last.id],
      screenshot: last.screenshot
    });
    summary = { area: state.region, areas: [...explored], ms: state.ms, attacks, dodges, deaths, damage, potions,
      ending: state.ending ?? null, complete: Boolean(state.ending && state.menu === 'epilogue'), coverage: state.coverage, survey: playtestExplorationReport(state, plan), balancing: { areaTime, areaDeaths, fights, progression } };
    for (const death of events.filter(event=>event.type==='death' && event.state.fatalAttack))
      observations.push({ title: 'Tödlicher Treffer in ' + death.state.region, text: death.state.fatalAttack, refs:[death.id] });
    if (mapEvent.success) observations.push({ title: 'Karte erreichbar',
      text: 'Der Agent konnte die Karte über M öffnen und danach die Erkundung fortsetzen.', refs: [mapEvent.id] });
    if (shrineEvent) observations.push({ title: 'Erster Rastschrein erreichbar',
      text: 'Der Agent erreichte und aktivierte den Schrein über reguläre Eingaben.', refs: [shrineEvent] });
    observations.push({ title: travelEvent ? 'Gebietsübergang erreicht' : 'Erstes Reiseziel im Lauf nicht erreicht',
      text: travelEvent ? 'Der Agent hat das Startgebiet zu Fuß verlassen.' :
        'Der Lauf endete im Startgebiet. Das ist eine Beobachtung des Agenten und allein kein Beleg für einen blockierten Weg.',
      refs: [travelEvent || last.id] });
    for (const [type,title] of [['loot','Beutefunde'],['potion','Benutzte Tränke'],['rest','Heilung am Rastschrein'],
      ['purchase','Einkäufe'],['bank','Bankbesuche'],['forge','Aufwertungen'],['ranged','Bogenschüsse'],['equip','Ausrüstung gewechselt'],['talent','Talente gelernt'],['boss','Bosse besiegt'],
      ['bandit-theft','Bandit Diebstähle'],['bandit-recovered','Zurückgeholte Banditbeute']]) {
      const matching=events.filter(event=>event.type===type);
      if(matching.length) observations.push({title,text:matching.map(event=>event.message).join(' · '),
        refs:matching.map(event=>event.id)});
    }
    for(const dialogue of events.filter(event=>['dialogue','quest','companion','ending'].includes(event.type))){
      observations.push({title:dialogue.message,text:dialogue.lines?.join(' ')||'Im Spiel bestätigt.',
        refs:[dialogue.id]});
    }
    proposals.push({ title: 'Wegweiser am ersten Rastschrein mit Einsteigern prüfen',
      text: 'In einem A/B-Playtest messen, ob ein sichtbarer Abzweig am Schrein die Zeit bis zur Furt verkürzt.',
      refs: [shrineEvent || last.id] });
    if (damage > 0) proposals.push({ title: 'Kampfhinweise für den ersten Treffer vergleichen',
      text: 'In weiteren Läufen prüfen, ob eine gut sichtbare Warnung die Zahl eingesteckter Treffer senkt.',
      refs: [last.id] });
  } finally { await page.close(); }
} catch (error) {
  failure = error;
  log('runner-error', { error: error.message });
} finally {
  await browser?.close().catch(error => { failure ??= error; });
}

function progressionSample(state) {
  return { weapon: state.weapon.name, damage: state.weapon.totalDamage, grade: state.weapon.grade,
    level: state.weapon.level, weapons: state.weaponCount, coins: state.coins, hits: state.estimatedHits };
}

function balancingSection({ balancing: { areaTime, areaDeaths, fights, progression }, potions, ending }) {
  const seconds = ms => (ms / 1000).toFixed(1) + ' s';
  const areas = Object.entries(areaTime);
  const hitRange = hits => !hits.length ? '—' : Math.min(...hits) + '–' + Math.max(...hits);
  return ['## Balancing', '',
    'Ende erreicht: ' + (ending ?? 'nein') + ' · Heiltränke getrunken: ' + potions, '',
    '| Gebiet | Spielzeit | Tode |', '|---|---:|---:|',
    ...areas.map(([area, ms]) => '| ' + area + ' | ' + seconds(ms) + ' | ' + (areaDeaths[area] ?? 0) + ' |'), '',
    'Waffenstand beim ersten Verlassen des Gebiets. Die Trefferzahl schätzt saubere Grundangriffe ohne Konter, Rüstungsschutz und Waffeneffekt.', '',
    '| Gebiet | Waffe | Stufe / Aufwertung | Grundschaden | Waffen | Taler | Treffer normal | Treffer Elite |',
    '|---|---|---:|---:|---:|---:|---:|---:|',
    ...Object.entries(progression).map(([area, sample]) => '| ' + area + ' | ' + sample.weapon + ' | ' +
      sample.grade + ' / +' + sample.level + ' | ' + sample.damage + ' | ' + sample.weapons + ' | ' + sample.coins +
      ' | ' + hitRange(sample.hits.normal) + ' | ' + hitRange(sample.hits.elite) + ' |'), '',
    '| Boss | Gebiet | Kampfdauer | Schaden erlitten | Tode | Heiltränke | Waffen bei Eintritt |', '|---|---|---:|---:|---:|---:|---:|',
    ...Object.values(fights).map(fight => '| ' + fight.name + ' | ' + fight.area + ' | ' +
      (fight.end === null ? 'nicht besiegt' : seconds(fight.duration)) + ' | ' + Math.round(fight.damage) + ' | ' +
      fight.deaths + ' | ' + fight.potions + ' | ' + fight.weaponCount + ' |'), ''];
}

const refs = item => item.refs.map(id => '#' + id).join(', ');
const entries = items => items.length ? items.map(item =>
  '- **' + item.title + '** — ' + item.text + ' (Log ' + refs(item) + ')').join('\n') : 'Keine Einträge.';
const markdown = [
  '# Codesoul · Playtest', '',
  'UTC ' + started.toISOString(),
  values.model ? 'Strategie mit optionalem Modell ' + values.model + ' und lokaler Spielsteuerung.' :
    'Regelbasierte Spielsteuerung im isolierten Chromium.',
  'Der Agent nutzt Spieltelemetrie und bedient das Spiel über reguläre Eingaben. Die simulierte Spielzeit ist kein Leistungsbenchmark.',
  'Modus **' + (values.mode==='explore'?'Erkundung':'Hauptpfad') + '** · Spielstil **' + playtestStyles[values.style].name + '** · geplantes Ende **' + values.ending + '** · bis zu ' + maxDeaths + ' Neustarts nach einem Tod.', '',
  failure ? '**Lauf abgebrochen.** ' + failure.message :
    'Ende in **' + summary.area + '** nach ' + (summary.ms / 1000).toFixed(1) + ' Spielsekunden. ' +
    summary.areas.length + ' Gebiete, ' + summary.attacks + ' Angriffsversuche, ' + summary.dodges +
    ' Rollversuche, ' + summary.deaths + ' Tode, ' + Math.round(summary.damage) + ' verlorene LP.', '',
  ...(summary.coverage ? ['## Abdeckung', '',
    '- Gebiete — ' + summary.coverage.areas + ' / ' + summary.coverage.areasTotal +
      (summary.coverage.missing.length ? ' · fehlt: ' + summary.coverage.missing.join(', ') : ''),
    '- Bosse — ' + summary.coverage.bosses + ' / ' + summary.coverage.bossesTotal,
    '- Offene Orte — ' + (summary.coverage.open.join(', ') || 'keine'),
    '- Offene Kisten — ' + (summary.coverage.loot.join(', ') || 'keine'), ''] : []),
  ...(summary.survey ? ['## Erkundung', '',
    ...summary.survey.map(item=>'- '+item.area+' · '+item.name+' · '+
      ({done:'Gefunden',blocked:'Versucht, offen geblieben',noticed:'Bemerkt, offen geblieben',unseen:'Nicht bemerkt'}[item.status])), ''] : []),
  ...(summary.balancing ? balancingSection(summary) : []),
  '## Reproduzierte Bugs', '',
  bugs.length ? bugs.map(bug => [
    '### ' + bug.title, '',
    '- Schritte — ' + bug.reproduction,
    '- Erwartet — ' + bug.expected,
    '- Beobachtet — `' + bug.actual.replaceAll('`', "'") + '`',
    '- Belege — Log ' + refs(bug) + (bug.screenshot ? ' · [Screenshot](' + bug.screenshot + ')' : '')
  ].join('\n')).join('\n\n') : 'Keine Bugs in den ausgeführten Prüfungen reproduziert.', '',
  '## Spielerfahrung', '', entries(observations), '',
  '## Mögliche Weiterentwicklungen', '', entries(proposals), '',
  '## Dateien', '',
  '- [Ereignisprotokoll](ereignisse.ndjson)',
  '- [Zusammenfassung](zusammenfassung.json)',
  ...(events.some(event => event.type === 'last') ? ['- [Letzter Spielbildschirm](spielende.png)'] : []), ''
].join('\n');
await writeFile(join(out, 'bericht.md'), markdown);
await writeFile(join(out, 'zusammenfassung.json'), JSON.stringify({ mode: values.mode, style: values.style, plannedEnding: values.ending,
  failure: failure?.message ?? null, bugs: bugs.map(bug => bug.title), ...summary }, null, 2) + '\n');
await logWrites;
await journal.close();
console.log(join(out, 'bericht.md'));
if (failure) {
  console.error(failure.message);
  process.exitCode = 1;
} else if (values['fail-on-bug'] && bugs.length) process.exitCode = 2;
else if (values['require-completion'] && !summary.complete) {
  console.error('Epilog nicht erreicht · ' + summary.coverage.areas + '/' + summary.coverage.areasTotal +
    ' Gebiete · ' + summary.coverage.bosses + '/' + summary.coverage.bossesTotal + ' Bosse.');
  process.exitCode = 3;
} else if (values['all-bosses']) {
  const missing = Object.entries(bossIndex).filter(([id]) => !summary.balancing.fights[id]?.end);
  if(missing.length){
    console.error('Offen im Bossbericht · ' + missing.map(([,boss]) => boss.foe.name).join(' · '));
    process.exitCode = 3;
  }
}
