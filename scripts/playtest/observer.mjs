import { Game } from '../../src/game.js';
import { readPlaytestState } from '../../src/playtest-state.js';

let clock = 0;
let callback;
Object.defineProperty(performance, 'now', { value: () => clock });
window.requestAnimationFrame = (draw) => { callback = draw; return 1; };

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
      callback?.(clock);
    }
    draw(clock, .02);
    return readPlaytestState(game, clock);
  }
});
