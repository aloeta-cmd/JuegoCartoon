// Jefe 1: Doña Nubarrona, nube de tormenta con sombrerito.
// F1: llovizna en abanico, chaparrón por filas y gotas saltarinas.
// F2: rayos en carriles avisados y granizo que rebota.
// F3: se parte en dos nubecillas que rebotan por la pantalla.
import { inkBlob, stroke, jit, INK } from '../engine/ink.js';
import { drawNubarrona } from './nubarrona_art.js';
import { W, GROUND, clamp, rand, lerp } from './consts.js';
import { BossBase } from './boss_base.js';
import { fan, aim, lob, curtain } from '../engine/patterns.js';
import DATA from '../content/shows/nubarrona.js';
import { tr } from '../i18n/index.js';

// foto para la Gaceta
export function photo(ctx, x, y, s, t) {
  drawNubarrona(ctx, x, y, s, { t, mouth: 0.6, mood: 'ko', hat: true, look: [0, 0], id: 7100 });
}

export class Nubarrona extends BossBase {
  constructor(game) {
    super(game, DATA);
    this.x = 700;
    this.y = -180;
    this.home = [700, 165];
    this.squeeze = 0;
    this.arms = 'rest';
    this.minis = null; // fase 3
    this.queue = [];
    this.blink = 0;
  }

  run(gen) {
    super.run(gen);
    this.arms = 'rest';
    this.puffUp = 0;
  }

  *intro() {
    this.invuln = true;
    // baja desde el cielo
    for (let i = 0; i < 40; i++) {
      this.y = lerp(-180, this.home[1], easeOut(i / 39));
      yield 1 / 40;
    }
    this.invuln = false;
    yield 0.4;
  }

  // ---------------- Lógica ----------------
  update(dt) {
    this.tick(dt);
    this.squeeze = Math.max(0, this.squeeze - dt * 1.5);

    if (this.ko) {
      this.updateKo(dt);
      return;
    }
    this.stepScript(dt);

    // flotar
    if (this.phase < 3) {
      this.x += Math.sin(this.t * 1.3) * 18 * dt;
      this.y += Math.cos(this.t * 2.1) * 10 * dt;
    } else if (this.minis) {
      for (const m of this.minis) this.updateMini(m, dt);
    }

    this.updateHazards(dt);
  }

  *moveTo(x, y, time) {
    const sx = this.x;
    const sy = this.y;
    const n = Math.max(1, Math.round(time * 30));
    for (let i = 1; i <= n; i++) {
      const k = easeInOut(i / n);
      this.x = lerp(sx, x, k);
      this.y = lerp(sy, y, k);
      yield time / n;
    }
  }

  mouthPos() {
    return [this.x - 8, this.y + 40];
  }

  // ---- F1: llovizna en abanico ----
  *atkDrizzle(volleys, speed, n = 5) {
    const g = this.game;
    yield* this.moveTo(rand(560, 820), rand(130, 190), 0.6);
    for (let v = 0; v < volleys; v++) {
      this.arms = 'blow';
      this.squeeze = 1;
      yield* this.windup(0.35);
      this.mouth = 1;
      const [mx, my] = this.mouthPos();
      const [px, py] = g.player.center();
      fan(mx, my, aim(mx, my, px, py), n, 0.16, speed, (x, y, vx, vy) => g.bullets.push({ kind: 'drop', x, y, vx, vy, r: 10, grav: 160 }));
      g.audio.sfx('drop');
      yield 0.55;
    }
    this.arms = 'rest';
    yield 0.8;
  }

  // ---- F1: chaparrón en filas con hueco ----
  *atkDownpour() {
    const g = this.game;
    yield* this.moveTo(480, 110, 0.8);
    this.arms = 'wring';
    const cols = 14;
    let gap = Math.floor(rand(2, cols - 4));
    yield* this.windup(0.3, 1, Math.PI / 2);
    for (let row = 0; row < 6; row++) {
      this.squeeze = 1;
      this.snap(0.6, Math.PI / 2);
      curtain(W, cols, gap, 3, (x) => g.bullets.push({ kind: 'drop', x: x + rand(-6, 6), y: 120 + rand(-10, 10), vx: 0, vy: 210, r: 9, grav: 60 }));
      g.audio.sfx('drop');
      gap = clamp(gap + Math.floor(rand(-3, 4)), 0, cols - 3);
      yield 0.62;
    }
    this.arms = 'rest';
    yield 1.0;
  }

