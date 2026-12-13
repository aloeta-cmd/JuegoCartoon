// Chispa, la luciérnaga de goma.
import { inkBlob, hose, glove, pieEye, stroke, quad, jit, t24, INK } from '../engine/ink.js';
import { W, GROUND, COL, clamp } from './consts.js';

export const WEAPONS = [
  { id: 'chispazo', name: 'Chispazo', rate: 0.11, color: COL.glow },
  { id: 'bengala', name: 'Bengala', rate: 0.2, color: '#ff9b52' },
  { id: 'cohete', name: 'Cohete', rate: 0.34, color: '#9fe3c6' },
];

const GRAV = 2300;
const SPEED = 265;
const JUMP_V = 760;
const DASH_V = 640;
const DASH_T = 0.19;
const FLASH_WIN = 0.2;
const FLASH_CD = 0.38;
export const METER_MAX = 5;

export class Player {
  constructor(game) {
    this.game = game;
    this.x = 160;
    this.y = GROUND;
    this.vx = 0;
    this.vy = 0;
    this.face = 1;
    this.onGround = true;
    this.coyote = 0;
    this.jumpBuf = 0;
    this.hp = 3;
    this.maxHp = 3;
    this.iframes = 0;
    this.dashT = 0;
    this.dashCd = 0;
    this.airDash = true;
    this.duck = false;
    this.weapon = 0;
    this.fireCd = 0;
    this.flashT = 0; // ventana activa del Destello
    this.flashCd = 0;
    this.flashGlow = 0; // brillo visual tras un Destello logrado
    this.charged = 0; // disparos reflejados pendientes
    this.meter = 0;
    this.aim = [1, 0];
    this.shooting = false;
    this.squash = 1;
    this.t = 0;
    this.runPhase = 0;
    this.hurtT = 0;
    this.dead = false;
    this.locked = false;
    this.stats = { hits: 0, flashes: 0, supers: 0 };
  }

  get box() {
    const h = this.duck ? 30 : 52;
    return { x: this.x - 13, y: this.y - h, w: 26, h };
  }

  center() {
    return [this.x, this.y - (this.duck ? 18 : 30)];
  }

