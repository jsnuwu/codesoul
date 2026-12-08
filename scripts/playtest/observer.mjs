import { Game } from '../../src/game.js';
import { readPlaytestState } from '../../src/playtest-state.js';

let clock = 0;
let callback;
Object.defineProperty(performance, 'now', { value: () => clock });
window.requestAnimationFrame = (draw) => { callback = draw; return 1; };

const game = new Game(document.querySelector('canvas'));
game.start();
window.playtest = Object.freeze({
  observe: () => readPlaytestState(game, clock),
  advance(ms) {
    while (ms > 0) {
      const step = Math.min(20, ms);
      clock += step;
      ms -= step;
      callback?.(clock);
    }
    return readPlaytestState(game, clock);
  }
});
