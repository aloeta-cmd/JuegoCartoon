// Jefa final: Madame Polilla, en la sala del Cine Gran Farolillo.
// F1 «Obertura»: polvo de escamas, rayos de proyector desde los ocelos (saltar/agacharse) y sobrinas polillas.
// F2 «Apagón»: se come la luz del proyector; la sala queda a oscuras salvo el brillo de Chispa
//     y se lanza en picado desde la penumbra (avisan sus ojos encendidos).
// F3 «Gran aria»: baja al escenario con las alas rotas y canta: notas en onda y rollos de película por el suelo.
import { INK, jit } from '../engine/ink.js';
import { W, H, GROUND, clamp, rand, lerp } from './consts.js';
import { shaded, ell } from './chispa_art.js';
import { drawPolilla, drawNote, PPAL } from './polilla_art.js';
import { moth } from './enemy_moth.js';
import { BossBase } from './boss_base.js';
import { fan, aim, heights } from '../engine/patterns.js';
import DATA from '../content/shows/polilla.js';
import { tr } from '../i18n/index.js';

// foto para la Gaceta
export function photo(ctx, x, y, s, t) {
  drawPolilla(ctx, x, y - 10 * s, s * 0.55, { t, mood: 'ko', arms: 'faint', flap: 0.2, torn: true, id: 7500 });
}

const HOME = [720, 210];

export class Polilla extends BossBase {
  constructor(game) {
    super(game, DATA);
    this.x = HOME[0];
    this.y = -200;
    this.mood = 'diva';
    this.arms = 'pose';
    this.flapK = 1;
    this.glow = 0;
    this.eyeGlow = false;
    this.torn = false;
    this.scale = 1;
    this.lights = 0; // 0 sala iluminada · 1 apagón total
    this.lightsTarget = 0;
    this.hidden = false;
  }

  run(gen) {
    super.run(gen);
    this.contact = false;
    this.arms = 'pose';
    this.glow = 0;
    this.hidden = false;
    this.eyeGlow = false;
  }

  *intro() {
    for (let i = 0; i < 40; i++) {
      this.y = lerp(-200, HOME[1], easeOut(i / 39));
      yield 1 / 40;
    }
    this.arms = 'clasp';
    this.say(tr('¡Querida, llegas tarde a MI función!'), 1.3);
    yield 1.2;
    this.arms = 'pose';
    this.invuln = false;
  }

  update(dt) {
    this.tick(dt);
    this.lights += (this.lightsTarget - this.lights) * Math.min(1, dt * 2);
    this.updateHazards(dt);
    if (this.ko) return this.updateKo(dt);
    if (this.contact)
      for (const p of this.game.players) {
        const [cx, cy] = p.center();
        if (!p.dead && this.targets().some((c) => Math.hypot(c[0] - cx, c[1] - cy) < c[2] + 14) && (p.flashT > 0 || p.iframes <= 0)) {
          const absorbed = p.touch({ kind: 'polilla' });
          if (absorbed) this.damage(20);
        }
      }
    this.stepScript(dt);
  }

  *glide(tx, ty, dur, steps = 20) {
    const x0 = this.x;
    const y0 = this.y;
    for (let i = 1; i <= steps; i++) {
      const k = easeInOut(i / steps);
      this.x = lerp(x0, tx, k);
      this.y = lerp(y0, ty, k);
      yield dur / steps;
    }
  }

  // ---- polvo de escamas: motas que flotan en onda ----
  *atkDust(n) {
    const g = this.game;
    this.mood = 'diva';
    for (let i = 0; i < n; i++) {
      this.flapK = 3;
      this.arms = 'conduct';
      yield* this.windup(0.25, 1, Math.PI);
      fan(this.x - 40, this.y + 10, Math.PI, 6, 1.3 / 5, 170, (x, y, vx, vy, k) => g.bullets.push(dust(x, y, vx, vy + 30, k * 0.7 + i)));
      g.audio.sfx('spread');
      yield 0.55;
    }
    this.flapK = 1;
    this.arms = 'pose';
    yield 0.9;
  }