  update(dt, inp) {
    this.t += dt;
    this.iframes = Math.max(0, this.iframes - dt);
    this.fireCd -= dt;
    this.dashCd -= dt;
    this.flashCd -= dt;
    this.flashGlow = Math.max(0, this.flashGlow - dt * 1.6);
    this.hurtT = Math.max(0, this.hurtT - dt);
    this.squash += (1 - this.squash) * Math.min(1, dt * 14);

    if (this.dead) {
      this.vy += GRAV * 0.3 * dt;
      this.y += this.vy * dt;
      return;
    }

    const ax = this.locked ? 0 : inp.axisX;
    const ay = this.locked ? 0 : inp.axisY;
    const pressed = (a) => !this.locked && inp.pressed(a);
    const held = (a) => !this.locked && inp.down(a);

    // ---- Destello (esquiva/contragolpe propio) ----
    if (this.flashT > 0) {
      this.flashT -= dt;
      if (this.flashT <= 0) this.flashCd = FLASH_CD;
    } else if (pressed('flash') && this.flashCd <= 0) {
      this.flashT = FLASH_WIN;
      this.game.audio.sfx('flashTry');
    }

    // ---- Dash ----
    if (this.dashT > 0) {
      this.dashT -= dt;
      this.vx = this.face * DASH_V;
      this.vy = 0;
      this.x += this.vx * dt;
      this.x = clamp(this.x, 20, W - 20);
      if (Math.random() < 0.6) this.game.fx.puff(this.x - this.face * 16, this.y - 20 + Math.random() * 16, 5 + Math.random() * 4, 'rgba(255,240,200,0.8)');
      return;
    }
    if (pressed('dash') && this.dashCd <= 0 && (this.onGround || this.airDash)) {
      if (ax) this.face = Math.sign(ax);
      this.dashT = DASH_T;
      this.dashCd = 0.42;
      if (!this.onGround) this.airDash = false;
      this.duck = false;
      this.squash = 0.75;
      this.game.audio.sfx('dash');
      return;
    }

    // ---- Movimiento ----
    this.duck = this.onGround && ay > 0;
    if (ax) this.face = Math.sign(ax);
    const target = this.duck ? 0 : ax * SPEED;
    this.vx += (target - this.vx) * Math.min(1, dt * (this.onGround ? 22 : 12));
    this.x += this.vx * dt;
    this.x = clamp(this.x, 20, W - 20);

    // ---- Salto ----
    this.jumpBuf = pressed('jump') ? 0.12 : this.jumpBuf - dt;
    this.coyote = this.onGround ? 0.09 : this.coyote - dt;
    if (this.jumpBuf > 0 && this.coyote > 0) {
      this.vy = -JUMP_V;
      this.onGround = false;
      this.coyote = 0;
      this.jumpBuf = 0;
      this.squash = 1.35;
      this.game.audio.sfx('jump');
    }
    if (!held('jump') && this.vy < -260) this.vy += GRAV * 1.6 * dt; // salto variable
    this.vy += GRAV * dt;
    this.vy = Math.min(this.vy, 1100);
    this.y += this.vy * dt;
    if (this.y >= GROUND) {
      if (!this.onGround) {
        this.squash = 0.7;
        this.game.audio.sfx('land');
        this.game.fx.puff(this.x - 10, GROUND - 4, 7, 'rgba(240,225,190,0.8)');
        this.game.fx.puff(this.x + 10, GROUND - 4, 7, 'rgba(240,225,190,0.8)');
      }
      this.y = GROUND;
      this.vy = 0;
      this.onGround = true;
      this.airDash = true;
    } else {
      this.onGround = false;
    }

    if (Math.abs(this.vx) > 30 && this.onGround) this.runPhase += dt * 11;

    // ---- Disparo ----
    let dx = ax;
    let dy = ay;
    if (this.duck) dy = 0;
    if (!dx && !dy) dx = this.face;
    if (dy < 0 && !ax) dx = 0;
    if (this.onGround && dy > 0) dy = 0;
    const m = Math.hypot(dx, dy) || 1;
    this.aim = [dx / m, dy / m];

    if (pressed('swap')) {
      this.weapon = (this.weapon + 1) % WEAPONS.length;
      this.game.audio.sfx('tick');
    }

    this.shooting = held('shoot');
    if (this.shooting && this.fireCd <= 0) this.fire();

    if (pressed('super') && this.meter >= METER_MAX) this.fogonazo();
  }

  handPos() {
    const [ax, ay] = this.aim;
    const sy = this.duck ? this.y - 18 : this.y - 36;
    return [this.x + ax * 26, sy + ay * 22];
  }

  fire() {
    const g = this.game;
    const [ax, ay] = this.aim;
    const [hx, hy] = this.handPos();
    if (this.charged > 0) {
      this.charged--;
      g.shots.push({ kind: 'beam', x: hx, y: hy, vx: ax * 1400, vy: ay * 1400, r: 14, dmg: 16, life: 0.8, seek: true });
      g.audio.sfx('beam');
      this.fireCd = 0.18;
      return;
    }
    const w = WEAPONS[this.weapon];
    this.fireCd = w.rate;
    if (w.id === 'chispazo') {
      const wob = (Math.random() - 0.5) * 6;
      g.shots.push({ kind: 'spark', x: hx - ay * wob, y: hy + ax * wob, vx: ax * 1050, vy: ay * 1050, r: 9, dmg: 1, life: 1.2 });
      g.audio.sfx('shot');
    } else if (w.id === 'bengala') {
      const base = Math.atan2(ay, ax);
      for (let i = -1; i <= 1; i++) {
        const a = base + i * 0.2 + (Math.random() - 0.5) * 0.08;
        g.shots.push({ kind: 'flare', x: hx, y: hy, vx: Math.cos(a) * 820, vy: Math.sin(a) * 820, r: 10, dmg: 1.15, life: 0.34 });
      }
      g.audio.sfx('spread');
    } else {
      g.shots.push({ kind: 'rocket', x: hx, y: hy, vx: ax * 380, vy: ay * 380, r: 11, dmg: 2.6, life: 2.4, homing: true });
      g.audio.sfx('rocket');
    }
  }

