// Jefe 1: Doña Nubarrona, nube de tormenta con sombrerito.
// F1: llovizna en abanico, chaparrón por filas y gotas saltarinas.
// F2: rayos en carriles avisados y granizo que rebota.
// F3: se parte en dos nubecillas que rebotan por la pantalla.
import { inkBlob, blobPath, hose, glove, pieEye, stroke, quad, jit, t24, INK } from '../engine/ink.js';
import { W, H, GROUND, COL, clamp, rand, lerp } from './consts.js';

const LUMPS = [
  [-92, 12, 52], [-50, -30, 60], [12, -48, 66], [74, -24, 58],
  [104, 22, 44], [52, 40, 54], [-22, 44, 58], [0, 6, 70],
];

export const NUBARRONA = {
  name: 'Doña Nubarrona',
  subtitle: 'La tormenta de la Plaza del Reloj',
  quoteWin: '¡Se me ha corrido el rímel de tanto llover!',
  quoteLose: '¡Ja! ¡Vuelve cuando no te dé miedo mojarte, bichito!',
};

export class Nubarrona {
  constructor(game) {
    this.game = game;
    this.maxHp = 900;
    this.hp = this.maxHp;
    this.phase = 1;
    this.x = 700;
    this.y = -180;
    this.home = [700, 165];
    this.t = 0;
    this.mouth = 0;
    this.squeeze = 0;
    this.arms = 'rest';
    this.hitFlash = 0;
    this.invuln = true;
    this.co = null;
    this.wait = 0;
    this.hazards = [];
    this.minis = null; // fase 3
    this.ko = false;
    this.koT = 0;
    this.done = false;
    this.lastAttack = '';
    this.queue = [];
    this.blink = 0;
  }

  get progress() {
    return 1 - this.hp / this.maxHp;
  }

  start() {
    this.run(this.intro());
  }

  run(gen) {
    this.co = gen;
    this.wait = 0;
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
    this.t += dt;
    this.hitFlash = Math.max(0, this.hitFlash - dt * 8);
    this.mouth = Math.max(0, this.mouth - dt * 2);
    this.squeeze = Math.max(0, this.squeeze - dt * 1.5);

    if (this.ko) {
      this.updateKo(dt);
      return;
    }

    // corutina de ataques
    if (this.game.started) {
      this.wait -= dt;
      let guard = 0;
      while (this.wait <= 0 && guard++ < 50) {
        if (!this.co) this.co = this.nextAttack();
        const co = this.co;
        const r = co.next();
        if (r.done) {
          if (this.co === co) this.co = null;
        } else this.wait += r.value || 0;
      }
    } else if (this.co) {
      // intro antes de empezar la pelea
      this.wait -= dt;
      while (this.wait <= 0 && this.co) {
        const co = this.co;
        const r = co.next();
        if (r.done) {
          if (this.co === co) this.co = null;
        } else this.wait += r.value || 0;
      }
    }

    // flotar
    if (this.phase < 3) {
      this.x += Math.sin(this.t * 1.3) * 18 * dt;
      this.y += Math.cos(this.t * 2.1) * 10 * dt;
    } else if (this.minis) {
      for (const m of this.minis) this.updateMini(m, dt);
    }

    this.updateHazards(dt);
  }

