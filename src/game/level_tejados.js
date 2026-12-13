// Función 3: «Los Tejados de Villa Farolillo» — nivel de correr y disparar.
// Chispa cruza los tejados de noche hasta la azotea del Cine Gran Farolillo.
// Se integra en la escena de combate como un «jefe» especial (isLevel): la barra de vida
// del jefe es el camino que falta y los enemigos son proyectiles con vida.
import { mulberry32, cardText, INK } from '../engine/ink.js';
import { makeCanvas, wash, paperTexture, brushLine, paintedPoly } from './paint.js';
import { W, H, clamp, rand } from './consts.js';
import { shaded } from './chispa_art.js';
import { drawHollin, drawVeleta, drawArrow, drawMoth, drawTicket, drawFarol, TPAL } from './tejados_art.js';

export const TEJADOS = {
  id: 'tejados',
  name: 'Los Tejados',
  subtitle: 'Carrera de medianoche hasta el cine',
  quoteWin: '¡Que alguien barra esas chimeneas!',
  quoteLose: '¡Los tejados de noche no son para luciérnagas!',
  headline: '¡CHISPA LLEGA A TIEMPO!',
  progressLabel: 'Camino recorrido',
  winCard: '¡A TIEMPO!',
  song: 'run',
  photo(ctx, x, y, s, t) {
    drawHollin(ctx, x - 40 * s, y + 40 * s, s * 1.4, { t, hurt: true, id: 7400 });
    drawMoth(ctx, x + 50 * s, y - 20 * s, s * 1.4, { t, id: 7450 });
  },
};

// ---------------------------------------------------------------------------
// Geometría del nivel
// ---------------------------------------------------------------------------
const WORLD_W = 6900;
const GOAL_X = 6640;
const PIT_Y = H + 60;

// edificios: [x, ancho, altura del tejado, estilo]
const BUILDINGS = [
  [-40, 940, 420, 0],
  [1020, 520, 380, 1],
  [1780, 580, 440, 2],
  [2360, 250, 340, 3],
  [2770, 700, 410, 0],
  [3560, 470, 450, 1],
  [4110, 200, 400, 2],
  [4420, 190, 360, 3],
  [4710, 230, 320, 0],
  [5030, 690, 420, 1],
  [5960, 940, 400, 4], // azotea del cine
];
// chimeneas sólidas: [x, ancho, alto] (se apoyan en el tejado de debajo)
const CHIMNEYS = [
  [620, 46, 70],
  [1250, 50, 80],
  [2440, 48, 90],
  [2980, 50, 74],
  [3260, 50, 84],
  [3780, 46, 60],
  [5200, 50, 76],
  [5450, 50, 70],
];
// tendederos (plataformas de un solo sentido): [x1, x2, y]
const LINES = [
  [1540, 1780, 372],
  [3470, 3560, 380],
  [5720, 5960, 384],
];
// chimeneas de las que salen hollines (índice de CHIMNEYS)
const SPAWNERS = [1, 3, 4, 6, 7];
// gallos veleta: [x]
const VANES = [2140, 3920, 5600];
// oleadas de polillas: [x de activación, número]
const MOTH_WAVES = [
  [2900, 3],
  [4300, 4],
  [5400, 4],
  [6100, 3],
];
// entradas doradas
const TICKETS = [
  [968, 300],
  [2466, 210],
  [3515, 330],
  [4368, 270],
  [5840, 320],
];
// faroles de control
const CHECKPOINTS = [2830, 5090];

function roofAt(x) {
  for (const b of BUILDINGS) if (x >= b[0] && x <= b[0] + b[1]) return b[2];
  return null;
}

// sólidos: edificios + chimeneas como rectángulos {x, y (techo), w}
const SOLIDS = [
  ...BUILDINGS.map(([x, w, top]) => ({ x, w, y: top })),
  ...CHIMNEYS.map(([x, w, h]) => ({ x, w, y: roofAt(x + w / 2) - h })),
];

