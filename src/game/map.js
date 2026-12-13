// Mapa de Villa Farolillo: plano ilustrado a la acuarela por el que Chispa camina entre funciones.
import { mulberry32, cardText, inkBlob, inkPoly, starburst, jit, INK } from '../engine/ink.js';
import { makeCanvas, wash, paperTexture, brushLine, paintedPoly } from './paint.js';
import { W, H, clamp, lerp } from './consts.js';
import { drawPanel } from './ui.js';
import { Player } from './player.js';
import { SHOWS } from './shows.js';
import { save } from './save.js';
import { tr } from '../i18n/index.js';

// paradas del camino (pie de Chispa) y puntos de control de cada tramo
const STOPS = [
  [196, 368],
  [432, 446],
  [628, 300],
  [826, 206],
];
const CTRL = [
  [300, 470],
  [560, 420],
  [700, 300],
];

function buildPath() {
  const pts = [];
  const stopIdx = [0];
  pts.push(STOPS[0]);
  for (let i = 0; i < STOPS.length - 1; i++) {
    const [ax, ay] = STOPS[i];
    const [bx, by] = STOPS[i + 1];
    const [cx, cy] = CTRL[i];
    for (let k = 1; k <= 40; k++) {
      const u = k / 40;
      const x = (1 - u) * (1 - u) * ax + 2 * (1 - u) * u * cx + u * u * bx;
      const y = (1 - u) * (1 - u) * ay + 2 * (1 - u) * u * cy + u * u * by;
      pts.push([x, y]);
    }
    stopIdx.push(pts.length - 1);
  }
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, len, stopLen: stopIdx.map((i) => len[i]) };
}

const PATH = buildPath();

function pointAt(d) {
  const { pts, len } = PATH;
  d = clamp(d, 0, len[len.length - 1]);
  let i = 1;
  while (i < len.length - 1 && len[i] < d) i++;
  const k = (d - len[i - 1]) / (len[i] - len[i - 1] || 1);
  return [lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k)];
}

export class TownMap {
  constructor(app) {
    this.app = app;
    this.t = 0;
    this.bg = app.cache.mapBg || (app.cache.mapBg = paintMap());
    let i = SHOWS.findIndex((s) => s.id === save.at);
    if (i < 0) i = 0;
    this.sel = i;
    this.d = PATH.stopLen[i];
    this.msg = '';
    this.msgT = 0;
    this.chispa = new Player({ audio: { sfx() {} }, fx: { puff() {} }, film: {}, shots: [] });
    this.chispa.drawScale = 0.62;
    this.chispa.animOnly(0.01);
    this.smoke = [];
    app.audio.play('menu');
    document.body.classList.remove('playing');
  }

  go(i) {
    i = clamp(i, 0, SHOWS.length - 1);
    if (i === this.sel) return;
    this.sel = i;
    this.app.audio.sfx('tick');
  }

  enter() {
    const s = SHOWS[this.sel];
    const audio = this.app.audio;
    if (!s.ready) {
      this.msg = tr('¡Esta función aún está en el taller de dibujo!');
      this.msgT = 2;
      audio.sfx('warn');
      return;
    }
    if (locked(s)) {
      this.msg = tr('Supera las tres funciones para el gran estreno');
      this.msgT = 2.2;
      audio.sfx('warn');
      return;
    }
    audio.sfx('select');
    save.at = s.id;
    this.app.showTitleCard(s.id);
  }