  // ---- rayos de proyector desde los ocelos ----
  *atkBeams(n, warn) {
    const g = this.game;
    this.mood = 'angry';
    this.say(tr('¡Luces... cámara...!'), 0.8);
    const hs = heights(n);
    for (let i = 0; i < n; i++) {
      const high = hs[i];
      this.glow = 1;
      this.flapK = 0.3;
      this.hazards.push({ kind: 'beam', y: high ? GROUND - 70 : GROUND - 22, warn, live: 0.32, t: 0 });
      g.audio.sfx('warn');
      yield warn;
      g.audio.sfx('beam');
      this.snap(0.7, Math.PI);
      g.film.shake = 4;
      yield 0.5;
    }
    this.glow = 0;
    this.flapK = 1;
    this.mood = 'diva';
    yield 0.8;
  }

  // ---- sobrinas polillas ----
  *atkNieces(n) {
    const g = this.game;
    this.arms = 'reach';
    this.mood = 'diva';
    this.say(tr('¡Niñas, a escena!'), 0.9);
    yield* this.windup(0.4, 0.8, Math.PI);
    for (let i = 0; i < n; i++) g.bullets.push(moth(W + 40 + i * 70, 110 + (i % 2) * 80, i * 0.35));
    g.audio.sfx('warn');
    this.arms = 'pose';
    yield 2.6;
  }

  // ---- F2: picado desde la oscuridad ----
  *atkSwoop() {
    const g = this.game;
    const fromLeft = Math.random() < 0.5;
    this.mood = 'hungry';
    yield* this.glide(this.x, -220, 0.45, 10);
    this.hidden = true;
    const sx = fromLeft ? 30 : W - 30;
    const tx = clamp(g.player.x, 160, W - 160);
    this.x = sx;
    this.y = 140;
    // aviso: en la penumbra sólo se ven sus ojos encendidos, al borde de la sala
    this.eyeGlow = true;
    this.hidden = false;
    this.say(tr('¡Ñam!'), 0.6);
    g.audio.sfx('warn');
    yield 0.8;
    const ex = fromLeft ? W + 200 : -200;
    const ybot = GROUND - 62;
    const steps = 34;
    this.contact = true;
    g.audio.sfx('dash');
    this.snap(1, fromLeft ? 0 : Math.PI);
    for (let i = 1; i <= steps; i++) {
      this.x = lerp(sx, ex, i / steps);
      const end = (this.x - tx) * (sx - tx) > 0 ? sx : ex;
      const u = (this.x - tx) / (end - tx);
      this.y = ybot + (140 - ybot) * u * u;
      yield 1.0 / steps;
    }
    this.contact = false;
    this.eyeGlow = false;
    this.x = HOME[0];
    this.y = -220;
    yield* this.glide(HOME[0], HOME[1], 0.6, 12);
    this.mood = 'diva';
    yield 0.6;
  }

  // ---- F3: notas del aria ----
  *atkNotes() {
    const g = this.game;
    this.mood = 'sing';
    this.arms = 'clasp';
    this.say(tr('♪ ¡Laaa-laaaa! ♪'), 1);
    for (let v = 0; v < 3; v++) {
      yield* this.windup(0.2, 0.8);
      const [px, py] = g.player.center();
      const [ox, oy] = [this.x - 30, this.y - 30];
      fan(ox, oy, aim(ox, oy, px, py), 4, 0.18, 250, (x, y, vx, vy, i) => g.bullets.push(note(x, y, vx, vy, i, i === 2)));
      this.mouth = 1;
      g.audio.sfx('flash');
      yield 0.5;
    }
    this.mood = 'diva';
    this.arms = 'pose';
    yield 0.9;
  }

