import { Game } from '../../src/game.js';
import { areas } from '../../src/data.js';

let clock = 0;
let callback;
Object.defineProperty(performance, 'now', { value: () => clock });
window.requestAnimationFrame = (draw) => { callback = draw; return 1; };

const game = new Game(document.querySelector('canvas'));
game.start();
const round = value => Math.round(value * 100) / 100;
const point = ({ x, y }) => ({ x: round(x), y: round(y) });
const directions = [
  ['ds', 0], ['s', Math.PI / 4], ['as', Math.PI / 2], ['a', 3 * Math.PI / 4],
  ['aw', Math.PI], ['w', -3 * Math.PI / 4], ['dw', -Math.PI / 2], ['d', -Math.PI / 4]
];

function observe() {
  const { world, player, profile } = game;
  const text = selector => {
    const node = document.querySelector(selector);
    return node && !node.closest('[hidden]') ? node.textContent.trim() : '';
  };
  return {
    ms: clock, active: game.active, area: game.area().id, region: game.area().name,
    menu: game.ui.menuType, result: text('#resultTitle'),
    player: { ...point(player), hp: round(player.hp), hpMax: game.maxLife(), stamina: round(game.stamina),
      aim: round(game.aim), recovery: round(Math.max(game.attack, game.roll)), potion: Boolean(game.combat.usingItem) },
    weapon: { name: game.equipped().name, reach: game.equipped().reach, cost: game.equipped().cost },
    healing: profile.stock.heal, shrine: { ...point(game.area().shrine), active: profile.shrines.includes(game.area().id) },
    exits: world.exits().filter(exit => !world.isShortcutLocked(exit)).map(exit => ({
      ...point(exit), destination: areas[exit.index].id, label: exit.label ?? areas[exit.index].name
    })),
    foes: game.foes.filter(foe => foe.hp > 0 && world.sameCombatSpace(foe) &&
        Math.hypot(foe.x - player.x, foe.y - player.y) < 7 &&
        game.sceneRenderer.worldReveal.visibility(foe.x, foe.y) > 0.2)
      .map(foe => ({ ...point(foe), hp: foe.hp, boss: foe.name ?? null, ready: Boolean(foe.alert),
        windup: round(foe.intent ? foe.intent.duration - foe.intent.age : foe.windup ?? 0),
        lunge: Boolean(foe.lunge) })),
    directions: directions.map(([keys, angle]) => ({
      keys, angle, free: [0.20, 0.40, 0.67].every(step => !world.blocked(player.x + Math.cos(angle) * step,
        player.y + Math.sin(angle) * step))
    })),
    prompt: text('#interact'), notice: text('#notice'), goal: text('#beginnerGoal'),
    mapLabel: text('#menuTitle'),
    charted: (profile.charted[game.area().id] ?? []).length,
    known: profile.discoveries.length, defeated: [...profile.defeatedBosses]
  };
}

window.playtest = Object.freeze({
  observe,
  advance(ms) {
    while (ms > 0) {
      const step = Math.min(20, ms);
      clock += step;
      ms -= step;
      callback?.(clock);
    }
    return observe();
  }
});
