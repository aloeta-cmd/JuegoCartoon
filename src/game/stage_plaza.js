// Escenario: la azotea frente a la Torre del Reloj de Villa Farolillo, al atardecer.
import { mulberry32, inkBlob } from '../engine/ink.js';
import { makeCanvas, wash, paperTexture, brushLine, paintedPoly } from './paint.js';
import { W, H, GROUND } from './consts.js';

export class PlazaStage {
  constructor() {
    const rnd = mulberry32(1930);
    // ---- cielo y pueblo lejano ----
    const [sky, g] = makeCanvas(W, H);
    const grad = g.createLinearGradient(0, 0, 0, GROUND);
    grad.addColorStop(0, '#6f8f93');
    grad.addColorStop(0.55, '#c9b48a');
    grad.addColorStop(1, '#e9c08a');
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    // manchas de acuarela del cielo
    for (let i = 0; i < 26; i++) wash(g, rnd, rnd() * W, rnd() * 260, 80 + rnd() * 120, 30 + rnd() * 40, i % 3 ? '#5e7f86' : '#e7cf9e', 0.12, 3);
    // sol poniente
    wash(g, rnd, 180, 300, 70, 70, '#f6d58c', 0.5, 4);
    wash(g, rnd, 180, 300, 110, 100, '#f3c27a', 0.15, 3);
    // colinas lejanas
    g.save();
    g.globalAlpha = 0.55;
    g.fillStyle = '#7d8f86';
    g.beginPath();
    g.moveTo(0, 330);
    for (let x = 0; x <= W; x += 40) g.lineTo(x, 320 - Math.sin(x * 0.006) * 30 - rnd() * 8);
    g.lineTo(W, H);
    g.lineTo(0, H);
    g.fill();
    g.restore();

    // tejados lejanos
    let x = -20;
    while (x < W + 40) {
      const w = 50 + rnd() * 60;
      const h = 60 + rnd() * 70;
      const top = 400 - h;
      const col = ['#8a7f9e', '#7f7591', '#9a8aa0', '#6f7a92'][Math.floor(rnd() * 4)];
      const roof = rnd() < 0.6;
      const pts = roof
        ? [
            [x, 400],
            [x, top],
            [x + w / 2, top - 30 - rnd() * 15],
            [x + w, top],
            [x + w, 400],
          ]
        : [
            [x, 400],
            [x, top],
            [x + w, top],
            [x + w, 400],
          ];
      paintedPoly(g, rnd, pts, col, 1.6, 0.85, 'rgba(27,19,12,0.6)');
      // ventanas encendidas
      for (let wy = top + 14; wy < 390; wy += 22) {
        for (let wx = x + 9; wx < x + w - 12; wx += 18) {
          if (rnd() < 0.4) {
            g.fillStyle = rnd() < 0.7 ? 'rgba(255,214,120,0.9)' : 'rgba(60,40,50,0.6)';
            g.fillRect(wx, wy, 7, 10);
          }
        }
      }
      if (rnd() < 0.5)
        paintedPoly(
          g,
          rnd,
          [
            [x + w * 0.7, top + 4],
            [x + w * 0.7, top - 22],
            [x + w * 0.7 + 10, top - 22],
            [x + w * 0.7 + 10, top + 4],
          ],
          '#6d4f4a',
          1.4,
          0.9,
          'rgba(27,19,12,0.6)'
        );
      x += w - 4 + rnd() * 10;
    }

    // Torre del Reloj
    const tx = 120;
    paintedPoly(
      g,
      rnd,
      [
        [tx - 45, 400],
        [tx - 45, 150],
        [tx + 45, 150],
        [tx + 45, 400],
      ],
      '#a98e74',
      2.5
    );
    paintedPoly(
      g,
      rnd,
      [
        [tx - 55, 150],
        [tx, 70],
        [tx + 55, 150],
      ],
      '#7a4a3a',
      2.5
    );
    paintedPoly(
      g,
      rnd,
      [
        [tx - 4, 70],
        [tx - 4, 40],
        [tx + 4, 40],
        [tx + 4, 70],
      ],
      '#5c4033',
      1.5
    );
    g.fillStyle = '#f7ecd0';
    g.beginPath();
    g.arc(tx, 205, 30, 0, Math.PI * 2);
    g.fill();
    brushLine(g, rnd, circlePts(tx, 205, 30, 24), 3);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      brushLine(
        g,
        rnd,
        [
          [tx + Math.cos(a) * 24, 205 + Math.sin(a) * 24],
          [tx + Math.cos(a) * 28, 205 + Math.sin(a) * 28],
        ],
        2
      );
    }
    // casi medianoche
    brushLine(
      g,
      rnd,
      [
        [tx, 205],
        [tx - 2, 182],
      ],
      3.5
    );
    brushLine(
      g,
      rnd,
      [
        [tx, 205],
        [tx + 4, 189],
      ],
      4.5
    );
    for (let wy = 260; wy < 380; wy += 40)
      paintedPoly(
        g,
        rnd,
        [
          [tx - 10, wy],
          [tx - 10, wy + 24],
          [tx + 10, wy + 24],
          [tx + 10, wy],
        ],
        '#f2c46d',
        1.5
      );

    // bruma en el horizonte
    for (let i = 0; i < 8; i++) wash(g, rnd, rnd() * W, 395 + rnd() * 20, 140, 18, '#efe0bd', 0.15, 2);