  // ---- F3: rollos de película que ruedan por el suelo ----
  *atkFilm() {
    const g = this.game;
    this.mood = 'angry';
    this.arms = 'reach';
    this.say(tr('¡Corten!'), 0.7);
    for (let i = 0; i < 3; i++) {
      yield* this.windup(0.25, 1, Math.PI);
      g.bullets.push(filmRoll(this.x - 60, GROUND - 18, -300 - i * 40));
      g.audio.sfx('rocket');
      yield 0.7;
    }
    this.arms = 'pose';
    this.mood = 'diva';
    yield 0.8;
  }

  *transition(to) {
    const g = this.game;
    this.invuln = true;
    this.hazards = [];
    g.clearBullets();
    g.audio.sfx('boom');
    g.impact(this.x, this.y);
    g.film.shake = 10;
    if (to === 2) {
      this.mood = 'hungry';
      this.say(tr('¡Qué luz tan... DELICIOSA!'), 1.3);
      yield* this.glide(860, 90, 0.8, 16);
      this.arms = 'reach';
      for (let i = 0; i < 6; i++) {
        this.mouth = 1;
        g.audio.sfx('drop');
        yield 0.18;
      }
      g.audio.sfx('lose');
      this.lightsTarget = 0.88;
      g.setDark(0);
      g.audio.setIntensity(1);
      this.phase = 2;
      g.fx.word(W / 2, 200, tr('¡APAGÓN!'), '#fff6c8', 46);
      yield* this.glide(HOME[0], HOME[1], 0.7, 14);
    } else {
      this.say(tr('¡Mi GRAN ARIA!'), 1.2);
      this.mood = 'sing';
      this.torn = true;
      this.lightsTarget = 0.35;
      yield* this.glide(760, GROUND - 170, 0.9, 18);
      g.film.shake = 12;
      g.audio.sfx('boom');
      g.audio.setIntensity(2);
      this.phase = 3;
      yield 0.6;
    }
    this.arms = 'pose';
    this.mood = 'diva';
    this.invuln = false;
  }

  updateHazards(dt) {
    const g = this.game;
    for (const h of this.hazards) {
      h.t += dt;
      if (h.warn > 0) {
        h.warn -= dt;
        continue;
      }
      h.live -= dt;
      for (const p of g.players) {
        if (!(h.live > 0) || p.dead || (h.hitBy || []).includes(p)) continue;
        const b = p.box;
        if (b.y < h.y + 12 && b.y + b.h > h.y - 12 && b.x < this.x - 40) {
          (h.hitBy = h.hitBy || []).push(p);
          if (p.flashT > 0 || p.iframes <= 0) p.touch({ kind: 'beam' });
        }
      }
    }
    this.hazards = this.hazards.filter((h) => h.warn > 0 || h.live > 0);
  }

  // ---------------- Daño ----------------
  targets() {
    const s = this.scale;
    return [
      [this.x - 4 * s, this.y - 62 * s, 44 * s],
      [this.x, this.y + 20 * s, 44 * s],
    ];
  }

  aimPoint(fx, fy) {
    if (this.hidden || this.y < -60) return null;
    return super.aimPoint(fx, fy);
  }

  hittable() {
    return !this.ko && !this.hidden;
  }

  knockout() {
    const g = this.game;
    this.ko = true;
    this.koT = 0;
    this.hazards = [];
    this.mood = 'hurt';
    this.arms = 'faint';
    this.bubble = null;
    this.lightsTarget = 0;
    this.eyeGlow = false;
    this.hidden = false;
    g.clearBullets();
    g.film.flash = 1;
    g.audio.sfx('boom');
    g.onBossKO();
  }

  updateKo(dt) {
    const g = this.game;
    this.koT += dt;
    this.y = Math.min(GROUND - 120, this.y + dt * 120);
    this.x += (W / 2 + 200 - this.x) * dt;
    if (this.koT < 2 && Math.random() < 0.35) {
      g.fx.burst(this.x + rand(-60, 60), this.y + rand(-80, 60), Math.random() < 0.5 ? '#fff6c8' : PPAL.wing);
      g.audio.sfx('hit');
    }
    if (this.koT > 1.2) this.mood = 'ko';
    if (this.koT > 2.2 && !this.done) {
      this.done = true;
      g.fx.word(this.x, this.y - 150, tr('¡BRAVO!'), '#fff6c8', 40);
    }
  }