  nextAttack() {
    const p = this.phase;
    const pick = (opts) => {
      let a;
      do a = opts[Math.floor(Math.random() * opts.length)];
      while (a === this.lastAttack && opts.length > 1 && Math.random() < 0.8);
      this.lastAttack = a;
      return a;
    };
    if (p === 1) {
      const a = pick(['drizzle', 'drizzle', 'downpour', 'bouncers']);
      return a === 'drizzle' ? this.atkDrizzle(3, 300) : a === 'downpour' ? this.atkDownpour() : this.atkBouncers();
    }
    if (p === 2) {
      const a = pick(['bolts', 'hail', 'bolts', 'drizzle']);
      return a === 'bolts' ? this.atkBolts() : a === 'hail' ? this.atkHail() : this.atkDrizzle(4, 360);
    }
    return this.atkMinis();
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
  *atkDrizzle(volleys, speed) {
    const g = this.game;
    yield* this.moveTo(rand(560, 820), rand(130, 190), 0.6);
    for (let v = 0; v < volleys; v++) {
      this.arms = 'blow';
      this.squeeze = 1;
      yield 0.35;
      this.mouth = 1;
      const [mx, my] = this.mouthPos();
      const [px, py] = g.player.center();
      const base = Math.atan2(py - my, px - mx);
      const n = this.phase === 1 ? 5 : 6;
      for (let i = 0; i < n; i++) {
        const a = base + (i - (n - 1) / 2) * 0.16;
        g.bullets.push({ kind: 'drop', x: mx, y: my, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: 10, grav: 160 });
      }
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
    const step = W / cols;
    let gap = Math.floor(rand(2, cols - 4));
    for (let row = 0; row < 6; row++) {
      this.squeeze = 1;
      for (let c = 0; c < cols; c++) {
        if (c >= gap && c < gap + 3) continue;
        g.bullets.push({ kind: 'drop', x: step * (c + 0.5) + rand(-6, 6), y: 120 + rand(-10, 10), vx: 0, vy: 210, r: 9, grav: 60 });
      }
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
      this.mouth = 1;
      this.arms = 'blow';
      const [px] = g.player.center();
      const tx = clamp(px + rand(-120, 120), 60, W - 60);
      const [mx, my] = this.mouthPos();
      const tFlight = 1.0;
      const vx = (tx - mx) / tFlight;
      const vy = (GROUND - 16 - my - 0.5 * 700 * tFlight * tFlight) / tFlight;
      g.bullets.push({ kind: 'bigdrop', x: mx, y: my, vx, vy, r: 16, grav: 700, onGround: 'split' });
      g.audio.sfx('drop');
      yield 0.75;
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
      this.mouth = 1;
      this.squeeze = 0.6;
      const [mx, my] = this.mouthPos();
      g.bullets.push({ kind: 'hail', x: mx, y: my, vx: -rand(200, 340), vy: rand(-260, -60), r: 13, grav: 900, bounce: 0.72, bounces: 3 });
      g.audio.sfx('drop');
      yield 0.5;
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
    g.film.shake = 12;
    g.film.flash = 0.5;
    if (to === 2) {
      this.arms = 'up';
      for (let i = 0; i < 12; i++) {
        this.squeeze = 1;
        this.x += (i % 2 ? 6 : -6);
        yield 0.05;
      }
      g.setDark(0.35);
      g.audio.setIntensity(1);
      this.phase = 2;
      this.mouth = 1;
      g.fx.word(this.x, this.y - 120, '¡GRRR!', '#e9edf5', 40);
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
      g.fx.word(this.x, this.y, '¡PLOF!', '#e9edf5', 46);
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
    const p = g.player;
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
      if (!h.absorbed && !p.dead) {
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

  aimPoint(fx, fy) {
    const t = this.targets();
    if (!t.length) return null;
    let best = t[0];
    let bd = Infinity;
    for (const c of t) {
      const d = Math.hypot(c[0] - fx, c[1] - fy);
      if (d < bd) {
        bd = d;
        best = c;
      }
    }
    return best;
  }

  hit(x, y, r) {
    if (this.ko || this.y < 0) return false;
    for (const c of this.targets()) {
      if (Math.hypot(c[0] - x, c[1] - y) < c[2] + r) return true;
    }
    return false;
  }

  damage(n) {
    if (this.invuln || this.ko) return;
    this.hp = Math.max(0, this.hp - n);
    this.hitFlash = 1;
    this.game.audio.sfx('hit');
    if (this.hp <= 0) return this.knockout();
    if (this.phase === 1 && this.hp <= 600) this.run(this.transition(2));
    else if (this.phase === 2 && this.hp <= 300) this.run(this.transition(3));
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
      const mood = this.ko ? 'ko' : this.phase === 2 ? 'angry' : 'smug';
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
        drawCloud(ctx, m.x + shake, m.y, 0.52, {
          t: this.t + m.id,
          mouth: m.mouth,
          squeeze: 0,
          arms: 'flap',
          mood: this.ko ? 'ko' : 'angry',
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

// Dibuja una nube con cara. o: {t, mouth, squeeze, arms, mood, dark, hit, hat, look, id}
export function drawCloud(ctx, x, y, s, o) {
  const t = t24(o.t);
  ctx.save();
  ctx.translate(x, y);
  const sq = o.squeeze * Math.sin(t * 30) * 0.06;
  ctx.scale(s * (1 + sq), s * (1 - sq));
  const breathe = 1 + Math.sin(t * 2.5) * 0.025;
  const base = o.dark ? COL.cloudDark : COL.cloud;
  const light = o.dark ? '#7f8ba0' : '#b9c4d2';
  const hl = o.dark ? '#9aa6ba' : '#dfe6ee';

  // brazos de manguera detrás
  drawArms(ctx, t, o, false);

  // contorno de tinta
  ctx.fillStyle = INK;
  for (const [i, l] of LUMPS.entries()) {
    blobPath(ctx, l[0] + 2, l[1] + 3, (l[2] + 5) * breathe, (l[2] + 4) * breathe, o.id + i * 7, 1.5);
    ctx.fill();
  }
  // relleno
  ctx.fillStyle = o.hit > 0.5 ? '#ffffff' : base;
  for (const [i, l] of LUMPS.entries()) {
    blobPath(ctx, l[0], l[1], l[2] * breathe, l[2] * breathe * 0.96, o.id + i * 7 + 3, 1.5);
    ctx.fill();
  }
  if (o.hit <= 0.5) {
    // volumen de acuarela
    ctx.fillStyle = light;
    for (const [i, l] of LUMPS.entries()) {
      if (l[1] > 20) continue;
      blobPath(ctx, l[0] - l[2] * 0.15, l[1] - l[2] * 0.2, l[2] * 0.7, l[2] * 0.6, o.id + i * 3, 1.5);
      ctx.fill();
    }
    ctx.fillStyle = hl;
    for (const l of LUMPS) {
      if (l[1] > -10) continue;
      ctx.beginPath();
      ctx.ellipse(l[0] - l[2] * 0.3, l[1] - l[2] * 0.45, l[2] * 0.3, l[2] * 0.16, -0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    // sombra inferior
    ctx.fillStyle = 'rgba(40,40,70,0.25)';
    for (const l of LUMPS) {
      if (l[1] < 20) continue;
      ctx.beginPath();
      ctx.ellipse(l[0], l[1] + l[2] * 0.45, l[2] * 0.8, l[2] * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // rizos de contorno interior (estilo dibujo)
    ctx.strokeStyle = 'rgba(27,19,12,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-60, 30, 20, 0.2, 1.6);
    ctx.moveTo(70 + Math.cos(1.2) * 18, 20 + Math.sin(1.2) * 18);
    ctx.arc(70, 20, 18, 1.2, 2.6);
    ctx.stroke();
  }

  // ---- cara ----
  const [lx, ly] = o.look;
  const ex = 0;
  const ey = -4;
  const blink = (o.t % 4) < 0.1 && o.mood !== 'ko' ? 1 : 0;
  if (o.mood === 'ko') {
    // ojos en espiral
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    for (const sx of [-30, 26]) {
      ctx.beginPath();
      for (let a = 0; a < 14; a += 0.4) ctx.lineTo(ex + sx + Math.cos(a + t * 12) * a * 1.4, ey + Math.sin(a + t * 12) * a * 1.4);
      ctx.stroke();
    }
  } else {
    pieEye(ctx, ex - 30, ey, 15, 22, lx, ly, o.id + 300, blink);
    pieEye(ctx, ex + 26, ey, 15, 22, lx, ly, o.id + 310, blink);
    // pestañas de dama
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (const [sx, dir] of [[-30, -1], [26, 1]]) {
      for (let k = -1; k <= 1; k++) {
        ctx.moveTo(ex + sx + k * 7 + dir * 4, ey - 20);
        ctx.lineTo(ex + sx + k * 10 + dir * 6, ey - 30);
      }
    }
    ctx.stroke();
  }
  // cejas
  const angry = o.mood === 'angry';
  stroke(ctx, quad(ex - 48, ey - (angry ? 30 : 38), ex - 32, ey - (angry ? 36 : 46), ex - 12, ey - (angry ? 24 : 40), 6), 6, INK, o.id + 400, 0.7);
  stroke(ctx, quad(ex + 8, ey - (angry ? 24 : 40), ex + 26, ey - (angry ? 36 : 46), ex + 42, ey - (angry ? 30 : 38), 6), 6, INK, o.id + 410, 0.7);
  // coloretes
  ctx.fillStyle = 'rgba(214,96,90,0.45)';
  ctx.beginPath();
  ctx.ellipse(ex - 52, ey + 24, 13, 8, 0, 0, Math.PI * 2);
  ctx.ellipse(ex + 50, ey + 24, 13, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // boca
  const mo = o.mood === 'ko' ? 0.6 : o.mouth;
  if (mo > 0.1) {
    inkBlob(ctx, ex - 4, ey + 42, 20 * (0.6 + mo * 0.4), 15 * mo + 4, '#6b1d14', 3, o.id + 500);
    inkBlob(ctx, ex - 4, ey + 47 + 6 * mo, 10, 5 * mo, '#d9665a', 0.5, o.id + 510);
  } else if (angry) {
    stroke(ctx, quad(ex - 26, ey + 46, ex - 4, ey + 32, ex + 18, ey + 46, 8), 5, INK, o.id + 520, 0.6);
  } else {
    // sonrisa pícara con labios pintados
    inkBlob(ctx, ex - 4, ey + 38, 17, 6, '#c23b3b', 2, o.id + 530);
    stroke(ctx, quad(ex - 22, ey + 34, ex - 4, ey + 46, ex + 16, ey + 33, 8), 3.5, INK, o.id + 540, 0.6);
  }

  // ---- sombrerito con flor ----
  if (o.hat) {
    ctx.save();
    ctx.translate(-30, -92);
    ctx.rotate(-0.25 + Math.sin(t * 3) * 0.04);
    inkBlob(ctx, 0, 6, 40, 9, '#6a3f7a', 3, o.id + 600);
    inkBlob(ctx, 0, -8, 26, 16, '#7d4b8f', 3, o.id + 610);
    inkBlob(ctx, -2, 2, 26, 4, COL.red, 1.5, o.id + 615);
    // flor
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + t;
      inkBlob(ctx, 22 + Math.cos(a) * 7, -12 + Math.sin(a) * 7, 5.5, 5.5, '#f2a7b5', 1.5, o.id + 620 + k);
    }
    inkBlob(ctx, 22, -12, 4, 4, COL.gold, 1.5, o.id + 630);
    // plumita
    stroke(ctx, quad(-14, -20, -30, -50, -8, -62, 8), 5, '#e9edf5', o.id + 640, 0.9);
    ctx.restore();
  }
  if (o.bow) {
    inkBlob(ctx, -18, -78, 14, 9, COL.red, 2.5, o.id + 650, 0.4);
    inkBlob(ctx, 10, -80, 14, 9, COL.red, 2.5, o.id + 651, -0.4);
    inkBlob(ctx, -4, -79, 6, 6, '#a3301f', 2, o.id + 652);
  }

  drawArms(ctx, t, o, true);
  ctx.restore();
}

function drawArms(ctx, t, o, front) {
  const side = front ? 1 : -1;
  const sx = side * 112;
  const sy = 18;
  let hx, hy, ang, open = 1;
  switch (o.arms) {
    case 'up':
      hx = side * 150 + Math.sin(t * 20) * 6;
      hy = -90;
      ang = -Math.PI / 2 + side * 0.3;
      break;
    case 'blow':
      hx = side * 60;
      hy = 80;
      ang = side > 0 ? Math.PI * 0.8 : Math.PI * 0.2;
      open = 0;
      break;
    case 'wring':
      hx = side * 40 + Math.sin(t * 25) * 10 * side;
      hy = 100;
      ang = Math.PI / 2;
      open = 0;
      break;
    case 'flap':
      hx = side * 150;
      hy = 10 + Math.sin(t * 14 + side) * 24;
      ang = side > 0 ? 0 : Math.PI;
      break;
    default:
      // en jarras / gesticulando
      hx = side * 150;
      hy = 40 + Math.sin(t * 3 + side) * 10;
      ang = side > 0 ? 0.4 : Math.PI - 0.4;
  }
  if (o.mood === 'ko') {
    hx = side * 160;
    hy = 70 + Math.sin(t * 20) * 10;
    ang = Math.PI / 2;
  }
  hose(ctx, sx, sy, hx, hy, side * 22, 7, o.id + (front ? 700 : 710));
  glove(ctx, hx, hy, ang, 1.6, o.id + (front ? 720 : 730), open);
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
