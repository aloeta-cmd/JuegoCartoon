// Jefe 2: Sargento Espantajo, en el Maizal de la Granja Farolillo.
// F1 «Instrucción»: mazorcas que estallan en palomitas y haces de paja a dos alturas (saltar/agacharse).
// F2 «Escuadrón»: silba y llegan los cuervos cadetes, que forman y se lanzan en picado.
// F3 «Molinillo»: sin guerrera, arranca su palo y salta como un saltamontes girando;
//     suelta pipas en abanico y cada aterrizaje levanta ondas de tierra.
import { INK, jit } from '../engine/ink.js';
import { W, GROUND, clamp, rand, lerp } from './consts.js';
import { drawEspantajo, drawCrow, drawCob, drawPopcorn, strawTuft, EPAL } from './espantajo_art.js';
import { shaded, ell } from './chispa_art.js';

export const ESPANTAJO = {
  id: 'espantajo',
  name: 'Sargento Espantajo',
  subtitle: 'La instrucción del Maizal',
  quoteWin: '¡Rompan filas! Me retiro a la reserva...',
  quoteLose: '¡Media vuelta, recluta! ¡A pelar mazorcas!',
  headline: '¡CHISPA DESBANDA AL SARGENTO!',
  progressLabel: 'Instrucción superada',
  song: 'boss2',
  winCard: '¡ROMPAN FILAS!',
  photo(ctx, x, y, s, t) {
    ctx.save();
    ctx.translate(x, y + 70 * s);
    ctx.scale(-1, 1);
    drawEspantajo(ctx, 0, 0, s * 0.62, { t, pose: 'slump', mood: 'ko', id: 7300, cap: true });
    ctx.restore();
  },
};

const S = 0.92;

export class Espantajo {
  constructor(game) {
    this.game = game;
    this.maxHp = 1000;
    this.hp = this.maxHp;
    this.phase = 1;
    this.x = 770;
    this.y = GROUND + 260; // entra desde abajo, como brotando del maizal
    this.face = -1;
    this.t = 0;
    this.pose = 'idle';
    this.poseK = 0;
    this.mood = 'stern';
    this.mouth = 0;
    this.spin = 0;
    this.crow = true;
    this.jacket = true;
    this.hitFlash = 0;
    this.invuln = true;
    this.co = null;
    this.wait = 0;
    this.hazards = [];
    this.ko = false;
    this.koT = 0;
    this.done = false;
    this.last = '';
    this.bubble = null;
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
    this.pose = 'idle';
    this.spin = 0;
  }

  say(text, dur = 0.8) {
    this.bubble = { text, t: dur };
  }

  *intro() {
    for (let i = 0; i < 36; i++) {
      this.y = lerp(GROUND + 260, GROUND, easeOut(i / 35));
      yield 1 / 36;
    }
    this.game.film.shake = 6;
    this.pose = 'salute';
    this.mood = 'shout';
    this.say('¡A FORMAR!');
    yield 0.8;
    this.pose = 'idle';
    this.mood = 'stern';
    this.invuln = false;
  }

  // ---------------- Lógica ----------------
  update(dt) {
    this.t += dt;
    this.hitFlash = Math.max(0, this.hitFlash - dt * 8);
    this.mouth = Math.max(0, this.mouth - dt * 2.5);
    if (this.bubble && (this.bubble.t -= dt) <= 0) this.bubble = null;
    if (this.ko) return this.updateKo(dt);

    if (this.co || this.game.started) {
      this.wait -= dt;
      let guard = 0;
      while (this.wait <= 0 && guard++ < 50) {
        if (!this.co) {
          if (!this.game.started) break;
          this.co = this.nextAttack();
        }
        const co = this.co;
        const r = co.next();
        if (r.done) {
          if (this.co === co) this.co = null;
        } else this.wait += r.value || 0;
      }
    }
  }

  nextAttack() {
    const pick = (opts) => {
      let a;
      do a = opts[Math.floor(Math.random() * opts.length)];
      while (a === this.last && Math.random() < 0.75);
      this.last = a;
      return a;
    };
    if (this.phase === 1) {
      const a = pick(['cobs', 'drill', 'cobs']);
      return a === 'cobs' ? this.atkCobs(3, 1.0) : this.atkDrill(4);
    }
    if (this.phase === 2) {
      const a = pick(['crows', 'cobs', 'crows', 'drill']);
      return a === 'crows' ? this.atkCrows() : a === 'cobs' ? this.atkCobs(4, 0.85) : this.atkDrill(5);
    }
    return this.atkHops();
  }

  // posición en el mundo de un punto local del dibujo
  world(lx, ly) {
    return [this.x + this.face * lx * S, this.y + ly * S];
  }