  update(dt) {
    const inp = this.app.input;
    this.t += dt;
    this.msgT -= dt;
    this.app.audio.play('menu');
    if (inp.pressed('back') || inp.pressed('pause')) {
      this.app.audio.sfx('tick');
      this.app.goMenu();
      return;
    }
    if (inp.pressed('right') || inp.pressed('up')) this.go(this.sel + 1);
    if (inp.pressed('left') || inp.pressed('down')) this.go(this.sel - 1);
    const target = PATH.stopLen[this.sel];
    const arrived = Math.abs(target - this.d) < 2;
    if (inp.tap) {
      const [tx, ty] = inp.tap;
      if (tx < 150 && ty < 70) {
        this.app.goMenu();
        return;
      }
      const hit = STOPS.findIndex(([x, y]) => Math.hypot(tx - x, ty - (y - 40)) < 70);
      if (hit >= 0) {
        if (hit === this.sel && arrived) this.enter();
        else this.go(hit);
      } else if (ty > H - 110 && arrived) this.enter();
    }
    if (inp.ok() && arrived) this.enter();

    // Chispa camina por el sendero
    const c = this.chispa;
    const dir = Math.sign(target - this.d);
    const step = 300 * dt;
    let vx = 0;
    if (!arrived) {
      const before = pointAt(this.d);
      this.d += dir * Math.min(step, Math.abs(target - this.d));
      const after = pointAt(this.d);
      vx = (after[0] - before[0]) / dt;
      if (Math.abs(vx) > 5) c.face = Math.sign(vx);
      if ((this.t * 6) % 1 < 0.1) this.app.audio.sfx('land');
    }
    const [px, py] = pointAt(this.d);
    c.x = px;
    c.y = py;
    c.vx = arrived ? 0 : Math.sign(vx || dir) * 260;
    c.onGround = true;
    c.wave = arrived && SHOWS[this.sel].ready && this.t % 6 < 1.4;
    c.animOnly(dt);

    // humo de chimeneas
    if (Math.random() < dt * 3) this.smoke.push({ x: 600 + Math.random() * 60, y: 236, t: 0, r: 6 });
    for (const s of this.smoke) {
      s.t += dt;
      s.y -= 18 * dt;
      s.x += 8 * dt;
      s.r += 5 * dt;
    }
    this.smoke = this.smoke.filter((s) => s.t < 3);
  }