  fogonazo() {
    this.meter = 0;
    this.iframes = Math.max(this.iframes, 1.4);
    this.stats.supers++;
    this.game.superFlash(this);
  }

  // Un proyectil toca a Chispa. Devuelve true si lo absorbe con un Destello.
  touch(proj) {
    if (this.dead) return false;
    if (this.flashT > 0) {
      this.absorb(proj);
      return true;
    }
    if (this.iframes > 0) return false;
    this.hurt();
    return false;
  }

  absorb(proj) {
    const g = this.game;
    this.flashT = FLASH_WIN * 0.6; // permite encadenar
    this.flashGlow = 1;
    this.iframes = Math.max(this.iframes, 0.45);
    this.meter = Math.min(METER_MAX, this.meter + 1);
    this.charged = Math.min(3, this.charged + 1);
    this.stats.flashes++;
    g.audio.sfx('flash');
    g.hitstop = 0.07;
    const [cx, cy] = this.center();
    g.fx.word(cx, cy - 46, '¡ZAS!');
    g.fx.ring(cx, cy, COL.glowHot);
    // contragolpe inmediato: rayo reflejado hacia el jefe
    const t = g.boss?.aimPoint?.(cx, cy);
    if (t) {
      const a = Math.atan2(t[1] - cy, t[0] - cx);
      g.shots.push({ kind: 'beam', x: cx, y: cy, vx: Math.cos(a) * 1300, vy: Math.sin(a) * 1300, r: 14, dmg: 14, life: 0.9, seek: true });
    }
  }

  hurt() {
    this.hp--;
    this.stats.hits++;
    this.iframes = 1.7;
    this.hurtT = 0.35;
    this.vy = -420;
    this.onGround = false;
    this.vx = -this.face * 200;
    this.game.audio.sfx('hurt');
    this.game.film.shake = 10;
    const [cx, cy] = this.center();
    this.game.fx.burst(cx, cy, '#ffffff');
    if (this.hp <= 0) {
      this.dead = true;
      this.vy = -500;
      this.game.onPlayerDead();
    }
  }