  *animPose(pose, dur, steps = 10) {
    this.pose = pose;
    for (let i = 1; i <= steps; i++) {
      this.poseK = i / steps;
      yield dur / steps;
    }
  }

  // ---- mazorcas en parábola que estallan en palomitas ----
  *atkCobs(n, gap) {
    const g = this.game;
    for (let i = 0; i < n; i++) {
      this.mood = 'stern';
      yield* this.animPose('throw', 0.28, 6);
      const [hx, hy] = this.world(110, -200);
      const tx = clamp(g.player.x + rand(-70, 70), 40, W - 40);
      const T = 0.95;
      const grav = 900;
      const vx = (tx - hx) / T;
      const vy = (GROUND - 10 - hy - 0.5 * grav * T * T) / T;
      g.bullets.push(cob(hx, hy, vx, vy, grav, this.phase >= 2 ? 6 : 5));
      g.audio.sfx('rocket');
      this.mouth = 0.6;
      yield* this.animPose('throw', 0.22, 5);
      this.pose = 'idle';
      yield gap - 0.5;
    }
    yield 0.6;
  }

  // ---- «¡Firmes!»: haces de paja a ras de suelo o a media altura ----
  *atkDrill(n) {
    const g = this.game;
    this.pose = 'salute';
    this.mood = 'shout';
    this.say('¡FIRMES!');
    g.audio.sfx('warn');
    yield 0.7;
    const words = ['¡UN!', '¡DOS!', '¡UN!', '¡DOS!', '¡AR!'];
    let prev = Math.random() < 0.5;
    for (let i = 0; i < n; i++) {
      const high = Math.random() < 0.6 ? !prev : prev;
      prev = high;
      this.say(words[i % words.length], 0.4);
      this.mouth = 1;
      const y = high ? GROUND - 66 : GROUND - 18;
      // aviso: la paja tiembla en la manga un instante antes
      const [sx] = this.world(70, 0);
      g.bullets.push(strawBolt(sx, y, -470 - this.phase * 30, high));
      g.audio.sfx('spread');
      yield 0.62;
    }
    this.pose = 'idle';
    this.mood = 'stern';
    yield 0.8;
  }

  // ---- escuadrón de cuervos ----
  *atkCrows() {
    const g = this.game;
    this.pose = 'whistle';
    this.mood = 'smug';
    this.say('¡FIUUU!', 0.6);
    g.audio.sfx('rocket');
    yield 0.6;
    const n = 4;
    const crows = [];
    for (let i = 0; i < n; i++) {
      const c = crow(W + 40 + i * 50, 60 + i * 20, 170 + i * 150, 90 + (i % 2) * 50, 1.1 + i * 0.55);
      crows.push(c);
      g.bullets.push(c);
    }
    this.pose = 'idle';
    this.mood = 'stern';
    yield 3.4;
  }

  // ---- F3: saltos girando ----
  *atkHops() {
    const g = this.game;
    for (let h = 0; h < 3; h++) {
      const px = g.player.x;
      let tx = h === 2 ? px : this.x < W / 2 ? rand(560, 860) : rand(100, 400);
      tx = clamp(tx, 90, W - 90);
      this.face = tx < this.x ? -1 : 1;
      // anticipación: se encoge
      this.pose = 'shout';
      this.mood = 'shout';
      yield 0.25;
      const x0 = this.x;
      const T = 0.95;
      const steps = 30;
      let fired = false;
      this.pose = 'spin';
      for (let i = 1; i <= steps; i++) {
        const k = i / steps;
        this.x = lerp(x0, tx, k);
        this.y = GROUND - Math.sin(k * Math.PI) * 230;
        this.spin = k * Math.PI * 2 * this.face * -1;
        if (!fired && k >= 0.5) {
          fired = true;
          const [cx, cy] = this.world(0, -150);
          for (let s = 0; s < 10; s++) {
            const a = (s / 10) * Math.PI * 2 + rand(-0.1, 0.1);
            g.bullets.push(seed(cx, cy, Math.cos(a) * 250, Math.sin(a) * 250));
          }
          g.audio.sfx('spread');
        }
        yield T / steps;
      }
      this.y = GROUND;
      this.spin = 0;
      this.pose = 'idle';
      g.film.shake = 9;
      g.audio.sfx('boom');
      for (const dir of [-1, 1]) g.bullets.push(dirtWave(this.x + dir * 20, dir * 330));
      g.fx.puff(this.x - 30, GROUND - 6, 18, 'rgba(160,120,70,0.8)');
      g.fx.puff(this.x + 30, GROUND - 6, 18, 'rgba(160,120,70,0.8)');
      yield 0.55;
    }
    this.mood = 'smug';
    this.say('¡ESO ES MARCAR EL PASO!', 1);
    yield 1.3;
  }

