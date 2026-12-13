// Chispa, la luciérnaga de goma.
import { jit, INK } from '../engine/ink.js';
import { ChispaAnim } from './chispa_anim.js';
import { drawChispa, drawGhost } from './chispa_art.js';
import { drawPabilo } from './pabilo_art.js';
import { settings } from './settings.js';
import { W, GROUND, COL, clamp } from './consts.js';
import { tr } from '../i18n/index.js';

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
export const ART_SCALE = 0.88;

export class Player {
  constructor(game, slot = 0) {
    this.game = game;
    this.slot = slot;
    this.name = slot === 1 ? 'Pabilo' : 'Chispa';
    this.revive = 0;
    this.x = slot === 1 ? 180 : 250;
    this.y = GROUND;
    this.vx = 0;
    this.vy = 0;
    this.face = 1;
    this.onGround = true;
    this.coyote = 0;
    this.jumpBuf = 0;
    this.maxHp = settings.get('easy') ? 5 : 3;
    this.hp = this.maxHp;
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
    this.anim = new ChispaAnim();
    this.pose = null;
    this.ghosts = [];
    this.victory = false;
    this.wave = false;
  }

  // suelo bajo los pies: el nivel decide (plataformas) o el suelo fijo del escenario
  floorY(prevY) {
    const lv = this.game.level;
    if (lv) return lv.floor(this.x, prevY, this.y);
    return this.y >= GROUND ? GROUND : null;
  }

  moveX(dx) {
    const lv = this.game.level;
    this.x += dx;
    if (lv) this.x = lv.pushX(this.x, this.y, dx);
    const [mn, mx] = this.game.bounds ? this.game.bounds() : [20, W - 20];
    this.x = clamp(this.x, mn, mx);
  }

  get box() {
    const h = this.duck ? 30 : 52;
    return { x: this.x - 13, y: this.y - h, w: 26, h };
  }

  center() {
    return [this.x, this.y - (this.duck ? 18 : 30)];
  }

  update(dt, inp) {
    const wasGround = this.onGround;
    const wasFace = this.face;
    const wasDash = this.dashT > 0;
    this.step(dt, inp);
    if (wasDash && this.dashT <= 0) this.anim.fire('dashEnd');
    if (wasFace !== this.face && this.onGround && !(this.dashT > 0)) this.anim.fire('turn');
    if (!wasGround && this.onGround && this.dead) this.anim.fire('land');
    // fantasmas del dash
    if (this.dashT > 0 && this.pose && Math.floor(this.t * 60) % 3 === 0) this.ghosts.push({ x: this.x, y: this.y, face: this.face, pose: this.pose, life: 0.18 });
    for (const g of this.ghosts) g.life -= dt;
    this.ghosts = this.ghosts.filter((g) => g.life > 0);
    this.pose = this.anim.update(dt, this.animState());
  }

