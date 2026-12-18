import { Game } from '../../src/app/game.js';
import { readPlaytestState } from '../../src/playtest/playtest-state.js';

let clock = 0;
let nextFrame = 0;
const frames = new Map();
Object.defineProperty(performance, 'now', { value: () => clock });
window.requestAnimationFrame = draw => {
  const id = ++nextFrame;
  frames.set(id, draw);
  return id;
};
window.cancelAnimationFrame = id => frames.delete(id);

const game = new Game(document.querySelector('canvas'));
game.start();
const renderer = game.sceneRenderer;
const draw = renderer.renderFrame.bind(renderer);
renderer.renderFrame = (_now, dt) => renderer.worldReveal.update(game.player, dt);
window.playtest = Object.freeze({
  observe: () => readPlaytestState(game, clock),
  advance(ms) {
    while (ms > 0) {
      const step = Math.min(20, ms);
      clock += step;
      ms -= step;
      for (const id of [...frames.keys()]) {
        const callback = frames.get(id);
        frames.delete(id);
        callback?.(clock);
      }
    }
    draw(clock, .02);
    return readPlaytestState(game, clock);
  }
});