  *transition(to) {
    const g = this.game;
    this.invuln = true;
    this.hazards = [];
    g.clearBullets();
    g.audio.sfx('boom');
    g.film.shake = 12;
    this.y = GROUND;
    this.spin = 0;
    if (to === 2) {
      this.pose = 'shout';
      this.mood = 'shout';
      this.say('¡CABO! ¡TRAIGA A LA TROPA!', 1.2);
      yield 0.6;
      this.crow = false;
      // el cuervo del gorro sale volando
      const [cx, cy] = this.world(0, -300);
      g.bullets.push(crow(cx, cy, -100, -120, 99, true));
      g.audio.setIntensity(1);
      this.phase = 2;
      yield 0.9;
    } else {
      this.pose = 'shout';
      this.mood = 'shout';
      this.say('¡SE ACABÓ LA INSTRUCCIÓN!', 1.2);
      for (let i = 0; i < 10; i++) {
        this.x += i % 2 ? 7 : -7;
        yield 0.06;
      }
      this.jacket = false;
      for (let i = 0; i < 16; i++) g.fx.puff(this.x + rand(-60, 60), GROUND - 120 * S + rand(-60, 60), rand(8, 16), 'rgba(234,203,98,0.95)');
      g.fx.word(this.x, GROUND - 330, '¡RAAAS!', '#eacb62', 40);
      g.audio.sfx('boom');
      g.setDark(0.12);
      g.audio.setIntensity(2);
      this.phase = 3;
      yield 0.9;
    }
    this.pose = 'idle';
    this.mood = 'stern';
    this.invuln = false;
  }

  // ---------------- Daño ----------------
  targets() {
    const [hx, hy] = this.world(4, -212);
    const [bx, by] = this.world(0, -112);
    return [
      [hx, hy, 50 * S],
      [bx, by, 50 * S],
    ];
  }

  aimPoint(fx, fy) {
    const t = this.targets();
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
    if (this.ko || this.y > GROUND + 40) return false;
    for (const c of this.targets()) if (Math.hypot(c[0] - x, c[1] - y) < c[2] + r) return true;
    return false;
  }

  damage(n) {
    if (this.invuln || this.ko) return;
    this.hp = Math.max(0, this.hp - n);
    this.hitFlash = 1;
    this.game.audio.sfx('hit');
    if (this.hp <= 0) return this.knockout();
    if (this.phase === 1 && this.hp <= 666) this.run(this.transition(2));
    else if (this.phase === 2 && this.hp <= 333) this.run(this.transition(3));
  }

  knockout() {
    const g = this.game;
    this.ko = true;
    this.koT = 0;
    this.hazards = [];
    this.y = GROUND;
    this.spin = 0;
    this.pose = 'slump';
    this.mood = 'ko';
    this.bubble = null;
    g.clearBullets();
    g.film.flash = 0.8;
    g.audio.sfx('boom');
    g.onBossKO();
  }

  updateKo(dt) {
    const g = this.game;
    this.koT += dt;
    if (this.koT < 2.2 && Math.random() < 0.35) {
      const [bx, by] = this.world(rand(-60, 60), rand(-260, -60));
      g.fx.burst(bx, by, Math.random() < 0.5 ? '#fff6c8' : '#eacb62');
      g.audio.sfx('hit');
    }
    if (this.koT > 2.2 && !this.done) {
      this.done = true;
      for (let i = 0; i < 12; i++) g.fx.puff(this.x + rand(-60, 60), GROUND - rand(20, 260) * S, rand(10, 20), 'rgba(234,203,98,0.95)');
      g.setDark(0);
    }
  }

  drawHazards() {}