// ---------------------------------------------------------------------------
// Escenario: cielo nocturno con luna y siluetas en paralaje
// ---------------------------------------------------------------------------
export class TejadosStage {
  constructor() {
    const rnd = mulberry32(1933);
    // cielo fijo
    const [c, g] = makeCanvas(W, H);
    const grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#1d2140');
    grad.addColorStop(0.6, '#3a3a66');
    grad.addColorStop(1, '#6b5a78');
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 18; i++) wash(g, rnd, rnd() * W, rnd() * 300, 120, 30, '#5a5a8a', 0.12, 3);
    // luna dormilona
    wash(g, rnd, 760, 110, 120, 120, '#f6e7b0', 0.12, 3);
    shaded(g, (cc, inf) => {
      cc.beginPath();
      cc.arc(760, 110, 52 + inf, 0, Math.PI * 2);
    }, '#fbf0c4', '#e3cf8c', 3, { k: 1.2 });
    g.strokeStyle = INK;
    g.lineWidth = 2.5;
    g.lineCap = 'round';
    g.beginPath();
    g.arc(742, 104, 8, 0.2, Math.PI - 0.2);
    g.moveTo(786, 104);
    g.arc(778, 104, 8, 0.2, Math.PI - 0.2);
    g.moveTo(752, 132);
    g.quadraticCurveTo(762, 138, 772, 132);
    g.stroke();
    g.fillStyle = 'rgba(230,140,120,0.35)';
    g.beginPath();
    g.arc(732, 122, 7, 0, Math.PI * 2);
    g.arc(792, 122, 7, 0, Math.PI * 2);
    g.fill();
    paperTexture(g, W, H, 41, 14);
    this.sky = c;
    this.stars = Array.from({ length: 50 }, () => [rnd() * W, rnd() * 260, rnd() * 6]);
    // siluetas en dos planos (lienzos que se repiten)
    this.far = skyline(rnd, 1400, 330, '#2c2c50', 0.15, 22);
    this.mid = skyline(rnd, 1600, 390, '#3b3354', 0.3, 40);
    this.camX = 0;
    this.t = 0;
  }

  update(dt) {
    this.t += dt;
  }

  drawBack(ctx, t, dark) {
    ctx.drawImage(this.sky, 0, 0);
    for (const [x, y, p] of this.stars) {
      const tw = 0.5 + 0.5 * Math.sin(this.t * 3 + p);
      ctx.fillStyle = `rgba(255,248,210,${0.35 + 0.6 * tw})`;
      ctx.fillRect(x, y, 2, 2);
    }
    for (const [layer, k] of [[this.far, 0.12], [this.mid, 0.32]]) {
      const w = layer.width;
      let ox = -((this.camX * k) % w);
      for (; ox < W; ox += w) ctx.drawImage(layer, Math.round(ox), 0);
    }
    if (dark > 0) {
      ctx.fillStyle = `rgba(10,5,25,${dark})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
}

function skyline(rnd, w, base, col, winA, minH) {
  const [c, g] = makeCanvas(w, H);
  let x = 0;
  while (x < w) {
    const bw = 50 + rnd() * 90;
    const bh = minH + rnd() * 140;
    const top = base - bh;
    g.fillStyle = col;
    g.fillRect(x, top, bw - 4, H - top);
    if (rnd() < 0.4) g.fillRect(x + bw * 0.3, top - 20, 10, 20);
    if (rnd() < 0.3) {
      g.beginPath();
      g.moveTo(x - 4, top);
      g.lineTo(x + bw / 2, top - 30);
      g.lineTo(x + bw, top);
      g.fill();
    }
    for (let wy = top + 14; wy < H - 20; wy += 22)
      for (let wx = x + 8; wx < x + bw - 14; wx += 16)
        if (rnd() < 0.18) {
          g.fillStyle = `rgba(255,215,120,${winA + rnd() * 0.3})`;
          g.fillRect(wx, wy, 7, 10);
          g.fillStyle = col;
        }
    x += bw;
  }
  return c;
}

// ---------------------------------------------------------------------------
// Pintura de los edificios cercanos (se hace una vez y se reutiliza)
// ---------------------------------------------------------------------------
let ART = null;
function paintBuildings() {
  const rnd = mulberry32(77);
  const facades = ['#b98b6a', '#8e6f8f', '#7b8fae', '#c2a15e', '#8a3a46'];
  const out = BUILDINGS.map(([x, w, top, style]) => {
    const h = H - top + 40;
    const [c, g] = makeCanvas(Math.ceil(w), Math.ceil(h + 20));
    const base = facades[style];
    paintedPoly(g, rnd, [[0, 14], [w, 14], [w, h + 20], [0, h + 20]], base, 3, 1);
    // ladrillos o franjas
    for (let y = 34; y < h; y += 18)
      for (let bx = (y / 18) % 2 ? 0 : 20; bx < w; bx += 40) if (rnd() < 0.25) brushLine(g, rnd, [[bx, y], [bx + 22, y]], 1.2, 'rgba(27,19,12,0.25)');
    // ventanas
    for (let y = 50; y < h - 20; y += 70)
      for (let wx = 30; wx < w - 50; wx += 80) {
        const lit = rnd() < 0.45;
        paintedPoly(g, rnd, [[wx, y], [wx + 30, y], [wx + 30, y + 40], [wx, y + 40]], lit ? '#ffd77a' : '#2c2a44', 2.2, 1);
        brushLine(g, rnd, [[wx + 15, y], [wx + 15, y + 40]], 1.6);
        brushLine(g, rnd, [[wx, y + 20], [wx + 30, y + 20]], 1.6);
        if (lit && rnd() < 0.3) wash(g, rnd, wx + 15, y + 26, 9, 9, '#3a2418', 0.7, 2); // alguien se asoma
      }
    // cornisa
    paintedPoly(g, rnd, [[-4, 0], [w + 4, 0], [w + 4, 16], [-4, 16]], style === 4 ? '#c8442e' : '#5b4a3a', 2.6, 1);
    brushLine(g, rnd, [[0, 16], [w, 16]], 2.5);
    // tubo de desagüe
    if (style !== 4) {
      const px = w - 18;
      brushLine(g, rnd, [[px, 16], [px, h]], 4, '#4a4a55');
    }
    paperTexture(g, c.width, c.height, 51 + style, 14);
    return { c, x, top };
  });
  const chim = CHIMNEYS.map(([x, w, hh]) => {
    const [c, g] = makeCanvas(w + 10, hh + 10);
    paintedPoly(g, rnd, [[5, 10], [w + 5, 10], [w + 5, hh + 10], [5, hh + 10]], TPAL.brick, 2.4, 1);
    for (let y = 20; y < hh; y += 10) brushLine(g, rnd, [[6, y], [w + 4, y]], 1, 'rgba(27,19,12,0.35)');
    paintedPoly(g, rnd, [[0, 0], [w + 10, 0], [w + 10, 12], [0, 12]], TPAL.brickSh, 2.4, 1);
    return { c, x: x - 5, y: roofAt(x + w / 2) - hh - 10 };
  });
  return { out, chim };
}

// ---------------------------------------------------------------------------
// El nivel
// ---------------------------------------------------------------------------
export class TejadosLevel {
  constructor(game) {
    this.game = game;
    this.isLevel = true;
    this.worldW = WORLD_W;
    this.maxHp = GOAL_X - 250;
    this.hp = this.maxHp;
    this.phase = 1;
    this.hazards = [];
    this.ko = false;
    this.done = false;
    this.t = 0;
    this.best = 250;
    this.check = 250;
    this.checkOn = CHECKPOINTS.map(() => false);
    this.tickets = TICKETS.map(([x, y]) => ({ x, y, got: false }));
    this.kills = 0;
    this.vanes = VANES.map((x) => ({ x, live: false, done: false }));
    this.spawners = SPAWNERS.map((i) => ({ i, cd: 1 + Math.random(), alive: 0 }));
    this.waves = MOTH_WAVES.map(([x, n]) => ({ x, n, fired: false }));
    ART = ART || paintBuildings();
    this.signT = 0;
  }

  start() {
    for (const p of this.game.players) {
      p.x = 250 - p.slot * 70;
      p.y = 420;
    }
  }

  get progress() {
    return 1 - this.hp / this.maxHp;
  }

  stats() {
    return { tickets: this.tickets.filter((t) => t.got).length, ticketsMax: TICKETS.length, kills: this.kills };
  }

  // ---- colisiones ----
  floor(x, prevY, y) {
    let best = null;
    for (const s of SOLIDS) {
      if (x < s.x - 6 || x > s.x + s.w + 6) continue;
      if (prevY <= s.y + 1 && y >= s.y && (best == null || s.y < best)) best = s.y;
    }
    for (const [x1, x2, ly] of LINES) {
      if (x < x1 || x > x2) continue;
      const sag = lineSag(x, x1, x2);
      if (prevY <= ly + sag + 1 && y >= ly + sag && (best == null || ly + sag < best)) best = ly + sag;
    }
    return best;
  }

  pushX(x, y, dx) {
    for (const s of SOLIDS) {
      if (y <= s.y + 2) continue; // por encima: se camina sobre él
      const l = s.x - 13;
      const r = s.x + s.w + 13;
      if (x > l && x < r) {
        if (dx > 0 && x - dx <= l + 1) x = l;
        else if (dx < 0 && x - dx >= r - 1) x = r;
        else x = x - (s.x + s.w / 2) < 0 ? l : r;
      }
    }
    return x;
  }

  solidAt(x, y) {
    for (const s of SOLIDS) if (x > s.x && x < s.x + s.w && y > s.y + 4) return true;
    return false;
  }

  shadowY(x, y) {
    let best = null;
    for (const s of SOLIDS) if (x >= s.x && x <= s.x + s.w && s.y >= y - 2 && (best == null || s.y < best)) best = s.y;
    return best;
  }

  // ---- interfaz de «jefe» ----
  targets() {
    const g = this.game;
    return g.bullets.filter((b) => b.hp > 0 && onScreen(g, b.x)).map((b) => [b.x, b.y, b.r]);
  }

  aimPoint(fx, fy) {
    let best = null;
    let bd = 520;
    for (const b of this.game.bullets) {
      if (!(b.hp > 0) || !onScreen(this.game, b.x)) continue;
      const d = Math.hypot(b.x - fx, b.y - fy);
      if (d < bd) {
        bd = d;
        best = [b.x, b.y];
      }
    }
    return best;
  }

  hit() {
    return false;
  }

  damage() {}

  superDamage(n) {
    const g = this.game;
    for (const b of g.bullets) {
      if (!onScreen(g, b.x)) continue;
      if (b.hp > 0) {
        b.hp -= n;
        if (b.hp <= 0) {
          b.dead = true;
          b.onDeath?.(g, b);
        }
      } else b.dead = true;
    }
  }

  // ---- lógica ----
  update(dt) {
    const g = this.game;
    const p = g.player;
    this.t += dt;
    if (this.ko) {
      this.koT = (this.koT || 0) + dt;
      if (this.koT > 1.5) this.done = true;
      return;
    }
    if (!g.started) return;

    // progreso
    for (const q of g.players) if (!q.dead) this.best = Math.max(this.best, q.x);
    this.hp = Math.max(0, GOAL_X - this.best);
    const k = this.progress;
    const phase = k < 0.36 ? 1 : k < 0.72 ? 2 : 3;
    if (phase !== this.phase) {
      this.phase = phase;
      g.audio.setIntensity(phase - 1);
    }
    for (const p of g.players) {

    // caída a la calle
    if (p.y > PIT_Y && !p.dead) {
      g.audio.sfx('lose');
      p.hurt();
      if (!p.dead) {
        const mate = g.players.find((q) => q !== p && !q.dead && q.onGround);
        p.vx = 0;
        p.vy = 0;
        p.onGround = true;
        if (mate) {
          p.x = mate.x;
          p.y = mate.y;
        } else {
          p.x = this.check;
          p.y = roofAt(this.check) - 2;
          g.camX = clamp(this.check - 360, 0, WORLD_W - W);
        }
        g.fx.word(p.x, p.y - 90, '¡UPS!', '#fff6c8', 30);
      }
    }
    if (p.dead && p.y > PIT_Y + 400) p.vy = 0;

    // faroles
    CHECKPOINTS.forEach((cx, i) => {
      if (!this.checkOn[i] && p.x > cx && !p.dead) {
        this.checkOn[i] = true;
        this.check = cx + 10;
        g.audio.sfx('select');
        g.fx.word(cx, roofAt(cx) - 150, '¡FAROL ENCENDIDO!', '#fff0a8', 24);
      }
    });

    // entradas
    for (const tk of this.tickets) {
      if (tk.got || p.dead) continue;
      const [cx, cy] = p.center();
      if (Math.hypot(cx - tk.x, cy - tk.y) < 34) {
        tk.got = true;
        g.audio.sfx('fanfare');
        g.fx.word(tk.x, tk.y - 30, `¡ENTRADA ${this.tickets.filter((t) => t.got).length}/${TICKETS.length}!`, TPAL.gold, 24);
        g.fx.ring(tk.x, tk.y, TPAL.gold);
      }
    }

    }

    const view0 = g.camX;
    const view1 = g.camX + W;

    // chimeneas que escupen hollines
    for (const sp of this.spawners) {
      const [cxx, cw, ch] = CHIMNEYS[sp.i];
      const top = roofAt(cxx + cw / 2) - ch;
      if (cxx < view0 - 40 || cxx > view1 + 60) continue;
      sp.cd -= dt;
      if (sp.cd <= 0 && sp.alive < 2) {
        sp.cd = 2.4 + Math.random() * 1.2;
        sp.alive++;
        g.bullets.push(hollin(cxx + cw / 2, top, sp));
        g.fx.puff(cxx + cw / 2, top - 6, 14, 'rgba(40,36,48,0.9)');
        g.audio.sfx('drop');
      }
    }
    // gallos veleta
    for (const v of this.vanes) {
      if (!v.live && !v.done && v.x < view1 + 20) {
        v.live = true;
        g.bullets.push(vane(v));
      }
    }
    // polillas
    for (const wv of this.waves) {
      if (!wv.fired && p.x > wv.x - 420) {
        wv.fired = true;
        for (let i = 0; i < wv.n; i++) g.bullets.push(moth(view1 + 40 + i * 70, 120 + (i % 2) * 70, i * 0.4));
        g.audio.sfx('warn');
      }
    }

    // ¡llegada al cine!
    if (g.players.some((q) => !q.dead && q.x >= GOAL_X && q.onGround)) {
      this.ko = true;
      this.hp = 0;
      g.clearBullets();
      g.film.flash = 0.6;
      g.fx.word(GOAL_X, 220, '¡LLEGÓ A LA FUNCIÓN!', '#fff6c8', 34);
      g.onBossKO();
    }
  }

  // ---- dibujo (en coordenadas del mundo) ----
  drawHazards(ctx) {
    const g = this.game;
    const x0 = g.camX - 20;
    const x1 = g.camX + W + 20;
    // tendederos con ropa
    for (const [a, b, ly] of LINES) {
      if (b < x0 || a > x1) continue;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let x = a; x <= b; x += 10) ctx.lineTo(x, ly + lineSag(x, a, b));
      ctx.stroke();
      const cols = ['#e9e2d0', '#c8442e', '#7b8fae', '#f2c46d'];
      for (let i = 0; i < 3; i++) {
        const cx = a + ((b - a) * (i + 1)) / 4;
        const cy = ly + lineSag(cx, a, b);
        const sw = Math.sin(this.t * 2 + i) * 3;
        paintedPolyLive(ctx, [[cx - 14, cy], [cx + 14, cy], [cx + 12 + sw, cy + 30], [cx - 12 + sw, cy + 28]], cols[(i + a) % 4]);
      }
    }
    // edificios y chimeneas
    for (const b of ART.out) if (b.x + b.c.width > x0 && b.x < x1) ctx.drawImage(b.c, Math.round(b.x), b.top - 14);
    for (const c of ART.chim) if (c.x + c.c.width > x0 && c.x < x1) ctx.drawImage(c.c, Math.round(c.x), c.y);
    // humo de chimeneas
    for (const [cx, cw, ch] of CHIMNEYS) {
      if (cx < x0 - 40 || cx > x1) continue;
      const top = roofAt(cx + cw / 2) - ch;
      for (let i = 0; i < 3; i++) {
        const k = (this.t * 0.4 + i / 3) % 1;
        ctx.fillStyle = `rgba(70,66,80,${0.4 * (1 - k)})`;
        ctx.beginPath();
        ctx.arc(cx + cw / 2 + k * 30, top - 10 - k * 80, 8 + k * 14, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // faroles de control
    CHECKPOINTS.forEach((cx, i) => {
      if (cx > x0 - 50 && cx < x1 + 50) drawFarol(ctx, cx, roofAt(cx), this.checkOn[i], this.t, 9300 + i);
    });
    // cartel de bienvenida
    if (x0 < 600) {
      ctx.save();
      ctx.translate(460, 420);
      ctx.rotate(-0.04);
      shaded(ctx, (c, inf) => {
        c.beginPath();
        c.rect(-4 - inf, -70, 8 + inf * 2, 70);
      }, '#7a5a3a', null, 2);
      shaded(ctx, (c, inf) => {
        c.beginPath();
        c.rect(-80 - inf, -118 - inf, 160 + inf * 2, 52 + inf * 2);
      }, '#d9b98a', '#a8865a', 2.6, { k: 0.3 });
      ctx.fillStyle = INK;
      ctx.font = 'bold 15px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('AL CINE  ➜', 0, -96);
      ctx.font = 'italic 12px Georgia, serif';
      ctx.fillText('¡no mires abajo!', 0, -78);
      ctx.restore();
    }
    // marquesina del cine en la azotea final
    if (x1 > 6000) this.drawCinemaSign(ctx);
  }

  drawCinemaSign(ctx) {
    const x = 6470;
    const y = 400;
    ctx.save();
    ctx.translate(x, y);
    for (const lx of [-150, 150]) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(lx, 0);
      ctx.lineTo(lx, -120);
      ctx.stroke();
    }
    shaded(ctx, (c, inf) => {
      c.beginPath();
      c.rect(-190 - inf, -230 - inf, 380 + inf * 2, 110 + inf * 2);
    }, '#2c1f3a', '#1c1428', 4, { k: 0.4 });
    for (let i = 0; i < 18; i++) {
      const bx = -176 + (i % 9) * 44;
      const by = i < 9 ? -220 : -130;
      const on = (Math.floor(this.t * 6) + i) % 3 !== 0;
      ctx.fillStyle = on ? '#fff0a8' : '#6a5a40';
      ctx.beginPath();
      ctx.arc(bx, by, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    cardText(ctx, 'CINE GRAN FAROLILLO', 0, -186, 30, '#f2c46d', INK, 'center', 9400);
    cardText(ctx, 'hoy: ¡CHISPA!', 0, -152, 18, '#fff6c8', INK, 'center', 9410);
    ctx.restore();
    // banderín de meta
    ctx.save();
    ctx.translate(GOAL_X, 400);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -90);
    ctx.stroke();
    const w = Math.sin(this.t * 6) * 5;
    ctx.fillStyle = '#c8442e';
    ctx.beginPath();
    ctx.moveTo(0, -90);
    ctx.lineTo(46, -78 + w);
    ctx.lineTo(0, -64);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  draw(ctx) {
    for (const tk of this.tickets) if (!tk.got && onScreen(this.game, tk.x)) drawTicket(ctx, tk.x, tk.y, this.t, 9500 + tk.x);
  }

  drawFront(ctx) {}
}

function lineSag(x, a, b) {
  const u = (x - a) / (b - a);
  return Math.sin(u * Math.PI) * 18;
}

function onScreen(g, x) {
  return x > g.camX - 40 && x < g.camX + W + 40;
}

function paintedPolyLive(ctx, pts, fill) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

// ---------------------------------------------------------------------------
// Enemigos (proyectiles con vida, a los que se dispara)
// ---------------------------------------------------------------------------
function hollin(x, y, spawner) {
  // b.fy = pies; b.y = centro del cuerpo (para las colisiones)
  return {
    kind: 'hollin', x, y: y - 30, fy: y, vx: 0, vy: -520, r: 20, hp: 3, persist: true, t: 0, id: (Math.random() * 1e4) | 0, air: true, hopCd: 0.5,
    update(b, dt, g) {
      b.t += dt;
      const p = g.player;
      b.vy += 1500 * dt;
      const prevY = b.fy;
      b.fy += b.vy * dt;
      b.x += b.vx * dt;
      const fl = b.vy >= 0 ? g.level.floor(b.x, prevY, b.fy) : null;
      if (fl != null) {
        b.fy = fl;
        b.vy = 0;
        b.vx = 0;
        b.air = false;
        b.hopCd -= dt;
        if (b.hopCd <= 0) {
          b.hopCd = 0.55 + Math.random() * 0.4;
          b.vx = Math.sign(p.x - b.x || -1) * rand(130, 190);
          b.vy = -rand(420, 560);
          b.air = true;
        }
      }
      b.y = b.fy - 30;
      if (b.fy > PIT_Y || b.x < g.camX - 120) {
        spawner.alive--;
        return true;
      }
      return false;
    },
    draw(ctx, b) {
      drawHollin(ctx, b.x, b.fy, 1, { t: b.t + b.id, hop: b.air ? 1 : 0, look: [b.vx > 0 ? 1 : -1, 0.2], flip: 1, mood: 'mad', id: 9600 + (b.id % 40) * 10 });
    },
    onDeath(g, b) {
      spawner.alive--;
      g.level.kills++;
      g.fx.word(b.x, b.y - 60, '¡PUF!', '#fff6c8', 24);
      for (let i = 0; i < 8; i++) g.fx.puff(b.x + rand(-18, 18), b.y - 30 + rand(-18, 18), rand(8, 14), 'rgba(40,36,48,0.9)');
    },
    onAbsorb(g, b) {
      b.hp = 0;
      b.dead = true;
      b.onDeath(g, b);
    },
  };
}

function vane(v) {
  const top = roofAt(v.x);
  return {
    kind: 'vane', x: v.x, y: top - 110, baseY: top, vx: 0, vy: 0, r: 30, hp: 14, persist: true, t: 0, cd: 1.6, charge: 0, ang: 1, id: v.x,
    update(b, dt, g) {
      b.t += dt;
      const p = g.player;
      const want = p.x < b.x ? -1 : 1;
      b.ang += (want - b.ang) * Math.min(1, dt * 3);
      if (b.x < g.camX - 80) {
        v.done = true;
        return true;
      }
      if (b.x > g.camX + W + 10) return false;
      b.cd -= dt;
      if (b.charge > 0) {
        b.charge -= dt;
        if (b.charge <= 0) {
          const [px, py] = p.center();
          const sx = b.x + 36 * Math.sign(b.ang);
          const sy = b.y - 16;
          const a0 = Math.atan2(py - sy, px - sx);
          for (const da of [-0.16, 0, 0.16]) g.bullets.push(arrow(sx, sy, a0 + da));
          g.audio.sfx('spread');
          b.cd = 2.2;
        }
      } else if (b.cd <= 0) {
        b.charge = 0.55;
        g.audio.sfx('warn');
      }
      return false;
    },
    draw(ctx, b) {
      drawVeleta(ctx, b.x, b.baseY, 1, { t: b.t, ang: b.ang, charge: b.charge, id: 9800 });
    },
    onDeath(g, b) {
      v.done = true;
      g.level.kills++;
      g.audio.sfx('boom');
      g.film.shake = 6;
      g.fx.word(b.x, b.y - 50, '¡CLONC!', '#b6e0cf', 30);
      for (let i = 0; i < 6; i++) g.fx.burst(b.x + rand(-30, 30), b.y + rand(-30, 30), '#b6e0cf');
    },
    onAbsorb() {},
  };
}

function arrow(x, y, a) {
  return {
    kind: 'arrow', x, y, vx: Math.cos(a) * 430, vy: Math.sin(a) * 430, r: 9, t: 0,
    update(b, dt, g) {
      b.t += dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (g.level.solidAt(b.x, b.y)) {
        g.fx.puff(b.x, b.y, 6, 'rgba(180,200,190,0.8)');
        return true;
      }
      return b.t > 3 || b.y > H + 40;
    },
    draw(ctx, b) {
      drawArrow(ctx, b.x, b.y, Math.atan2(b.vy, b.vx));
    },
  };
}

export function moth(x, y, delay) {
  return {
    kind: 'moth', x, y, vx: -150, vy: 0, r: 16, hp: 2, persist: true, t: -delay, y0: y, state: 'fly', id: (Math.random() * 1e4) | 0,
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
      g.level.kills++;
      g.fx.word(b.x, b.y - 30, '¡PFF!', '#d9cbe4', 22);
      for (let i = 0; i < 5; i++) g.fx.puff(b.x + rand(-10, 10), b.y + rand(-10, 10), 6, 'rgba(217,203,228,0.9)');
    },
    onAbsorb(g, b) {
      b.hp = 0;
      b.dead = true;
      b.onDeath(g, b);
    },
  };
}