  // ---- F1: gotas grandes que al caer se parten en dos ----
  *atkBouncers() {
    const g = this.game;
    yield* this.moveTo(rand(600, 760), 150, 0.5);
    for (let i = 0; i < 3; i++) {
      this.arms = 'blow';
      yield* this.windup(0.25);
      this.mouth = 1;
      const [px] = g.player.center();
      const tx = clamp(px + rand(-120, 120), 60, W - 60);
      const [mx, my] = this.mouthPos();
      const [vx, vy] = lob(mx, my, tx, GROUND - 16, 1.0, 700);
      g.bullets.push({ kind: 'bigdrop', x: mx, y: my, vx, vy, r: 16, grav: 700, onGround: 'split' });
      g.audio.sfx('drop');
      yield 0.5;
    }
    this.arms = 'rest';
    yield 1.1;
  }

  // ---- F2: rayos en carriles ----
  *atkBolts() {
    const g = this.game;
    yield* this.moveTo(480, 120, 0.6);
    this.arms = 'up';
    for (let v = 0; v < 3; v++) {
      const px = g.player.x;
      const lanes = [clamp(px + rand(-30, 30), 50, W - 50)];
      let other;
      let tries = 0;
      do other = rand(60, W - 60);
      while (Math.abs(other - lanes[0]) < 220 && tries++ < 20);
      lanes.push(other);
      if (v === 2) {
        let third;
        tries = 0;
        do third = rand(60, W - 60);
        while ((Math.abs(third - lanes[0]) < 200 || Math.abs(third - lanes[1]) < 160) && tries++ < 20);
        lanes.push(third);
      }
      for (const x of lanes) this.hazards.push({ x, w: 78, warn: 0.85, strike: 0.3, absorbed: false });
      g.audio.sfx('warn');
      yield 0.85;
      g.audio.sfx('thunder');
      g.film.flash = 0.6;
      g.film.shake = 6;
      this.mouth = 1;
      this.snap(0.8, -Math.PI / 2);
      yield 0.75;
    }
    this.arms = 'rest';
    yield 0.9;
  }

  // ---- F2: granizo que rebota ----
  *atkHail() {
    const g = this.game;
    yield* this.moveTo(rand(620, 800), rand(120, 170), 0.5);
    this.arms = 'blow';
    for (let i = 0; i < 4; i++) {
      yield* this.windup(0.2, 0.8);
      this.mouth = 1;
      this.squeeze = 0.6;
      const [mx, my] = this.mouthPos();
      g.bullets.push({ kind: 'hail', x: mx, y: my, vx: -rand(200, 340), vy: rand(-260, -60), r: 13, grav: 900, bounce: 0.72, bounces: 3 });
      g.audio.sfx('drop');
      yield 0.3;
    }
    this.arms = 'rest';
    yield 1.0;
  }

  // ---- F3: las dos nubecillas ----
  *atkMinis() {
    const g = this.game;
    const speedUp = 1 + (1 - this.hp / 300) * 0.5;
    for (const [i, m] of this.minis.entries()) {
      if (!m.alive) continue;
      m.mouth = 1;
      for (let k = 0; k < 3; k++) {
        g.bullets.push({ kind: 'drop', x: m.x + (k - 1) * 22, y: m.y + 40, vx: 0, vy: 140 + k * 40, r: 9, grav: 300 });
      }
      g.audio.sfx('drop');
      if ((i + this.cycle) % 2 === 0) {
        this.hazards.push({ x: clamp(m.x, 50, W - 50), y0: m.y + 30, w: 60, warn: 0.75, strike: 0.25, absorbed: false });
        g.audio.sfx('warn');
      }
      yield 0.55 / speedUp;
    }
    this.cycle = (this.cycle || 0) + 1;
    yield 1.0 / speedUp;
  }

  updateMini(m, dt) {
    m.mouth = Math.max(0, m.mouth - dt * 2);
    if (!this.game.started) return;
    const sp = 1 + (1 - this.hp / 300) * 0.6;
    m.x += m.vx * sp * dt;
    m.y += m.vy * sp * dt;
    if (m.x < 70 || m.x > W - 70) m.vx = -m.vx;
    if (m.y < 60 || m.y > 300) m.vy = -m.vy;
    m.x = clamp(m.x, 70, W - 70);
    m.y = clamp(m.y, 60, 300);
  }

