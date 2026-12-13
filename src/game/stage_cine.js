// Escenario de la jefa final (y del final): la sala del Cine Gran Farolillo.
import { INK, mulberry32 } from '../engine/ink.js';
import { makeCanvas, wash, paperTexture, brushLine, paintedPoly } from './paint.js';
import { W, H, GROUND } from './consts.js';

// ---------------------------------------------------------------------------
// Escenario: la sala del Cine Gran Farolillo
// ---------------------------------------------------------------------------
export class CineStage {
  constructor() {
    const rnd = mulberry32(1934);
    const [c, g] = makeCanvas(W, H);
    g.fillStyle = '#3a1418';
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 30; i++) wash(g, rnd, rnd() * W, rnd() * H, 120, 90, i % 2 ? '#5a1e22' : '#2a0e12', 0.15, 3);
    // pantalla plateada
    paintedPoly(
      g,
      rnd,
      [
        [150, 50],
        [810, 50],
        [810, 380],
        [150, 380],
      ],
      '#d8d4cc',
      4,
      1
    );
    wash(g, rnd, 480, 215, 300, 150, '#f2efe6', 0.35, 3);
    // arco del proscenio dorado
    g.save();
    g.strokeStyle = '#b5841e';
    g.lineWidth = 22;
    g.beginPath();
    g.moveTo(110, 470);
    g.lineTo(110, 70);
    g.quadraticCurveTo(480, -40, 850, 70);
    g.lineTo(850, 470);
    g.stroke();
    g.strokeStyle = INK;
    g.lineWidth = 3;
    g.stroke();
    g.restore();
    // telones a los lados
    for (const side of [0, 1]) {
      for (let k = 0; k < 4; k++) {
        const x0 = side ? W - 20 - k * 28 : 20 + k * 28;
        const dir = side ? -1 : 1;
        const grad = g.createLinearGradient(x0, 0, x0 + dir * 40, 0);
        grad.addColorStop(0, '#6e1a12');
        grad.addColorStop(0.5, '#b2382a');
        grad.addColorStop(1, '#5a1410');
        g.fillStyle = grad;
        g.beginPath();
        g.moveTo(x0 - dir * 20, 0);
        g.quadraticCurveTo(x0 + dir * 10, 250, x0 - dir * 6 + dir * k * 6, 480);
        g.lineTo(x0 + dir * 40, 480);
        g.quadraticCurveTo(x0 + dir * 30, 240, x0 + dir * 24, 0);
        g.fill();
        brushLine(
          g,
          rnd,
          [
            [x0 + dir * 24, 0],
            [x0 + dir * 30, 240],
            [x0 + dir * 40, 480],
          ],
          1.2,
          'rgba(27,10,5,0.6)'
        );
      }
    }
    // cenefa superior con borlas
    paintedPoly(
      g,
      rnd,
      [
        [0, 0],
        [W, 0],
        [W, 44],
        [0, 44],
      ],
      '#8a2a1c',
      3,
      1
    );
    for (let x = 20; x < W; x += 40) {
      paintedPoly(
        g,
        rnd,
        [
          [x - 14, 44],
          [x + 14, 44],
          [x, 64],
        ],
        '#8a2a1c',
        2,
        1
      );
      g.fillStyle = '#e3b23c';
      g.beginPath();
      g.arc(x, 66, 4, 0, Math.PI * 2);
      g.fill();
    }
    // tablas del escenario
    paintedPoly(
      g,
      rnd,
      [
        [0, GROUND],
        [W, GROUND],
        [W, H],
        [0, H],
      ],
      '#7a4a2a',
      3,
      1
    );
    for (let x = 0; x < W; x += 56)
      brushLine(
        g,
        rnd,
        [
          [x, GROUND + 2],
          [x - 20, H],
        ],
        1.2,
        'rgba(27,19,12,0.6)'
      );
    brushLine(
      g,
      rnd,
      [
        [-5, GROUND],
        [W + 5, GROUND],
      ],
      3
    );
    // candilejas
    for (let x = 30; x < W; x += 60) {
      g.fillStyle = '#e3b23c';
      g.beginPath();
      g.ellipse(x, GROUND + 6, 12, 5, 0, 0, Math.PI * 2);
      g.fill();
    }
    // butacas en silueta (primer plano)
    g.fillStyle = '#140608';
    for (let x = -20; x < W + 40; x += 58) {
      g.beginPath();
      g.ellipse(x, H - 6, 26, 24, 0, Math.PI, 0);
      g.fill();
    }
    paperTexture(g, W, H, 61, 16);
    this.bg = c;
    this.t = 0;
  }

  update(dt) {
    this.t += dt;
  }

  drawBack(ctx, t, dark) {
    ctx.drawImage(this.bg, 0, 0);
    // la película proyectada parpadea en la pantalla
    const fl = 0.08 + 0.05 * Math.sin(this.t * 31) * Math.sin(this.t * 7);
    ctx.fillStyle = `rgba(255,250,230,${fl})`;
    ctx.fillRect(150, 50, 660, 330);
    // haz del proyector desde la cabina
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const grad = ctx.createLinearGradient(940, 20, 480, 215);
    grad.addColorStop(0, 'rgba(255,240,200,0.32)');
    grad.addColorStop(1, 'rgba(255,240,200,0.03)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(940, 14);
    ctx.lineTo(150, 60);
    ctx.lineTo(150, 380);
    ctx.lineTo(940, 34);
    ctx.fill();
    ctx.restore();
    // ventanilla de la cabina
    ctx.fillStyle = '#fff4c4';
    ctx.fillRect(926, 12, 20, 26);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(926, 12, 20, 26);
    if (dark > 0) {
      ctx.fillStyle = `rgba(10,5,15,${dark})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
}