  step(dt, inp) {
    this.t += dt;
    this.iframes = Math.max(0, this.iframes - dt);
    this.fireCd -= dt;
    this.dashCd -= dt;
    this.flashCd -= dt;
    this.flashGlow = Math.max(0, this.flashGlow - dt * 1.6);
    this.hurtT = Math.max(0, this.hurtT - dt);
    this.hurtBlink = Math.max(0, (this.hurtBlink || 0) - dt);
    this.squash += (1 - this.squash) * Math.min(1, dt * 14);

    if (this.dead || this.victory) {
      this.vx *= 0.9;
      this.moveX(this.vx * dt);
      this.vy += GRAV * dt;
      const prevY = this.y;
      this.y += this.vy * dt;
      const fl = this.vy >= 0 ? this.floorY(prevY) : null;
      if (fl != null) {
        if (!this.onGround) this.game.fx.puff(this.x, fl - 4, 10, 'rgba(240,225,190,0.8)');
        this.y = fl;
        this.vy = 0;
        this.onGround = true;
      } else this.onGround = false;
      this.shooting = false;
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
      this.flashT = FLASH_WIN * (settings.get('easy') ? 1.5 : 1);
      this.game.audio.sfx('flashTry');
    }

    // ---- Dash ----
    if (this.dashT > 0) {
      this.dashT -= dt;
      this.vx = this.face * DASH_V;
      this.vy = 0;
      this.moveX(this.vx * dt);
      if (this.game.level && this.onGround && this.floorY(this.y - 2) == null) this.onGround = false;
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
    this.moveX(this.vx * dt);

    // ---- Salto ----
    this.jumpBuf = pressed('jump') ? 0.12 : this.jumpBuf - dt;
    this.coyote = this.onGround ? 0.09 : this.coyote - dt;
    if (this.jumpBuf > 0 && this.coyote > 0) {
      this.vy = -JUMP_V;
      this.onGround = false;
      this.coyote = 0;
      this.jumpBuf = 0;
      this.squash = 1.35;
      this.anim.fire('jump');
      this.game.audio.sfx('jump');
    }
    if (!held('jump') && this.vy < -260) this.vy += GRAV * 1.6 * dt; // salto variable
    this.vy += GRAV * dt;
    this.vy = Math.min(this.vy, 1100);
    const prevY = this.y;
    this.y += this.vy * dt;
    const fl = this.vy >= 0 ? this.floorY(prevY) : null;
    if (fl != null) {
      if (!this.onGround) {
        this.squash = 0.7;
        this.anim.fire('land');
        this.game.audio.sfx('land');
        this.game.fx.puff(this.x - 10, fl - 4, 7, 'rgba(240,225,190,0.8)');
        this.game.fx.puff(this.x + 10, fl - 4, 7, 'rgba(240,225,190,0.8)');
      }
      this.y = fl;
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

    this.shooting = held('shoot') || (settings.get('autofire') && !this.locked && !this.dead);
    if (this.shooting && this.fireCd <= 0) this.fire();

    if (pressed('super') && this.meter >= METER_MAX) this.fogonazo();
  }

  handPos() {
    // misma geometría que el brazo que apunta en chispa_anim.js
    const p = this.pose;
    const S = ART_SCALE;
    const lean = p ? p.lean : 0.03;
    const hipY = -26 + (p ? p.hipY : 0);
    const sx = p ? p.sx : 1;
    const sy = p ? p.sy : 1;
    const ax = this.aim[0] * this.face;
    const ay = this.aim[1];
    const ang = Math.atan2(ay, ax) - lean;
    let hx = 4.5 + Math.cos(ang) * 21;
    let hy = -24 + Math.sin(ang) * 21;
    const d = Math.hypot(hx - 2.5, hy + 45);
    if (d < 30) {
      hx = 2.5 + ((hx - 2.5) * 30) / d;
      hy = -45 + ((hy + 45) * 30) / d;
    }
    hx += Math.cos(ang) * 22;
    hy += Math.sin(ang) * 22;
    const c = Math.cos(lean);
    const sn = Math.sin(lean);
    const wx = hx * c - hy * sn;
    const wy = hipY + hx * sn + hy * c;
    return [this.x + wx * sx * S * this.face, this.y + wy * sy * S];
  }

  fire() {
    const g = this.game;
    this.anim.fire('shot');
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
    this.anim.fire('super');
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
    this.anim.fire('flashHit');
    this.iframes = Math.max(this.iframes, 0.45);
    this.meter = Math.min(METER_MAX, this.meter + 1);
    this.charged = Math.min(3, this.charged + 1);
    this.stats.flashes++;
    g.audio.sfx('flash');
    g.hitstop = 0.07;
    const [cx, cy] = this.center();
    g.fx.word(cx, cy - 46, tr('¡ZAS!'));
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
    this.hurtBlink = 1.7;
    this.anim.fire('hurt');
    this.vy = -420;
    this.onGround = false;
    this.vx = -this.face * 200;
    this.game.audio.sfx('hurt');
    this.game.film.shake = 10;
    const [cx, cy] = this.center();
    this.game.fx.burst(cx, cy, '#ffffff');
    if (this.hp <= 0) {
      this.dead = true;
      this.vy = -520;
      this.game.onPlayerDead(this);
    }
  }

  // ---------------- Animación y dibujo ----------------
  animState() {
    return {
      onGround: this.onGround,
      vx: this.dashT > 0 ? this.face * 640 : this.vx,
      vy: this.vy,
      duck: this.duck,
      dashing: this.dashT > 0,
      shooting: this.shooting || this.fireCd > -0.12,
      aim: [this.aim[0], this.aim[1]],
      flashing: this.flashT > 0,
      meter: Math.min(1, this.meter / METER_MAX + this.charged * 0.06),
      dead: this.dead && this.onGround,
      victory: this.victory,
      wave: this.wave,
    };
  }

  // sólo anima (para el menú)
  animOnly(dt) {
    this.t += dt;
    this.pose = this.anim.update(dt, this.animState());
  }

  draw(ctx) {
    const pose = this.pose;
    if (!pose) return;
    const S = ART_SCALE * (this.drawScale || 1);
    const blinkHide = this.hurtBlink > 0 && this.hurtT <= 0 && !this.victory && !this.dead && Math.floor(this.t * 20) % 2 === 0;
    ctx.save();
    ctx.translate(Math.round(this.x), Math.round(this.y));

    // fantasmas del dash (multiplicación del dibujo)
    for (const g of this.ghosts) {
      ctx.save();
      ctx.translate(g.x - this.x, g.y - this.y);
      ctx.scale(g.face * S, S);
      drawGhost(ctx, g.pose, this.slot === 1 ? '#ffcc4d' : '#f2b84b', 0.28 * (g.life / 0.18));
      ctx.restore();
    }
    if (this.dashT > 0) {
      ctx.strokeStyle = 'rgba(29,20,13,0.6)';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const yy = -14 - i * 14;
        ctx.moveTo(-this.face * (34 + i * 6), yy);
        ctx.lineTo(-this.face * (70 + i * 10), yy);
      }
      ctx.stroke();
    }

    if (!blinkHide) {
      ctx.save();
      ctx.scale(this.face * S, S);
      if (this.slot === 1) drawPabilo(ctx, pose, { t: this.t, id: 1 });
      else drawChispa(ctx, pose, { t: this.t, id: 1 });
      ctx.restore();
    }

    // estrellitas de mareo al perder
    if (this.dead && this.onGround) {
      for (let i = 0; i < 3; i++) {
        const a = this.t * 4 + (i * Math.PI * 2) / 3;
        drawStar(ctx, Math.cos(a) * 26 + this.face * 2, -78 + Math.sin(a) * 6, 6);
      }
    }
    ctx.restore();

    // ventana de Destello: anillo de rayitos alrededor
    if (this.flashT > 0) {
      const [cx, cy] = this.center();
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(255,236,160,0.95)';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const r = 44 + jit(9) * 2;
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2 + this.t * 5;
        ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        ctx.lineTo(cx + Math.cos(a) * (r + 11), cy + Math.sin(a) * (r + 11));
      }
      ctx.stroke();
      ctx.restore();
    }
  }
}

function drawStar(ctx, x, y, r) {
  ctx.fillStyle = '#ebbd52';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
    const rr = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}