  *transition(to) {
    const g = this.game;
    this.invuln = true;
    this.hazards = [];
    g.clearBullets();
    g.audio.sfx('boom');
    g.impact(this.x, this.y - 60);
    g.film.shake = 12;
    g.film.flash = 0.5;
    if (to === 2) {
      this.arms = 'up';
      for (let i = 0; i < 12; i++) {
        this.squeeze = 1;
        this.x += i % 2 ? 6 : -6;
        yield 0.05;
      }
      g.setDark(0.35);
      g.audio.setIntensity(1);
      this.phase = 2;
      this.mouth = 1;
      g.fx.word(this.x, this.y - 120, tr('¡GRRR!'), '#e9edf5', 40);
      yield 0.7;
    } else {
      // se infla... y ¡plof!, se parte en dos
      for (let i = 0; i < 20; i++) {
        this.squeeze = 1;
        this.puffUp = i / 20;
        yield 0.05;
      }
      g.audio.sfx('boom');
      for (let i = 0; i < 14; i++) g.fx.puff(this.x + rand(-120, 120), this.y + rand(-60, 60), rand(18, 30), 'rgba(170,180,200,0.95)');
      g.fx.word(this.x, this.y, tr('¡PLOF!'), '#e9edf5', 46);
      this.phase = 3;
      g.setDark(0.45);
      g.audio.setIntensity(2);
      this.minis = [
        { x: this.x - 60, y: this.y, vx: -190, vy: 120, alive: true, mouth: 0, id: 1, hat: true },
        { x: this.x + 60, y: this.y, vx: 170, vy: -140, alive: true, mouth: 0, id: 2, hat: false },
      ];
      yield 0.8;
    }
    this.invuln = false;
  }