  draw(ctx) {
    const t = this.t;
    ctx.drawImage(this.bg, 0, 0);
    // detalles animados
    drawWindmill(ctx, 486, 392, t);
    drawClock(ctx, 190, 248, t);
    for (const s of this.smoke) {
      ctx.fillStyle = `rgba(120,110,100,${0.35 * (1 - s.t / 3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    drawMarquee(ctx, 826, 126, t);
    // brillos del río
    ctx.strokeStyle = 'rgba(255,255,240,0.6)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const u = (i / 6 + t * 0.05) % 1;
      const x = 40 + u * 880;
      const y = 520 - u * 380 + Math.sin(u * 9) * 30;
      ctx.beginPath();
      ctx.moveTo(x - 6, y);
      ctx.lineTo(x + 6, y);
      ctx.stroke();
    }

    // sendero punteado
    ctx.fillStyle = '#7a4b2a';
    const total = PATH.len[PATH.len.length - 1];
    for (let d = 0; d < total; d += 15) {
      const [x, y] = pointAt(d);
      ctx.beginPath();
      ctx.ellipse(x, y, 3.4, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // marcas de cada función
    SHOWS.forEach((s, i) => this.drawStop(ctx, s, i));

    // Chispa
    this.chispa.draw(ctx);

    // título y contadores
    drawBanner(ctx, 'VILLA FAROLILLO', 340, 46);
    cardText(ctx, tr('plano para el espectador'), 340, 86, 15, '#f3e6c4', INK, 'center', 7720);
    cardText(ctx, tr('◂ Menú'), 66, 34, 20, '#f3e6c4', INK, 'center', 7730);
    drawPanel(ctx, 838, 46, 200, 66, 7740);
    cardText(ctx, `★ ${save.totalStars()} / ${SHOWS.length * 3}`, 838, 38, 24, '#e3b23c', INK, 'center', 7750);
    ctx.font = 'italic 13px Georgia, serif';
    ctx.fillStyle = '#2a1d12';
    ctx.textAlign = 'center';
    ctx.fillText(tr('funciones vistas: {n} de {total}', { n: save.clearedCount(), total: SHOWS.length }), 838, 66);

    this.drawInfo(ctx);
  }

  drawStop(ctx, s, i) {
    const t = this.t;
    const [x, y] = STOPS[i];
    const rec = save.get(s.id);
    const on = i === this.sel;
    const bob = on ? Math.sin(t * 5) * 3 : 0;
    // poste con banderín
    const mx = x + 34;
    const my = y - 6;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(mx, my);
    ctx.lineTo(mx, my - 62);
    ctx.stroke();
    const wave = Math.sin(t * 6 + i) * 4;
    const flagCol = !s.ready || locked(s) ? '#8d8070' : rec?.cleared ? '#e3b23c' : '#c8442e';
    inkPoly(
      ctx,
      [
        [mx, my - 62],
        [mx + 38, my - 54 + wave],
        [mx, my - 42],
      ],
      flagCol,
      2.5,
      7800 + i
    );
    cardText(ctx, String(s.num), mx + 14, my - 52 + wave * 0.5, 14, '#fff6c8', INK, 'center', 7810 + i);
    // medallón con la nota
    if (rec?.cleared) {
      for (let k = 0; k < 3; k++) {
        const sx = x - 26 + k * 26;
        const sy = y + 22 + (k === 1 ? 4 : 0);
        drawStar(ctx, sx, sy, 10, k < rec.stars ? '#f3c443' : '#e9dcc0', 7820 + i * 5 + k);
      }
    }
    if (locked(s)) {
      // candado de estreno
      ctx.save();
      ctx.translate(x, y - 70);
      inkPoly(
        ctx,
        [
          [-60, -14],
          [60, -14],
          [60, 12],
          [-60, 12],
        ],
        '#2c1f3a',
        2.5,
        7860 + i
      );
      ctx.font = 'bold 13px Georgia, serif';
      ctx.fillStyle = '#f2c46d';
      ctx.textAlign = 'center';
      ctx.fillText(`${tr('ESTRENO')}  ${s.needs.filter((n) => save.cleared(n)).length}/${s.needs.length}`, 0, 4);
      ctx.restore();
    }
    if (!s.ready) {
      // tablones de «próximamente»
      ctx.save();
      ctx.translate(x, y - 64);
      ctx.rotate(-0.08);
      inkPoly(
        ctx,
        [
          [-62, -14],
          [62, -16],
          [60, 12],
          [-60, 14],
        ],
        '#b98c5c',
        2.5,
        7850 + i
      );
      ctx.font = 'bold 14px Georgia, serif';
      ctx.fillStyle = INK;
      ctx.textAlign = 'center';
      ctx.fillText(tr('PRÓXIMAMENTE'), 0, 5);
      ctx.restore();
    }
    if (on) {
      // guante que señala
      inkPoly(
        ctx,
        [
          [x - 14, y - 112 + bob],
          [x + 14, y - 112 + bob],
          [x, y - 92 + bob],
        ],
        '#e3b23c',
        3,
        7870
      );
    }
  }

  drawInfo(ctx) {
    const s = SHOWS[this.sel];
    const rec = save.get(s.id);
    const t = this.t;
    drawPanel(ctx, W / 2, H - 52, 640, 86, 7900);
    cardText(ctx, `${s.final ? tr('Gran final') : tr('Función {n}', { n: s.num })} · ${s.place}`, W / 2, H - 76, 22, '#c8442e', INK, 'center', 7910);
    ctx.font = 'italic 16px Georgia, serif';
    ctx.fillStyle = '#2a1d12';
    ctx.textAlign = 'center';
    let line = tr('«{title}» con {star}', { title: s.title, star: s.star });
    if (rec?.cleared && rec.time) line += '   ·   ' + tr('mejor tiempo {time}', { time: fmt(rec.time) });
    ctx.fillText(line, W / 2, H - 50);
    const touch = this.app.input.usingTouch;
    const hint = !s.ready
      ? tr('Próximamente en este cine')
      : locked(s)
        ? tr('Supera las tres funciones para desbloquear el gran final')
        : touch
          ? tr('Toca para entrar')
          : tr('Intro / A para entrar  ·  ◂ ▸ para caminar');
    if (Math.floor(t * 2) % 2 === 0 || !s.ready) cardText(ctx, hint, W / 2, H - 24, 15, '#fff6c8', INK, 'center', 7920);
    if (this.msgT > 0) {
      starburst(ctx, W / 2, H / 2 - 30, 90, 14, '#e3b23c', 7930, t);
      cardText(ctx, this.msg, W / 2, H / 2 - 30, 20, '#fff6c8', INK, 'center', 7940);
    }
  }
}

function locked(s) {
  return !!s.needs && !s.needs.every((n) => save.cleared(n));
}

function fmt(sec) {
  if (sec == null) return '—';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function drawStar(ctx, x, y, r, fill, id) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
  }
  inkPoly(ctx, pts, fill, 2, id);
}

function drawBanner(ctx, text, cx, cy) {
  const w = 380;
  inkPoly(
    ctx,
    [
      [cx - w / 2 - 30, cy - 8],
      [cx - w / 2, cy - 22],
      [cx - w / 2, cy + 26],
      [cx - w / 2 - 30, cy + 34],
      [cx - w / 2 - 14, cy + 12],
    ],
    '#8a2a1c',
    2.5,
    7700
  );
  inkPoly(
    ctx,
    [
      [cx + w / 2 + 30, cy - 8],
      [cx + w / 2, cy - 22],
      [cx + w / 2, cy + 26],
      [cx + w / 2 + 30, cy + 34],
      [cx + w / 2 + 14, cy + 12],
    ],
    '#8a2a1c',
    2.5,
    7701
  );
  inkPoly(
    ctx,
    [
      [cx - w / 2, cy - 26],
      [cx + w / 2, cy - 26],
      [cx + w / 2, cy + 22],
      [cx - w / 2, cy + 22],
    ],
    '#c8442e',
    3,
    7702
  );
  cardText(ctx, text, cx, cy, 34, '#f3e6c4', INK, 'center', 7710);
}

function drawWindmill(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * 1.1);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#efe2c4';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(2, -3);
    ctx.lineTo(30, -6);
    ctx.lineTo(31, 3);
    ctx.lineTo(2, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawClock(ctx, x, y, t) {
  inkBlob(ctx, x, y, 15, 15, '#fbf1d6', 2.5, 7600);
  ctx.strokeStyle = INK;
  ctx.lineCap = 'round';
  const a1 = t * 0.4;
  const a2 = t * 3;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.sin(a1) * 7, y - Math.cos(a1) * 7);
  ctx.moveTo(x, y);
  ctx.lineWidth = 1.8;
  ctx.lineTo(x + Math.sin(a2) * 11, y - Math.cos(a2) * 11);
  ctx.stroke();
}

function drawMarquee(ctx, x, y, t) {
  for (let i = 0; i < 12; i++) {
    const bx = x - 50 + (i % 6) * 20;
    const by = y + (i < 6 ? -14 : 14);
    const on = (Math.floor(t * 6) + i) % 3 !== 0;
    if (on) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,210,110,0.35)';
      ctx.beginPath();
      ctx.arc(bx, by, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = on ? '#fff0a8' : '#7a6a50';
    ctx.beginPath();
    ctx.arc(bx, by, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.textAlign = 'center';
  ctx.fillText('CINE', x, y + 4 + jit(7650) * 0.3);
}

// ---------------------------------------------------------------------------
// Pintura fija del plano
// ---------------------------------------------------------------------------
function paintMap() {
  const rnd = mulberry32(1931);
  const [c, g] = makeCanvas(W, H);
  // pergamino
  g.fillStyle = '#ead7ad';
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++) wash(g, rnd, rnd() * W, rnd() * H, 80 + rnd() * 120, 60 + rnd() * 90, i % 2 ? '#d9bf8a' : '#f2e4c0', 0.18, 3);
  // praderas y colinas
  for (let i = 0; i < 26; i++) wash(g, rnd, rnd() * W, 120 + rnd() * 380, 70 + rnd() * 80, 40 + rnd() * 40, i % 3 ? '#a9b77a' : '#93a865', 0.22, 3);
  // colina del cine
  paintedPoly(
    g,
    rnd,
    [
      [650, 260],
      [720, 190],
      [800, 160],
      [900, 170],
      [960, 210],
      [960, 290],
      [650, 290],
    ],
    '#8fa06a',
    2,
    0.85
  );
  // río
  g.save();
  g.lineCap = 'round';
  g.strokeStyle = '#6f9ab4';
  g.globalAlpha = 0.85;
  g.lineWidth = 34;
  g.beginPath();
  g.moveTo(-20, 560);
  g.bezierCurveTo(200, 520, 300, 330, 520, 330);
  g.bezierCurveTo(700, 330, 640, 120, 980, 70);
  g.stroke();
  g.strokeStyle = '#9cc2d4';
  g.lineWidth = 18;
  g.stroke();
  g.restore();
  g.save();
  g.strokeStyle = INK;
  g.lineWidth = 2;
  g.globalAlpha = 0.6;
  g.beginPath();
  g.moveTo(-20, 543);
  g.bezierCurveTo(200, 503, 300, 313, 520, 313);
  g.bezierCurveTo(700, 313, 640, 103, 980, 53);
  g.moveTo(-20, 577);
  g.bezierCurveTo(200, 537, 300, 347, 520, 347);
  g.bezierCurveTo(700, 347, 640, 137, 980, 87);
  g.stroke();
  g.restore();
  // puentes donde el sendero cruza el río
  for (const [bx, by, rot] of [
    [548, 330, -0.2],
    [655, 255, -1.25],
  ]) {
    g.save();
    g.translate(bx, by);
    g.rotate(rot);
    paintedPoly(
      g,
      rnd,
      [
        [-28, -16],
        [28, -16],
        [28, 16],
        [-28, 16],
      ],
      '#b98c5c',
      2.5,
      1
    );
    for (let k = -20; k <= 20; k += 10)
      brushLine(
        g,
        rnd,
        [
          [k, -16],
          [k, 16],
        ],
        1.2,
        'rgba(27,19,12,0.6)'
      );
    g.restore();
  }
  // bosquecillos
  for (let i = 0; i < 34; i++) {
    const x = rnd() * W;
    const y = 120 + rnd() * 400;
    if (STOPS.some(([sx, sy]) => Math.hypot(sx - x, sy - y) < 110)) continue;
    if (y > H - 110 && x > 150 && x < 810) continue;
    tree(g, rnd, x, y, 10 + rnd() * 8);
  }

  // 1 · Plaza del Reloj
  paintedPoly(
    g,
    rnd,
    [
      [110, 360],
      [290, 360],
      [270, 392],
      [130, 392],
    ],
    '#c9b48e',
    2,
    1
  );
  house(g, rnd, 120, 350, 44, 50, '#c97a5a');
  house(g, rnd, 236, 352, 46, 44, '#7d97b8');
  paintedPoly(
    g,
    rnd,
    [
      [172, 352],
      [172, 236],
      [208, 236],
      [208, 352],
    ],
    '#d8c19a',
    2.5,
    1
  );
  paintedPoly(
    g,
    rnd,
    [
      [166, 238],
      [190, 200],
      [214, 238],
    ],
    '#7a3a2a',
    2.5,
    1
  );
  // 2 · Granja y maizal
  for (let r = 0; r < 4; r++)
    for (let k = 0; k < 7; k++)
      brushLine(
        g,
        rnd,
        [
          [360 + k * 13 + r * 4, 470 + r * 10],
          [362 + k * 13 + r * 4, 452 + r * 10],
        ],
        2.4,
        r % 2 ? '#6f8236' : '#8a9a4a'
      );
  paintedPoly(
    g,
    rnd,
    [
      [370, 430],
      [370, 390],
      [400, 372],
      [430, 390],
      [430, 430],
    ],
    '#b2462f',
    2.5,
    1
  );
  paintedPoly(
    g,
    rnd,
    [
      [392, 430],
      [392, 408],
      [408, 408],
      [408, 430],
    ],
    '#6b2c1e',
    2,
    1
  );
  paintedPoly(
    g,
    rnd,
    [
      [478, 430],
      [482, 392],
      [490, 392],
      [494, 430],
    ],
    '#c9b38c',
    2,
    1
  );
  // 3 · Los Tejados (fila de casas con chimeneas)
  for (let k = 0; k < 5; k++) {
    const hx = 572 + k * 26;
    const hy = 288 - (k % 2) * 10;
    house(g, rnd, hx, hy, 26, 34 + (k % 3) * 6, ['#c97a5a', '#9a6a8e', '#7d97b8', '#c9a24e', '#b55a4a'][k]);
    paintedPoly(
      g,
      rnd,
      [
        [hx + 15, hy - 40 - (k % 3) * 6],
        [hx + 15, hy - 52 - (k % 3) * 6],
        [hx + 21, hy - 52 - (k % 3) * 6],
        [hx + 21, hy - 40 - (k % 3) * 6],
      ],
      '#7a3a2a',
      1.5,
      1
    );
  }
  // 4 · Cine Gran Farolillo
  paintedPoly(
    g,
    rnd,
    [
      [770, 210],
      [770, 140],
      [882, 140],
      [882, 210],
    ],
    '#8a3a46',
    3,
    1
  );
  paintedPoly(
    g,
    rnd,
    [
      [810, 140],
      [810, 92],
      [842, 80],
      [842, 140],
    ],
    '#6a2a36',
    2.5,
    1
  );
  paintedPoly(
    g,
    rnd,
    [
      [766, 140],
      [886, 140],
      [880, 112],
      [772, 112],
    ],
    '#2c1f3a',
    2.5,
    1
  );
  paintedPoly(
    g,
    rnd,
    [
      [812, 210],
      [812, 180],
      [840, 180],
      [840, 210],
    ],
    '#3a2410',
    2,
    1
  );
  wash(g, rnd, 904, 70, 18, 18, '#fbf1c0', 0.8, 3); // luna
  // rosa de los vientos con una luciérnaga por norte
  compass(g, rnd, 80, 470);
  // bordes quemados
  const vg = g.createRadialGradient(W / 2, H / 2, 260, W / 2, H / 2, 620);
  vg.addColorStop(0, 'rgba(90,50,20,0)');
  vg.addColorStop(1, 'rgba(90,50,20,0.5)');
  g.fillStyle = vg;
  g.fillRect(0, 0, W, H);
  g.strokeStyle = INK;
  g.lineWidth = 4;
  g.strokeRect(10, 10, W - 20, H - 20);
  g.lineWidth = 1.5;
  g.strokeRect(18, 18, W - 36, H - 36);
  paperTexture(g, W, H, 31, 20);
  return c;
}

function tree(g, rnd, x, y, r) {
  brushLine(
    g,
    rnd,
    [
      [x, y],
      [x, y - r * 0.8],
    ],
    2.4,
    '#5a3a22'
  );
  wash(g, rnd, x, y - r * 1.2, r, r * 0.9, '#5f7a3c', 0.7, 3);
  g.strokeStyle = 'rgba(27,19,12,0.7)';
  g.lineWidth = 1.5;
  g.beginPath();
  g.arc(x, y - r * 1.2, r * 0.95, Math.PI * 0.9, Math.PI * 2.2);
  g.stroke();
}

function house(g, rnd, x, y, w, h, col) {
  paintedPoly(
    g,
    rnd,
    [
      [x, y],
      [x, y - h * 0.6],
      [x + w, y - h * 0.6],
      [x + w, y],
    ],
    '#e8d6b0',
    2,
    1
  );
  paintedPoly(
    g,
    rnd,
    [
      [x - 3, y - h * 0.6],
      [x + w / 2, y - h],
      [x + w + 3, y - h * 0.6],
    ],
    col,
    2,
    1
  );
  paintedPoly(
    g,
    rnd,
    [
      [x + w * 0.4, y],
      [x + w * 0.4, y - h * 0.3],
      [x + w * 0.62, y - h * 0.3],
      [x + w * 0.62, y],
    ],
    '#6b4a2a',
    1.5,
    1
  );
}

function compass(g, rnd, x, y) {
  g.save();
  g.translate(x, y);
  g.strokeStyle = INK;
  g.lineWidth = 2;
  g.beginPath();
  g.arc(0, 0, 34, 0, Math.PI * 2);
  g.stroke();
  for (let i = 0; i < 4; i++) {
    g.rotate(Math.PI / 2);
    paintedPoly(
      g,
      rnd,
      [
        [0, -40],
        [7, -7],
        [0, 0],
        [-7, -7],
      ],
      i === 3 ? '#c8442e' : '#efe0bd',
      1.6,
      1
    );
  }
  g.restore();
  g.fillStyle = INK;
  g.font = 'bold 14px Georgia, serif';
  g.textAlign = 'center';
  g.fillText('N', x, y - 46);
}
