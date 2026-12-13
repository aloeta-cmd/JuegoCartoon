// Partículas de dibujo animado: nubecitas de polvo, estrellas de impacto, onomatopeyas.
import { inkBlob, starburst, cardText, INK } from '../engine/ink.js';

let uid = 1000;

export class Fx {
  constructor() {
    this.list = [];
    this.camX = 0;
  }

  puff(x, y, r, color = 'rgba(240,230,200,0.9)', vx = 0, vy = -20) {
    this.list.push({ k: 'puff', x, y, r, color, vx: vx + (Math.random() - 0.5) * 30, vy, life: 0.45, max: 0.45, id: uid++ });
  }

  burst(x, y, color = '#fff6c8', n = 1) {
    for (let i = 0; i < n; i++) this.list.push({ k: 'star', x, y, r: 16 + Math.random() * 8, color, life: 0.18, max: 0.18, id: uid++, rot: Math.random() * 6 });
  }

  spark(x, y, color = '#ffe27a', n = 4, spd = 220) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = spd * (0.4 + Math.random() * 0.8);
      this.list.push({ k: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, color, life: 0.3, max: 0.3, id: uid++ });
    }
  }

  ring(x, y, color = '#fff6c8') {
    this.list.push({ k: 'ring', x, y, color, life: 0.35, max: 0.35, id: uid++ });
  }

  word(x, y, text, color = '#fff6c8', size = 30) {
    const half = text.length * size * 0.36;
    x = Math.min(Math.max(x, this.camX + half + 10), this.camX + 960 - half - 10);
    y = Math.max(y, size);
    this.list.push({ k: 'word', x, y, text, color, size, life: 0.6, max: 0.6, id: uid++ });
  }

  splash(x, y, color = '#9fd0ec') {
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      const s = 120 + Math.random() * 140;
      this.list.push({ k: 'drop', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, color, life: 0.35, max: 0.35, id: uid++ });
    }
  }

  clear() {
    this.list.length = 0;
  }

  update(dt) {
    const L = this.list;
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i];
      p.life -= dt;
      if (p.life <= 0) {
        L[i] = L[L.length - 1];
        L.pop();
        continue;
      }
      if (p.vx !== undefined) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.k === 'drop') p.vy += 900 * dt;
        if (p.k === 'spark') {
          p.vx *= 0.92;
          p.vy *= 0.92;
        }
      }
      if (p.k === 'word') p.y -= 30 * dt;
    }
  }

  draw(ctx) {
    for (const p of this.list) {
      const t = 1 - p.life / p.max;
      switch (p.k) {
        case 'puff': {
          const r = p.r * (0.6 + t * 0.9);
          ctx.globalAlpha = 1 - t * t;
          inkBlob(ctx, p.x, p.y, r, r * 0.85, p.color, 1.5, p.id);
          ctx.globalAlpha = 1;
          break;
        }
        case 'star':
          starburst(ctx, p.x, p.y, p.r * (0.7 + t * 0.6), 7, p.color, p.id, p.rot);
          break;
        case 'spark':
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 3 * (1 - t);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04);
          ctx.stroke();
          break;
        case 'ring':
          ctx.strokeStyle = p.color;
          ctx.globalAlpha = 1 - t;
          ctx.lineWidth = 6 * (1 - t) + 1;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 20 + t * 70, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
          break;
        case 'word': {
          const s = t < 0.15 ? 0.5 + (t / 0.15) * 0.7 : 1.2 - Math.min(0.2, (t - 0.15));
          ctx.globalAlpha = t > 0.75 ? (1 - t) * 4 : 1;
          cardText(ctx, p.text, p.x, p.y, p.size * s, p.color, INK, 'center', p.id);
          ctx.globalAlpha = 1;
          break;
        }
        case 'drop':
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3 * (1 - t) + 1, 0, Math.PI * 2);
          ctx.fill();
          break;
      }
    }
  }
}