  draw(ctx) {
    const fade = this.done ? Math.max(0.25, 1 - (this.koT - 2.2) / 0.5) : 1;
    ctx.save();
    ctx.globalAlpha = fade;
    const shake = this.ko && this.koT < 2.2 ? Math.sin(this.koT * 70) * 4 : 0;
    // sombra
    const air = clamp((GROUND - this.y) / 260, 0, 1);
    ctx.fillStyle = `rgba(40,20,5,${0.3 * (1 - air)})`;
    ctx.beginPath();
    ctx.ellipse(this.x, GROUND + 2, 70 * (1 - air * 0.5), 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(this.x + shake, this.y);
    ctx.scale(this.face, 1);
    const p = this.game.player;
    const dx = (p.x - this.x) * this.face;
    const dy = p.y - 40 - (this.y - 200 * S);
    const m = Math.hypot(dx, dy) || 1;
    drawEspantajo(ctx, 0, 0, S, {
      t: this.t,
      pose: this.pose,
      k: this.poseK,
      mood: this.mood,
      mouth: this.mouth,
      look: [dx / m, dy / m],
      spin: this.spin,
      crow: this.crow,
      jacket: this.jacket,
      id: 1,
    });
    if (this.hitFlash > 0.5) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,240,200,0.18)';
      ctx.beginPath();
      ctx.ellipse(0, -170 * S, 90 * S, 150 * S, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    if (this.bubble) drawBubble(ctx, this.x - 150, this.y - 300 * S, this.bubble.text, this.t);
  }
}

// ---------------------------------------------------------------------------
// Proyectiles con su propia lógica y dibujo
// ---------------------------------------------------------------------------
function cob(x, y, vx, vy, grav, pops) {
  return {
    kind: 'cob', x, y, vx, vy, r: 12, grav, rot: 0,
    update(b, dt, g) {
      b.vy += b.grav * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rot += dt * 9;
      if (b.y >= GROUND - 10) {
        g.audio.sfx('drop');
        g.fx.word(b.x, GROUND - 40, '¡POP!', '#fff8e6', 24);
        for (let i = 0; i < pops; i++) {
          const a = -Math.PI / 2 + (i / (pops - 1) - 0.5) * 1.9;
          const sp = rand(380, 480);
          g.bullets.push(popcorn(b.x, GROUND - 14, Math.cos(a) * sp * 0.6, Math.sin(a) * sp));
        }
        return true;
      }
      return false;
    },
    draw(ctx, b) {
      drawCob(ctx, b.x, b.y, 1.3, 4100, b.rot);
    },
  };
}

function popcorn(x, y, vx, vy) {
  return {
    kind: 'popcorn', x, y, vx, vy, r: 9, id: (Math.random() * 1e4) | 0,
    update(b, dt) {
      b.vy += 900 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      return b.y > GROUND;
    },
    draw(ctx, b) {
      drawPopcorn(ctx, b.x, b.y, 8, b.id);
    },
  };
}

function strawBolt(x, y, vx, high) {
  return {
    kind: 'straw', x, y, vx, vy: 0, r: 12, t: 0, high,
    update(b, dt) {
      b.t += dt;
      b.x += b.vx * dt;
      return b.x < -80;
    },
    draw(ctx, b) {
      // haz de paja atado con un lazo
      ctx.save();
      ctx.translate(b.x, b.y);
      for (let i = 0; i < 6; i++) {
        const yy = -6 + i * 2.4;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-26, yy);
        ctx.lineTo(28, yy + jit(i + 30) * 1.5);
        ctx.stroke();
        ctx.strokeStyle = i % 2 ? EPAL.straw : EPAL.strawSh;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-25, yy);
        ctx.lineTo(27, yy + jit(i + 30) * 1.5);
        ctx.stroke();
      }
      shaded(ctx, ell(4, 0, 4, 9, 0, 4200), EPAL.red, '#80261a', 2, { k: 0.1 });
      // líneas de velocidad
      ctx.strokeStyle = 'rgba(29,20,13,0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (const yy of [-8, 0, 8]) {
        ctx.moveTo(34, yy);
        ctx.lineTo(58, yy);
      }
      ctx.stroke();
      ctx.restore();
    },
  };
}

function seed(x, y, vx, vy) {
  return {
    kind: 'seed', x, y, vx, vy, r: 7,
    update(b, dt) {
      b.vy += 120 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      return b.y > GROUND || b.x < -40 || b.x > W + 40 || b.y < -60;
    },
    draw(ctx, b) {
      const a = Math.atan2(b.vy, b.vx);
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(a);
      shaded(ctx, ell(0, 0, 9, 5, 0, 4300), '#4a3a2a', '#2a1f15', 2, { k: 0.15 });
      ctx.strokeStyle = '#e9dcc0';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-6, -1);
      ctx.lineTo(6, -1);
      ctx.moveTo(-5, 2);
      ctx.lineTo(5, 2);
      ctx.stroke();
      ctx.restore();
    },
  };
}

