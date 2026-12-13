// Polilla enemiga (tejados y sobrinas de Madame Polilla): vuela en onda y se lanza en picado.
import { rand } from './consts.js';
import { drawMoth } from './tejados_art.js';
import { tr } from '../i18n/index.js';

export function moth(x, y, delay) {
  return {
    kind: 'moth',
    x,
    y,
    vx: -150,
    vy: 0,
    r: 16,
    hp: 2,
    persist: true,
    t: -delay,
    y0: y,
    state: 'fly',
    id: (Math.random() * 1e4) | 0,
    update(b, dt, g) {
      b.t += dt;
      if (b.t < 0) return false;
      const p = g.player;
      if (b.state === 'fly') {
        b.x += b.vx * dt;
        b.y = b.y0 + Math.sin(b.t * 3) * 40;
        if (Math.abs(b.x - p.x) < 220 && b.t > 0.8 && Math.random() < dt * 1.4) {
          b.state = 'dive';
          const [px, py] = p.center();
          const a = Math.atan2(py - b.y, px - b.x);
          b.vx = Math.cos(a) * 380;
          b.vy = Math.sin(a) * 380;
          g.audio.sfx('dash');
        }
      } else {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.y > 520) b.vy = -Math.abs(b.vy);
      }
      return b.x < g.camX - 80 || b.y < -80;
    },
    draw(ctx, b) {
      if (b.t < 0) return;
      const dive = b.state === 'dive';
      drawMoth(ctx, b.x, b.y, 1.1, { t: b.t + b.id, flip: b.vx < 0 ? -1 : 1, dive, rot: dive ? Math.atan2(b.vy, Math.abs(b.vx)) * 0.6 : 0, id: 9900 + (b.id % 30) * 10 });
    },
    onDeath(g, b) {
      if (g.level) g.level.kills++;
      g.fx.word(b.x, b.y - 30, tr('¡PFF!'), '#d9cbe4', 22);
      for (let i = 0; i < 5; i++) g.fx.puff(b.x + rand(-10, 10), b.y + rand(-10, 10), 6, 'rgba(217,203,228,0.9)');
    },
    onAbsorb(g, b) {
      b.hp = 0;
      b.dead = true;
      b.onDeath(g, b);
    },
  };
}