    // ---- azotea en primer plano ----
    const fy = GROUND;
    paintedPoly(
      g,
      rnd,
      [
        [-10, fy],
        [W + 10, fy],
        [W + 10, H + 10],
        [-10, H + 10],
      ],
      '#a6503a',
      0,
      1
    );
    // tejas
    for (let row = 0; row < 5; row++) {
      const y = fy + 6 + row * 17;
      const off = row % 2 ? 18 : 0;
      for (let tx2 = -20 + off; tx2 < W + 20; tx2 += 36) {
        g.save();
        g.fillStyle = row % 2 ? '#b95c40' : '#a94d36';
        g.beginPath();
        g.ellipse(tx2 + 18, y + 8, 18, 10, 0, 0, Math.PI);
        g.fill();
        g.restore();
        brushLine(g, rnd, arcPts(tx2 + 18, y + 8, 18, 10), 1.6, 'rgba(27,19,12,0.8)');
      }
    }
    // cornisa
    paintedPoly(
      g,
      rnd,
      [
        [-10, fy - 6],
        [W + 10, fy - 6],
        [W + 10, fy + 8],
        [-10, fy + 8],
      ],
      '#d9b98c',
      3
    );
    // chimeneas en los lados
    paintedPoly(
      g,
      rnd,
      [
        [18, fy - 6],
        [18, fy - 70],
        [70, fy - 70],
        [70, fy - 6],
      ],
      '#b4563c',
      3
    );
    paintedPoly(
      g,
      rnd,
      [
        [10, fy - 70],
        [10, fy - 84],
        [78, fy - 84],
        [78, fy - 70],
      ],
      '#8c3f2b',
      3
    );
    paintedPoly(
      g,
      rnd,
      [
        [W - 80, fy - 6],
        [W - 80, fy - 56],
        [W - 34, fy - 56],
        [W - 34, fy - 6],
      ],
      '#b4563c',
      3
    );
    paintedPoly(
      g,
      rnd,
      [
        [W - 88, fy - 56],
        [W - 88, fy - 68],
        [W - 26, fy - 68],
        [W - 26, fy - 56],
      ],
      '#8c3f2b',
      3
    );
    for (let by = fy - 60; by < fy - 8; by += 12) {
      brushLine(
        g,
        rnd,
        [
          [18, by],
          [70, by],
        ],
        1,
        'rgba(27,19,12,0.5)'
      );
      brushLine(
        g,
        rnd,
        [
          [W - 80, by + 6],
          [W - 34, by + 6],
        ],
        1,
        'rgba(27,19,12,0.5)'
      );
    }

    paperTexture(g, W, H, 9, 20);
    this.sky = sky;
    this.rnd = mulberry32(4);
    this.clouds = [];
    for (let i = 0; i < 5; i++) this.clouds.push({ x: Math.random() * W, y: 40 + Math.random() * 160, s: 0.5 + Math.random() * 0.6, v: 6 + Math.random() * 10 });
    this.rain = [];
    for (let i = 0; i < 90; i++) this.rain.push({ x: Math.random() * W, y: Math.random() * H, l: 10 + Math.random() * 14, v: 500 + Math.random() * 300 });
    this.smoke = [];
  }

  update(dt, rainOn) {
    for (const c of this.clouds) {
      c.x += c.v * dt;
      if (c.x > W + 120) c.x = -120;
    }
    if (rainOn) {
      for (const r of this.rain) {
        r.y += r.v * dt;
        r.x -= r.v * 0.18 * dt;
        if (r.y > GROUND) {
          r.y = -20;
          r.x = Math.random() * (W + 100);
        }
      }
    }
    // humo de chimenea
    if (Math.random() < dt * 4) this.smoke.push({ x: 44, y: GROUND - 88, life: 0, id: Math.floor(Math.random() * 1e5) });
    for (const s of this.smoke) {
      s.life += dt;
      s.y -= 22 * dt;
      s.x += (10 + s.life * 6) * dt;
    }
    this.smoke = this.smoke.filter((s) => s.life < 3);
  }

  drawBack(ctx, t, dark) {
    ctx.drawImage(this.sky, 0, 0);
    // nubecillas de fondo
    for (const [i, c] of this.clouds.entries()) {
      ctx.globalAlpha = 0.5;
      inkBlob(ctx, c.x, c.y, 50 * c.s, 18 * c.s, '#efe4cc', 1.2, 900 + i * 20);
      inkBlob(ctx, c.x + 30 * c.s, c.y - 10 * c.s, 30 * c.s, 16 * c.s, '#f5ecd8', 1.2, 905 + i * 20);
      ctx.globalAlpha = 1;
    }
    // humo
    for (const s of this.smoke) {
      const k = s.life / 3;
      ctx.globalAlpha = 0.5 * (1 - k);
      inkBlob(ctx, s.x, s.y, 8 + k * 18, 6 + k * 14, '#d8d0c4', 1, s.id);
    }
    ctx.globalAlpha = 1;
    // la tormenta oscurece la tarde
    if (dark > 0) {
      ctx.fillStyle = `rgba(30,35,60,${dark})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  drawRain(ctx, amount) {
    if (amount <= 0) return;
    ctx.strokeStyle = `rgba(200,220,235,${0.45 * amount})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const n = Math.floor(this.rain.length * amount);
    for (let i = 0; i < n; i++) {
      const r = this.rain[i];
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x + r.l * 0.18, r.y - r.l);
    }
    ctx.stroke();
  }
}

function circlePts(x, y, r, n) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    out.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
  }
  return out;
}

function arcPts(x, y, rx, ry) {
  const out = [];
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * Math.PI;
    out.push([x + Math.cos(a) * rx, y + Math.sin(a) * ry]);
  }
  return out;
}