function dirtWave(x, vx) {
  return {
    kind: 'wave', x, y: GROUND - 14, vx, vy: 0, r: 15, life: 3,
    update(b, dt, g) {
      b.life -= dt;
      b.x += b.vx * dt;
      if (Math.random() < 0.3) g.fx.puff(b.x, GROUND - 6, 7, 'rgba(160,120,70,0.7)');
      return b.life <= 0 || b.x < -40 || b.x > W + 40;
    },
    draw(ctx, b) {
      const dir = Math.sign(b.vx);
      ctx.save();
      ctx.translate(b.x, GROUND);
      ctx.scale(dir, 1);
      const p = (c, inf) => {
        c.beginPath();
        c.moveTo(-22 - inf, 0);
        c.quadraticCurveTo(-8, -34 - inf, 14 + inf, -26 - inf);
        c.quadraticCurveTo(6, -14, 18 + inf, 0);
        c.closePath();
      };
      shaded(ctx, p, '#a9784a', '#6f4a28', 3, { k: 0.3 });
      for (let i = 0; i < 3; i++) strawTuft(ctx, -6 + i * 6, -24, -Math.PI / 2 + 0.6, 10, 2, 4400 + i * 9, 0.4);
      ctx.restore();
    },
  };
}

// cuervo cadete: entra, forma, avisa con el brillo de los ojos y se lanza en picado
function crow(x, y, slotX, slotY, delay, leaving = false) {
  return {
    kind: 'crow', x, y, vx: 0, vy: 0, r: 16, hp: leaving ? 0 : 4, state: leaving ? 'leave' : 'in', t: 0, delay, sx: x, sy: y, slotX, slotY,
    id: (Math.random() * 1e4) | 0, noHit: leaving,
    update(b, dt, g) {
      b.t += dt;
      if (b.state === 'leave') {
        b.x += -260 * dt;
        b.y += -140 * dt;
        return b.y < -60;
      }
      if (b.state === 'in') {
        const k = Math.min(1, b.t / 0.9);
        const e = 1 - (1 - k) * (1 - k);
        b.x = lerp(b.sx, b.slotX, e);
        b.y = lerp(b.sy, b.slotY, e) + Math.sin(b.t * 6) * 4;
        if (b.t >= 0.9) {
          b.state = 'hold';
          b.t = 0;
        }
      } else if (b.state === 'hold') {
        b.y = b.slotY + Math.sin(b.t * 6) * 4;
        if (b.t > b.delay) {
          b.state = 'aim';
          b.t = 0;
          g.audio.sfx('warn');
        }
      } else if (b.state === 'aim') {
        if (b.t > 0.45) {
          const [px, py] = g.player.center();
          const a = Math.atan2(py - b.y, px - b.x);
          b.vx = Math.cos(a) * 520;
          b.vy = Math.sin(a) * 520;
          b.state = 'dive';
          g.audio.sfx('dash');
        }
      } else {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.y > GROUND - 14) {
          // rebota del suelo y se va volando
          b.vy = -Math.abs(b.vy) * 0.8;
          b.y = GROUND - 14;
        }
      }
      return b.x < -60 || b.x > W + 80 || b.y < -80;
    },
    draw(ctx, b) {
      const dive = b.state === 'dive';
      const flip = dive ? (b.vx < 0 ? -1 : 1) : -1;
      const rot = dive ? Math.atan2(b.vy, Math.abs(b.vx)) * 0.8 : 0;
      if (b.state === 'aim') {
        // brillo de aviso en el ojo
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(255,230,140,${0.5 + 0.5 * Math.sin(b.t * 40)})`;
        ctx.beginPath();
        ctx.arc(b.x - 14, b.y - 12, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      drawCrow(ctx, b.x, b.y, 1.15, { t: b.t + b.id, id: 4500 + (b.id % 50) * 20, flip, rot, eyes: b.state === 'aim' ? 'wide' : dive ? 'half' : 'open', look: [1, dive ? 0.4 : 0.2] });
    },
    onDeath(g, b) {
      g.fx.word(b.x, b.y - 30, '¡CRAC!', '#fff6c8', 22);
      for (let i = 0; i < 6; i++) g.fx.puff(b.x + rand(-14, 14), b.y + rand(-10, 10), 6, 'rgba(43,36,51,0.9)');
    },
  };
}

function drawBubble(ctx, x, y, text, t) {
  ctx.save();
  ctx.font = 'bold 22px Georgia, serif';
  const w = ctx.measureText(text).width + 34;
  const bx = clamp(x - w / 2, 10, W - w - 10);
  const by = Math.max(10, y - 30);
  ctx.fillStyle = '#fffaf0';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(bx + w / 2, by + 22, w / 2, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bx + w * 0.7, by + 44);
  ctx.lineTo(bx + w * 0.86, by + 66);
  ctx.lineTo(bx + w * 0.6, by + 46);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#b93b2c';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + w / 2 + jit(3) * 0.6, by + 23);
  ctx.restore();
}

const easeOut = (t) => 1 - (1 - t) * (1 - t);