  updateHazards(dt) {
    const g = this.game;
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      if (h.warn > 0) {
        h.warn -= dt;
        if (h.warn <= 0) {
          g.fx.puff(h.x, GROUND - 6, 20, 'rgba(255,250,210,0.9)');
          g.fx.spark(h.x, GROUND - 10, '#fff6c8', 6, 300);
        }
        continue;
      }
      h.strike -= dt;
      if (h.strike <= 0) {
        this.hazards.splice(i, 1);
        continue;
      }
      for (const p of g.players) {
        if (h.absorbed || p.dead) continue;
        const b = p.box;
        if (b.x + b.w > h.x - h.w * 0.4 && b.x < h.x + h.w * 0.4) {
          if (p.touch({ kind: 'bolt' })) h.absorbed = true;
        }
      }
    }
  }

  // ---------------- Daño ----------------
  targets() {
    if (this.phase === 3 && this.minis) return this.minis.filter((m) => m.alive).map((m) => [m.x, m.y, 58]);
    return [
      [this.x, this.y, 100],
      [this.x - 70, this.y + 10, 60],
      [this.x + 80, this.y, 60],
    ];
  }

  // las nubecillas de la fase 3 no se estiran como una sola
  squash() {
    return this.minis ? [1, 1] : super.squash();
  }

  hittable() {
    return !this.ko && this.y >= 0;
  }

  knockout() {
    const g = this.game;
    this.ko = true;
    this.koT = 0;
    this.hazards = [];
    g.clearBullets();
    g.film.flash = 0.8;
    g.audio.sfx('boom');
    g.onBossKO();
  }

  updateKo(dt) {
    const g = this.game;
    this.koT += dt;
    const pts = this.minis ? this.minis : [{ x: this.x, y: this.y }];
    if (this.koT < 2.2 && Math.random() < 0.35) {
      const m = pts[Math.floor(Math.random() * pts.length)];
      g.fx.burst(m.x + rand(-70, 70), m.y + rand(-50, 50), Math.random() < 0.5 ? '#fff6c8' : '#ffd27a');
      g.audio.sfx('hit');
    }
    if (this.koT > 2.2 && !this.done) {
      this.done = true;
      for (const m of pts) for (let i = 0; i < 10; i++) g.fx.puff(m.x + rand(-90, 90), m.y + rand(-50, 50), rand(16, 30), 'rgba(220,225,235,0.9)');
      g.setDark(0);
    }
  }

  // ---------------- Dibujo ----------------
  drawHazards(ctx) {
    const t = this.t;
    for (const h of this.hazards) {
      if (h.warn > 0) {
        // aviso: carril con rayas y destellos en el suelo
        const on = Math.floor(t * 16) % 2 === 0;
        ctx.save();
        ctx.globalAlpha = on ? 0.45 : 0.25;
        ctx.fillStyle = '#fff3b0';
        ctx.fillRect(h.x - h.w / 2, 0, h.w, GROUND);
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = INK;
        ctx.setLineDash([12, 10]);
        ctx.lineDashOffset = -t * 60;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(h.x - h.w / 2, 0);
        ctx.lineTo(h.x - h.w / 2, GROUND);
        ctx.moveTo(h.x + h.w / 2, 0);
        ctx.lineTo(h.x + h.w / 2, GROUND);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
        // chispitas en el suelo
        inkBlob(ctx, h.x, GROUND - 4, 14 + jit(h.x | 0) * 3, 5, '#fff3b0', 2, h.x | 0);
      } else {
        drawBolt(ctx, h.x, h.y0 ?? this.y + 40, GROUND, h.w, h.x | 0, h.absorbed);
      }
    }
  }

  draw(ctx) {
    if (this.done && this.koT > 2.6) return;
    const fade = this.done ? Math.max(0, 1 - (this.koT - 2.2) / 0.4) : 1;
    ctx.save();
    ctx.globalAlpha = fade;
    const shake = this.ko ? Math.sin(this.koT * 70) * 4 : 0;
    if (this.phase < 3 || !this.minis) {
      const mood = this.ko ? 'ko' : this.invuln && this.game.started ? 'shout' : this.arms === 'blow' && this.mouth < 0.4 ? 'blow' : this.phase === 2 ? 'angry' : 'smug';
      drawCloud(ctx, this.x + shake, this.y, 1 + (this.puffUp || 0) * 0.25, {
        t: this.t,
        mouth: this.mouth,
        squeeze: this.squeeze,
        arms: this.arms,
        mood,
        dark: this.phase === 2,
        hit: this.hitFlash,
        hat: true,
        look: this.lookAt(this.x, this.y),
        id: 1,
      });
    } else {
      for (const m of this.minis) {
        drawNubarrona(ctx, m.x + shake, m.y, 0.52, {
          t: this.t + m.id,
          mouth: m.mouth,
          squeeze: 0,
          arms: 'flap',
          mood: this.ko ? 'ko' : m.mouth > 0.3 ? 'shout' : 'angry',
          dark: true,
          hit: this.hitFlash,
          hat: m.hat,
          bow: !m.hat,
          look: this.lookAt(m.x, m.y),
          id: m.id * 50,
        });
      }
    }
    ctx.restore();
  }

  lookAt(x, y) {
    const p = this.game.player;
    const dx = p.x - x;
    const dy = p.y - 30 - y;
    const m = Math.hypot(dx, dy) || 1;
    return [dx / m, dy / m];
  }
}

// Compatibilidad: la nube con cara ahora la dibuja nubarrona_art.js
export function drawCloud(ctx, x, y, s, o) {
  drawNubarrona(ctx, x, y, s, o);
}

function drawBolt(ctx, x, y0, y1, w, id, absorbed) {
  ctx.save();
  const pts = [];
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const yy = y0 + ((y1 - y0) * i) / n;
    const xx = x + (i === 0 || i === n ? 0 : jit(id + i * 13) * w * 0.35);
    pts.push([xx, yy]);
  }
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = absorbed ? 0.4 : 0.6;
  ctx.fillStyle = '#fff3b0';
  ctx.fillRect(x - w / 2, y0, w, y1 - y0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  // contorno de tinta y núcleo blanco
  stroke(ctx, pts, 24, INK, id, 0.2, 1);
  stroke(ctx, pts, 16, '#ffe680', id + 3, 0.2, 1);
  stroke(ctx, pts, 6, '#ffffff', id + 5, 0.2, 1);
  ctx.restore();
}

const easeOut = (t) => 1 - (1 - t) * (1 - t);
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