  drawHazards(ctx) {
    for (const h of this.hazards) {
      const x1 = this.x - 60;
      if (h.warn > 0) {
        ctx.strokeStyle = `rgba(255,236,170,${0.4 + 0.4 * Math.sin(h.t * 30)})`;
        ctx.setLineDash([14, 10]);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, h.y);
        ctx.lineTo(x1, h.y);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const k = clamp(h.live / 0.32, 0, 1);
        ctx.fillStyle = `rgba(255,236,170,${0.35 * k})`;
        ctx.fillRect(0, h.y - 26, x1, 52);
        ctx.fillStyle = `rgba(255,250,220,${0.9 * k})`;
        ctx.fillRect(0, h.y - 10, x1, 20);
        ctx.restore();
        // motas de polvo en el haz
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        for (let i = 0; i < 12; i++) ctx.fillRect(((i * 97 + h.t * 900) % x1) | 0, h.y - 8 + ((i * 7) % 16), 3, 2);
      }
    }
  }

  draw(ctx) {
    if (this.hidden) return;
    const g = this.game;
    const s = this.scale;
    const p = g.player;
    const dx = p.x - this.x;
    const dy = p.y - 40 - (this.y - 62);
    const m = Math.hypot(dx, dy) || 1;
    ctx.save();
    if (this.done) ctx.globalAlpha = 1;
    const shake = this.ko && this.koT < 2 ? Math.sin(this.koT * 70) * 4 : 0;
    // en picado se inclina
    drawPolilla(ctx, this.x + shake, this.y, s, {
      t: this.t,
      mood: this.mood,
      arms: this.arms,
      flap: this.ko ? 0.15 : 0.5 + 0.5 * Math.sin(this.t * 5 * this.flapK),
      glow: this.glow,
      torn: this.torn,
      mouth: this.mouth,
      eyeGlow: this.eyeGlow,
      look: [dx / m, dy / m],
      id: 1,
    });
    if (this.hitFlash > 0.5) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,240,220,0.16)';
      ctx.beginPath();
      ctx.ellipse(this.x, this.y - 20, 110, 110, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // apagón: oscuridad con un círculo de luz alrededor de Chispa
  drawFront(ctx) {
    const g = this.game;
    const L = this.lights;
    if (L > 0.02) {
      // oscuridad en un lienzo aparte, con un agujero de luz por cada jugador
      const dc = this.darkCanvas || (this.darkCanvas = document.createElement('canvas'));
      dc.width = W;
      dc.height = H;
      const d = dc.getContext('2d');
      d.fillStyle = `rgba(8,4,16,${L})`;
      d.fillRect(0, 0, W, H);
      d.globalCompositeOperation = 'destination-out';
      for (const p of g.players) {
        if (p.dead) continue;
        const [cx, cy] = p.center();
        const r = 150 + p.flashGlow * 120 + Math.sin(this.t * 7) * 4;
        const grad = d.createRadialGradient(cx, cy, r * 0.35, cx, cy, r);
        grad.addColorStop(0, 'rgba(0,0,0,1)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        d.fillStyle = grad;
        d.fillRect(cx - r, cy - r, r * 2, r * 2);
      }
      ctx.drawImage(dc, 0, 0);
      // lo que brilla se ve en la oscuridad: proyectiles, ojos y ocelos
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const b of g.bullets) {
        ctx.fillStyle = b.kind === 'moth' ? 'rgba(217,203,228,0.5)' : 'rgba(255,236,170,0.55)';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r + 6, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!this.hidden && !this.ko) {
        ctx.fillStyle = this.eyeGlow ? 'rgba(255,240,150,0.95)' : 'rgba(255,240,150,0.45)';
        for (const ex of [-24, 12]) {
          ctx.beginPath();
          ctx.arc(this.x + ex, this.y - 68, this.eyeGlow ? 12 : 7, 0, Math.PI * 2);
          ctx.fill();
        }
        // ocelos tenues
        ctx.fillStyle = 'rgba(241,196,67,0.25)';
        for (const ox of [-110, 110]) {
          ctx.beginPath();
          ctx.arc(this.x + ox, this.y - 50, 18, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
    if (this.bubble && !this.hidden) drawBubble(ctx, this.x - 160, this.y - 200, this.bubble.text, this.t);
  }
}

// ---------------------------------------------------------------------------
// Proyectiles
// ---------------------------------------------------------------------------
function dust(x, y, vx, vy, ph) {
  return {
    kind: 'dust',
    x,
    y,
    vx,
    vy,
    r: 9,
    t: 0,
    ph,
    update(b, dt) {
      b.t += dt;
      b.x += b.vx * dt;
      b.y += (b.vy + Math.sin(b.t * 4 + b.ph) * 120) * dt;
      b.vy = Math.min(b.vy + 30 * dt, 80);
      return b.x < -30 || b.y > GROUND + 10 || b.y < -40 || b.t > 7;
    },
    draw(ctx, b) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,236,200,0.35)';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.t * 3);
      shaded(
        ctx,
        (c, inf) => {
          c.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            const r = (i % 2 ? 5 : 10) + inf;
            c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          c.closePath();
        },
        PPAL.wing,
        PPAL.wingSh,
        2,
        { k: 0.2 }
      );
      ctx.restore();
    },
  };
}

function note(x, y, vx, vy, i, pink) {
  return {
    kind: 'note',
    x,
    y,
    vx,
    vy,
    r: 11,
    t: 0,
    i,
    pink,
    update(b, dt) {
      b.t += dt;
      const sp = Math.hypot(b.vx, b.vy);
      const nx = -b.vy / sp;
      const ny = b.vx / sp;
      const w = Math.cos(b.t * 7 + b.i) * 140;
      b.x += (b.vx + nx * w) * dt;
      b.y += (b.vy + ny * w) * dt;
      return b.x < -40 || b.x > W + 40 || b.y > GROUND + 10 || b.y < -60;
    },
    draw(ctx, b) {
      drawNote(ctx, b.x, b.y, 10, b.t + b.i, b.pink);
    },
  };
}

function filmRoll(x, y, vx) {
  return {
    kind: 'film',
    x,
    y,
    vx,
    vy: 0,
    r: 18,
    t: 0,
    x0: x,
    update(b, dt) {
      b.t += dt;
      b.x += b.vx * dt;
      return b.x < -60;
    },
    draw(ctx, b) {
      // tira de película que se desenrolla detrás
      ctx.fillStyle = '#2a2230';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      const x1 = b.x;
      const x2 = Math.min(b.x0, b.x + 260);
      ctx.fillRect(x1, GROUND - 14, x2 - x1, 14);
      ctx.strokeRect(x1, GROUND - 14, x2 - x1, 14);
      ctx.fillStyle = '#efe0bd';
      for (let fx = x1 + 6; fx < x2; fx += 12) {
        ctx.fillRect(fx, GROUND - 12, 5, 3);
        ctx.fillRect(fx, GROUND - 5, 5, 3);
      }
      // bobina
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(-b.t * 12);
      shaded(ctx, ell(0, 0, 18, 18, 0, 4700), '#9aa0a8', '#5f646c', 2.8, { k: 0.3 });
      ctx.fillStyle = '#2a2230';
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 9, Math.sin(a) * 9, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  };
}

function drawBubble(ctx, x, y, text, t) {
  ctx.save();
  ctx.font = 'italic bold 20px Georgia, serif';
  const w = ctx.measureText(text).width + 36;
  const bx = clamp(x - w / 2, 10, W - w - 10);
  const by = clamp(y - 30, 10, H - 80);
  ctx.fillStyle = '#fff4fb';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(bx + w / 2, by + 22, w / 2, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PPAL.lips;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + w / 2 + jit(5) * 0.6, by + 23);
  ctx.restore();
}

const easeOut = (t) => 1 - (1 - t) * (1 - t);
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