  // ---------------- Dibujo ----------------
  draw(ctx) {
    const blinkHide = this.iframes > 0 && this.hurtT <= 0 && this.flashGlow <= 0 && Math.floor(this.t * 20) % 2 === 0;
    const t = t24(this.t);
    const f = this.face;
    ctx.save();
    ctx.translate(Math.round(this.x), Math.round(this.y));

    // halo de luz del abdomen (luz de luciérnaga)
    const pulse = 0.75 + 0.25 * Math.sin(t * 6);
    const glowR = 60 + this.flashGlow * 70 + (this.flashT > 0 ? 25 : 0);
    const gg = ctx.createRadialGradient(-f * 14, -26, 2, -f * 14, -26, glowR);
    gg.addColorStop(0, `rgba(255,236,140,${0.45 * pulse + this.flashGlow * 0.4})`);
    gg.addColorStop(1, 'rgba(255,236,140,0)');
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = gg;
    ctx.fillRect(-f * 14 - glowR, -26 - glowR, glowR * 2, glowR * 2);
    ctx.globalCompositeOperation = 'source-over';

    if (blinkHide) {
      ctx.restore();
      return;
    }

    if (this.dead) ctx.rotate(Math.sin(this.t * 10) * 0.3);

    // squash & stretch
    const sq = this.squash;
    ctx.scale(f / Math.sqrt(sq) , sq);
    if (this.dashT > 0) ctx.transform(1, 0, -0.35, 1, 0, 0);
    if (this.duck) ctx.scale(1.15, 0.62);

    const air = !this.onGround;
    const run = Math.abs(this.vx) > 30 && !air;
    const ph = run ? Math.floor(this.runPhase * 2.2) / 2.2 : 0;
    const bob = run ? Math.abs(Math.sin(ph)) * -4 : Math.sin(t * 3) * 1.2;

    // ---- alas ----
    const flap = air ? Math.sin(t * 50) : Math.sin(t * 4) * 0.3;
    ctx.save();
    ctx.globalAlpha = 0.55;
    inkBlob(ctx, -10, -50 + bob, 12, 6 + flap * 3, '#cfe9f2', 1.5, 40, -0.9 + flap * 0.4);
    inkBlob(ctx, -4, -52 + bob, 11, 5 + flap * 3, '#e5f5fa', 1.5, 44, -1.3 + flap * 0.4);
    ctx.restore();

    // ---- brazo trasero ----
    const sh = [-3, -36 + bob];
    const swing = run ? Math.sin(ph + Math.PI) * 10 : 0;
    const backHand = [-15 + swing, -22 + bob];
    hose(ctx, sh[0], sh[1], backHand[0], backHand[1], 5, 4.2, 60);
    glove(ctx, backHand[0], backHand[1], Math.PI / 2 + 0.4, 0.8, 61);

    // ---- piernas ----
    const hip = [0, -18 + bob];
    let l1, l2;
    if (air) {
      l1 = [-8, -4];
      l2 = [9, -8];
    } else if (run) {
      l1 = [Math.sin(ph) * 14, -Math.max(0, Math.cos(ph)) * 8];
      l2 = [Math.sin(ph + Math.PI) * 14, -Math.max(0, Math.cos(ph + Math.PI)) * 8];
    } else {
      l1 = [-7, 0];
      l2 = [8, 0];
    }
    for (const [i, l] of [l1, l2].entries()) {
      hose(ctx, hip[0] + (i ? 4 : -4), hip[1], l[0], l[1] - 4, (i ? -1 : 1) * 4, 4.5, 70 + i * 5);
      inkBlob(ctx, l[0] + 5, l[1] - 3, 9, 5, COL.boot, 2, 80 + i * 3);
      inkBlob(ctx, l[0] + 7, l[1] - 5, 3, 1.5, 'rgba(255,255,255,0.35)', 0.1, 90 + i);
    }

    // ---- abdomen luminoso ----
    const tailGlow = 0.7 + 0.3 * pulse + this.flashGlow;
    const tailCol = this.flashT > 0 ? COL.glowHot : `rgb(255,${Math.floor(200 + 30 * tailGlow)},${Math.floor(90 + 60 * this.flashGlow)})`;
    inkBlob(ctx, -15, -26 + bob, 14, 10.5, tailCol, 2.5, 100, -0.35);
    ctx.strokeStyle = 'rgba(120,80,20,0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-12, -35 + bob);
    ctx.quadraticCurveTo(-16, -26 + bob, -11, -17 + bob);
    ctx.moveTo(-19, -34 + bob);
    ctx.quadraticCurveTo(-23, -27 + bob, -19, -19 + bob);
    ctx.stroke();

    // ---- cuerpo ----
    inkBlob(ctx, 0, -31 + bob, 11.5, 14, INK, 1, 110);
    // pajarita roja
    inkBlob(ctx, 3, -42 + bob, 4, 3, COL.red, 1.5, 112, 0.3);
    inkBlob(ctx, 9, -41 + bob, 4, 3, COL.red, 1.5, 113, -0.3);

    // ---- cabeza ----
    const hx = 4;
    const hy = -58 + bob;
    // antenas
    const ant = Math.sin(t * 7) * 3 + (air ? -4 : 0);
    hose(ctx, hx - 2, hy - 15, hx - 12 + ant, hy - 32, 5, 2.6, 120);
    hose(ctx, hx + 6, hy - 15, hx + 12 + ant, hy - 33, -5, 2.6, 121);
    inkBlob(ctx, hx - 12 + ant, hy - 33, 4, 4, COL.glow, 1.5, 122);
    inkBlob(ctx, hx + 12 + ant, hy - 34, 4, 4, COL.glow, 1.5, 123);
    inkBlob(ctx, hx, hy, 17, 16, INK, 1, 130);
    // máscara de la cara
    ctx.fillStyle = '#f6dcb4';
    ctx.beginPath();
    ctx.ellipse(hx + 6, hy + 4, 12, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(hx + 3, hy - 4, 6.5, 8, -0.2, 0, Math.PI * 2);
    ctx.ellipse(hx + 12, hy - 4, 6.5, 8, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // ojos de pastel
    const blink = (this.t % 3.2) < 0.08 ? 1 : 0;
    const look = this.aim[1] * 0.8;
    const hurt = this.hurtT > 0 || this.dead;
    if (hurt) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      for (const ex of [hx + 3, hx + 13]) {
        ctx.beginPath();
        ctx.moveTo(ex - 3, hy - 7);
        ctx.lineTo(ex + 3, hy - 1);
        ctx.moveTo(ex + 3, hy - 7);
        ctx.lineTo(ex - 3, hy - 1);
        ctx.stroke();
      }
    } else {
      pieEye(ctx, hx + 3, hy - 4, 4.6, 7, 0.6, look, 140, blink);
      pieEye(ctx, hx + 13, hy - 4, 4.6, 7, 0.6, look, 145, blink);
    }
    // nariz y sonrisa
    inkBlob(ctx, hx + 11, hy + 4, 3.2, 2.6, '#d4553b', 1.2, 150);
    if (hurt) {
      inkBlob(ctx, hx + 9, hy + 11, 4, 3, '#7a1f12', 1.5, 152);
    } else if (this.shooting || this.flashGlow > 0) {
      inkBlob(ctx, hx + 9, hy + 10, 5, 3.6, '#7a1f12', 1.6, 153);
      inkBlob(ctx, hx + 9, hy + 12, 3, 1.5, '#e06a5a', 0.1, 154);
    } else {
      stroke(ctx, quad(hx + 2, hy + 8, hx + 9, hy + 14, hx + 16, hy + 7, 6), 2.2, INK, 155, 0.6);
    }
    // gorrita de farolero
    inkBlob(ctx, hx - 2, hy - 13, 11, 5.5, COL.teal, 2, 160, -0.2);
    inkBlob(ctx, hx + 9, hy - 12, 7, 2.2, COL.teal, 1.6, 161, 0.05);

    // ---- brazo delantero (apunta) ----
    const ax = this.aim[0] * f;
    const ay = this.aim[1];
    const fs = [3, -36 + bob];
    const reach = this.shooting ? 25 : 14;
    const hand = this.shooting || this.fireCd > -0.2 ? [fs[0] + ax * reach + 4, fs[1] + ay * reach] : [fs[0] + 12, fs[1] + 12];
    hose(ctx, fs[0], fs[1], hand[0], hand[1], -4, 4.2, 170);
    const kick = this.fireCd > WEAPONS[this.weapon].rate * 0.6 ? -2 : 0;
    glove(ctx, hand[0] + ax * kick, hand[1] + ay * kick, Math.atan2(ay, ax), 0.85, 171, this.shooting ? 1 : 0);

    ctx.restore();

    // ventana de Destello: anillo de luz alrededor
    if (this.flashT > 0) {
      const [cx, cy] = this.center();
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(255,240,170,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      const r = 40 + jit(9) * 2;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + this.t * 6;
        ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        ctx.lineTo(cx + Math.cos(a) * (r + 10), cy + Math.sin(a) * (r + 10));
      }
      ctx.stroke();
      ctx.restore();
    }
  }
}
