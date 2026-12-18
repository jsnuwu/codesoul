import { clamp } from '../core/math.js';
import { mapRadius } from '../config/data.js';

const fragments = '01<>[]{}#/+=.';
const edgeWidth = 2.34;
export const revealRadius = 16;

export class WorldReveal {
  constructor() {
    this.x = this.y = 0;
    this.dx = 1;
    this.dy = 0;
  }

  reset(player, angle) {
    this.x = player.x;
    this.y = player.y;
    this.dx = Math.cos(angle);
    this.dy = Math.sin(angle);
  }

  update(player, dt) {
    const vx = player.x - this.x;
    const vy = player.y - this.y;
    const distance = Math.hypot(vx, vy);
    if (distance > 0.006) {
      const follow = 1 - Math.exp(-dt * 6.5);
      this.dx += (vx / distance - this.dx) * follow;
      this.dy += (vy / distance - this.dy) * follow;
    }
    this.x = player.x;
    this.y = player.y;
  }

  visibility(x, y) {
    if (this.full) return 1;
    const vx = x - this.x;
    const vy = y - this.y;
    const distance = Math.hypot(vx, vy);
    const ahead = distance > 0 ? (vx * this.dx + vy * this.dy) / distance : 0;
    const rim = 12.65 + ahead * 1.72;
    const irregularity = Math.sin(x * 1.71 + y * .44) * .32 +
      Math.sin(y * 2.31 - x * 1.16) * .26;
    const edge=clamp((mapRadius-Math.max(Math.abs(x),Math.abs(y)))/1.17,0,1);
    const fade = clamp((rim - distance + irregularity) / edgeWidth, 0, 1)*edge;
    return fade * fade * (3 - 2 * fade);
  }

  drawFragments(renderer, x, y, opacity, time) {
    const intensity = Math.sin(Math.PI * opacity);
    if (intensity < .06) return;
    const ctx = renderer.ctx;
    const tick = Math.floor(time * 10);
    ctx.font = Math.max(8, Math.min(20, renderer.scale * .21)) + 'px monospace';
    ctx.fillStyle = '#86ae99';
    for (let i = 0; i < 4; i++) {
      const seed = Math.abs(x * 91 + y * 137 + i * 19);
      const drift = ((tick + seed) % 20) / 20;
      const px = x + ((seed * 7) % 17) / 17;
      const py = y + ((seed * 3) % 13) / 13;
      const [sx, sy] = renderer.project(px, py, .045 + drift * .29);
      if (sx < -20 || sx > renderer.width + 20 || sy < -20 || sy > renderer.height + 20) continue;
      ctx.globalAlpha = intensity * (.26 + (1 - drift) * .58);
      ctx.fillText(fragments[(seed + Math.floor(tick / 2)) % fragments.length], sx, sy);
    }
    ctx.globalAlpha = 1;
  }
}
