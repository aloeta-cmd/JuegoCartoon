// Escenario: el Maizal de la Granja Farolillo al atardecer (granero, molino y cercas).
import { mulberry32, inkBlob, INK } from '../engine/ink.js';
import { makeCanvas, wash, paperTexture, brushLine, paintedPoly } from './paint.js';
import { W, H, GROUND } from './consts.js';
import { shaded, ell } from './chispa_art.js';

export class MaizalStage {
  constructor() {
    const rnd = mulberry32(1932);
    const [c, g] = makeCanvas(W, H);
    // cielo de atardecer
    const grad = g.createLinearGradient(0, 0, 0, GROUND);
    grad.addColorStop(0, '#7f8fa8');
    grad.addColorStop(0.45, '#e2a77c');
    grad.addColorStop(0.8, '#f1c886');
    grad.addColorStop(1, '#f4d79c');
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 24; i++) wash(g, rnd, rnd() * W, 40 + rnd() * 220, 90 + rnd() * 120, 20 + rnd() * 30, i % 3 ? '#d98d6a' : '#f6dcae', 0.12, 3);
    // sol grande y bajo
    wash(g, rnd, 600, 290, 90, 90, '#f9d27a', 0.55, 4);
    wash(g, rnd, 600, 290, 140, 120, '#f6b86a', 0.15, 3);
    // colinas lejanas
    for (const [y0, col, amp] of [
      [320, '#9aa07a', 26],
      [350, '#7f8f5a', 18],
    ]) {
      g.save();
      g.globalAlpha = 0.85;
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(0, H);
      for (let x = 0; x <= W; x += 30) g.lineTo(x, y0 - Math.sin(x * 0.007 + y0) * amp - rnd() * 4);
      g.lineTo(W, H);
      g.fill();
      g.restore();
    }
    // granero rojo
    paintedPoly(
      g,
      rnd,
      [
        [40, 400],
        [40, 290],
        [110, 250],
        [180, 290],
        [180, 400],
      ],
      '#b2462f',
      3
    );
    paintedPoly(
      g,
      rnd,
      [
        [30, 292],
        [110, 240],
        [190, 292],
        [180, 298],
        [110, 252],
        [40, 298],
      ],
      '#6b2c1e',
      2.5
    );
    paintedPoly(
      g,
      rnd,
      [
        [86, 400],
        [86, 336],
        [134, 336],
        [134, 400],
      ],
      '#7a3020',
      2.5
    );
    brushLine(
      g,
      rnd,
      [
        [86, 336],
        [134, 400],
      ],
      2.5,
      '#f1dfc0'
    );
    brushLine(
      g,
      rnd,
      [
        [134, 336],
        [86, 400],
      ],
      2.5,
      '#f1dfc0'
    );
    paintedPoly(
      g,
      rnd,
      [
        [96, 286],
        [124, 286],
        [124, 310],
        [96, 310],
      ],
      '#f2c46d',
      2
    );
    // torre del molino (las aspas se pintan en movimiento)
    paintedPoly(
      g,
      rnd,
      [
        [236, 402],
        [250, 250],
        [266, 250],
        [280, 402],
      ],
      '#c9b38c',
      2.5
    );
    for (let y = 270; y < 400; y += 22)
      brushLine(
        g,
        rnd,
        [
          [247 - (y - 250) * 0.09, y],
          [269 + (y - 250) * 0.09, y],
        ],
        1.2,
        'rgba(27,19,12,0.5)'
      );
    paintedPoly(
      g,
      rnd,
      [
        [242, 252],
        [258, 236],
        [274, 252],
      ],
      '#7a4a3a',
      2
    );
    // filas de maíz al fondo
    for (let row = 0; row < 3; row++) {
      const base = 380 + row * 20;
      for (let x = -10 + row * 9; x < W + 20; x += 18) {
        if (x > 30 && x < 290 && row === 0) continue;
        const h = 60 + rnd() * 30 + row * 6;
        const col = ['#8a9a4a', '#7a8c3c', '#6f8236'][row];
        brushLine(
          g,
          rnd,
          [
            [x, base],
            [x + 2, base - h * 0.5],
            [x - 1, base - h],
          ],
          3.2 - row * 0.4,
          col
        );
        for (let k = 0; k < 3; k++) {
          const ly = base - h * (0.3 + k * 0.22);
          const dir = (k + row) % 2 ? 1 : -1;
          brushLine(
            g,
            rnd,
            [
              [x, ly],
              [x + dir * 12, ly - 8],
              [x + dir * 20, ly + 2],
            ],
            2.4,
            col
          );
        }
        if (rnd() < 0.3) inkBlob(g, x + 4, base - h * 0.55, 3, 7, '#e7c75a', 1.2, (x * 7 + row) | 0);
      }
    }
    // cerca de madera
    for (let x = 10; x < W; x += 70)
      paintedPoly(
        g,
        rnd,
        [
          [x, GROUND - 4],
          [x, GROUND - 62],
          [x + 9, GROUND - 66],
          [x + 10, GROUND - 4],
        ],
        '#a77c4f',
        2
      );
    for (const y of [GROUND - 48, GROUND - 24])
      paintedPoly(
        g,
        rnd,
        [
          [0, y],
          [W, y - 3],
          [W, y + 7],
          [0, y + 10],
        ],
        '#b98c5c',
        2
      );
    // suelo de tierra con surcos
    paintedPoly(
      g,
      rnd,
      [
        [-10, GROUND],
        [W + 10, GROUND],
        [W + 10, H + 10],
        [-10, H + 10],
      ],
      '#9c6b3f',
      0,
      1
    );
    for (let i = 0; i < 6; i++) {
      const y = GROUND + 10 + i * 14;
      brushLine(
        g,
        rnd,
        [
          [0, y],
          [W * 0.3, y + 3],
          [W * 0.7, y - 2],
          [W, y + 2],
        ],
        2,
        'rgba(70,40,15,0.45)'
      );
    }
    for (let i = 0; i < 30; i++) wash(g, rnd, rnd() * W, GROUND + 10 + rnd() * 70, 30, 6, '#6f4a28', 0.12, 2);
    brushLine(
      g,
      rnd,
      [
        [-5, GROUND],
        [W + 5, GROUND],
      ],
      3
    );
    // calabazas
    for (const [px, py, r] of [
      [58, GROUND + 26, 16],
      [96, GROUND + 34, 12],
      [900, GROUND + 30, 18],
    ]) {
      shaded(g, ell(px, py, r * 1.2, r, 0, px), '#e07b2c', '#a24f18', 2.6, { k: 0.4 });
      brushLine(
        g,
        rnd,
        [
          [px, py - r],
          [px + 3, py - r - 8],
        ],
        3,
        '#5f7a2c'
      );
    }
    paperTexture(g, W, H, 21, 18);
    this.bg = c;
    this.t = 0;
    this.birds = [];
    for (let i = 0; i < 4; i++) this.birds.push({ x: Math.random() * W, y: 60 + Math.random() * 120, v: 20 + Math.random() * 20, p: Math.random() * 6 });
  }

  update(dt) {
    this.t += dt;
    for (const b of this.birds) {
      b.x -= b.v * dt;
      b.p += dt * 8;
      if (b.x < -20) b.x = W + 20;
    }
  }

  drawBack(ctx, t, dark) {
    ctx.drawImage(this.bg, 0, 0);
    // aspas del molino
    ctx.save();
    ctx.translate(258, 250);
    ctx.rotate(this.t * 0.8);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#efe2c4';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(4, -5);
      ctx.lineTo(60, -10);
      ctx.lineTo(62, 4);
      ctx.lineTo(4, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // pájaros lejanos
    ctx.strokeStyle = 'rgba(27,19,12,0.6)';
    ctx.lineWidth = 1.6;
    for (const b of this.birds) {
      const f = Math.sin(b.p) * 4;
      ctx.beginPath();
      ctx.moveTo(b.x - 7, b.y - f);
      ctx.quadraticCurveTo(b.x - 3, b.y - 4, b.x, b.y);
      ctx.quadraticCurveTo(b.x + 3, b.y - 4, b.x + 7, b.y - f);
      ctx.stroke();
    }
    if (dark > 0) {
      ctx.fillStyle = `rgba(60,30,40,${dark})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
}
