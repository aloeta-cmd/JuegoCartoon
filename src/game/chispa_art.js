// Chispa — dibujo por partes con tinta de grosor variable, sombreado plano de 2 tonos y brillos.
// Vista 3/4 mirando a la derecha; origen en los pies; ~100 unidades de alto (sin antenas).
import { blobPath, stroke, quad, jit, INK } from '../engine/ink.js';

export const PAL = {
  ink: '#1d140d',
  sheen: '#4b3b30',
  mask: '#f5d8b0',
  maskSh: '#dfae82',
  jacket: '#b93b2c',
  jacketSh: '#7f251b',
  jacketHl: '#dc6a52',
  gold: '#ebbd52',
  goldSh: '#a87a24',
  glove: '#fdf8ec',
  gloveSh: '#c8c4cf',
  boot: '#5a3220',
  bootSh: '#33190e',
  bootHl: '#94603f',
  sock: '#fdf8ec',
  lantern: '#ffd25a',
  lanternHot: '#fff8d6',
  lanternSh: '#e2862a',
  wing: 'rgba(226,242,246,0.42)',
  wingLine: 'rgba(29,20,13,0.75)',
  eye: '#fffdf6',
  nose: '#d3563c',
  noseSh: '#97311f',
  mouth: '#5e160f',
  tongue: '#e46b5c',
  blush: 'rgba(226,104,90,0.42)',
};

// ---------------------------------------------------------------------------
// Primitivas con contorno variable y sombreado de 2 tonos
// ---------------------------------------------------------------------------

// path(ctx, inflate) traza la forma (inflada `inflate` unidades)
export function shaded(ctx, path, base, shade, lw, opts = {}) {
  const { sdx = -0.22, sdy = -0.28, k = 1, hl = null, noOutline = false } = opts;
  if (!noOutline) {
    ctx.fillStyle = INK;
    // contorno: más grueso abajo-derecha (lado de sombra)
    ctx.save();
    ctx.translate(lw * 0.42, lw * 0.5);
    path(ctx, lw * 0.85);
    ctx.fill();
    ctx.restore();
    path(ctx, lw * 0.55);
    ctx.fill();
  }
  // tono de sombra en toda la forma…
  path(ctx, 0);
  ctx.fillStyle = shade || base;
  ctx.fill();
  if (shade) {
    // …y el tono base desplazado hacia la luz (arriba-izquierda): queda una media luna de sombra
    ctx.save();
    path(ctx, 0);
    ctx.clip();
    ctx.translate(sdx * 10 * k, sdy * 10 * k);
    path(ctx, -0.6 * k);
    ctx.fillStyle = base;
    ctx.fill();
    ctx.restore();
  }
  if (hl) hl(ctx);
}

export const ell =
  (x, y, rx, ry, rot = 0, id = 1, wob = 0.6) =>
  (ctx, inf) =>
    blobPath(ctx, x, y, Math.max(0.5, rx + inf), Math.max(0.5, ry + inf), id, wob, rot, 20);

export function hiDot(ctx, x, y, rx, ry, rot = -0.5, a = 0.85) {
  ctx.fillStyle = `rgba(255,255,255,${a})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fill();
}

// Manguera con brillo para dar volumen
export function hoseLimb(ctx, x1, y1, x2, y2, bend, w, id, col = null) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const cx = mx - (dy / len) * bend;
  const cy = my + (dx / len) * bend;
  const pts = quad(x1, y1, cx, cy, x2, y2, 10);
  stroke(ctx, pts, w, INK, id, 0.1, 0.25);
  if (col) {
    // manga o cuerda de color con contorno de tinta
    stroke(
      ctx,
      pts.map((p) => [p[0] - w * 0.06, p[1] - w * 0.08]),
      w * 0.62,
      col[1],
      id + 40,
      0.1,
      0.2
    );
    stroke(
      ctx,
      pts.slice(1, 9).map((p) => [p[0] - w * 0.14, p[1] - w * 0.18]),
      w * 0.36,
      col[0],
      id + 45,
      0.4,
      0.2
    );
    return;
  }
  // brillo fino del lado de la luz
  const hl = pts.slice(2, 7).map((p) => [p[0] - w * 0.18, p[1] - w * 0.22]);
  stroke(ctx, hl, w * 0.28, PAL.sheen, id + 50, 0.9, 0.15);
}

// ---------------------------------------------------------------------------
// Guantes (4 dedos: pulgar + 3) — origen en la muñeca, la mano apunta a +x
// kind: fist | open | point | thumb | wave | grab
// ---------------------------------------------------------------------------
export function drawGlove(ctx, x, y, ang, kind = 'fist', s = 1, flip = 1, id = 1, col = null) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.scale(s, s * flip);
  const G = col ? col[0] : PAL.glove;
  const GS = col ? col[1] : PAL.gloveSh;
  const lw = 1.7;
  const finger = (fx, fy, rx, ry, rot, i) => shaded(ctx, ell(fx, fy, rx, ry, rot, id + 10 + i), G, GS, lw, { k: 0.25 });
  // dedos de atrás
  if (kind === 'open' || kind === 'wave') {
    const spread = kind === 'open' ? 1 : 0.4;
    finger(15.5, 4.5 * spread + 1, 6.2, 2.7, 0.3 * spread, 3);
    finger(17, -0.5, 6.8, 2.8, 0, 2);
  }
  // palma
  shaded(ctx, ell(6.5, 0, 7.6, 7.2, 0, id), G, GS, lw, { k: 0.45 });
  if (kind === 'fist' || kind === 'thumb' || kind === 'grab') {
    finger(12, 4.6, 3.6, 3, 0, 0);
    finger(13.2, 0.4, 3.7, 3.1, 0, 1);
    finger(12.4, -3.9, 3.5, 3, 0, 2);
  } else if (kind === 'point') {
    finger(11.6, 4.4, 3.4, 2.9, 0, 0);
    finger(12.6, 0.8, 3.5, 3, 0, 1);
    finger(16.5, -3.4, 7.4, 2.7, -0.05, 2);
  } else {
    const spread = kind === 'open' ? 1 : 0.4;
    finger(16, -5 * spread - 1, 6.6, 2.7, -0.35 * spread, 1);
  }
  // pulgar
  if (kind === 'thumb') finger(5.5, -9.5, 5.6, 2.8, -1.45, 5);
  else if (kind === 'point') finger(7, -7.8, 5, 2.6, -1.15, 5);
  else if (kind === 'open' || kind === 'wave') finger(7, -8.5, 5.2, 2.6, -1.05, 5);
  else finger(8, -5.6, 4.8, 2.7, -0.35, 5);
  // puño del guante, enrollado
  shaded(ctx, ell(-1.5, 0, 4.4, 7.6, 0, id + 30), col ? col[2] || G : G, GS, lw, { k: 0.3 });
  ctx.strokeStyle = 'rgba(29,20,13,0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-0.2, -5.5);
  ctx.quadraticCurveTo(1.2, 0, -0.2, 5.5);
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Bota — origen en el tobillo, la puntera apunta a +x
// ---------------------------------------------------------------------------
export function drawBoot(ctx, x, y, ang, s = 1, id = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.scale(s, s);
  // calcetín
  shaded(ctx, ell(0, -2, 4.2, 3, 0, id + 1), PAL.sock, PAL.gloveSh, 1.4, { k: 0.2 });
  // talón y puntera
  shaded(ctx, ell(-1, 3.5, 6.6, 5.6, 0, id + 2), PAL.boot, PAL.bootSh, 2.2, { k: 0.35 });
  shaded(ctx, ell(7.5, 4, 9.6, 6.2, 0.05, id + 3), PAL.boot, PAL.bootSh, 2.2, {
    k: 0.45,
    hl: (c) => hiDot(c, 8.5, 1.2, 3.6, 1.6, -0.2, 0.55),
  });
  // suela
  ctx.strokeStyle = PAL.bootSh;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-5, 8.6);
  ctx.quadraticCurveTo(6, 10.8, 16, 7.2);
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Cabeza — origen en el centro de la cabeza, mirando a +x
// face: { eyes, eyesR, brows, mouth, look:[x,y], blush }
// ---------------------------------------------------------------------------
export function drawHead(ctx, face, o = {}) {
  const id = o.id || 300;
  const ant = o.ant || [0, 0];
  const glow = o.glow ?? 0.6;
  const t = o.t || 0;

  // antenas (detrás de la cabeza) con bombillitas
  const roots = [
    [-5, -19],
    [5, -21],
  ];
  const tips = [
    [-17 + ant[0], -42 + ant[1]],
    [10 + ant[0] * 1.2, -45 + ant[1] * 1.1],
  ];
  for (let i = 0; i < 2; i++) {
    const [rx, ry] = roots[i];
    const [tx, ty] = tips[i];
    stroke(ctx, quad(rx, ry, rx + (i ? 9 : -2) + ant[0] * 0.3, ry - 14, tx, ty, 8), 3, INK, id + 60 + i, 0.35, 0.3);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `rgba(255,220,110,${0.18 + glow * 0.22})`;
    ctx.beginPath();
    ctx.arc(tx, ty, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    shaded(ctx, ell(tx, ty, 4.4, 4.4, 0, id + 64 + i), PAL.lantern, PAL.lanternSh, 1.6, { k: 0.3, hl: (c) => hiDot(c, tx - 1.4, ty - 1.6, 1.4, 1, 0, 0.9) });
  }

  // cráneo negro con brillo satinado
  shaded(ctx, ell(0, 0, 23, 21.5, 0, id), INK, null, 1.2, { noOutline: true });
  ctx.strokeStyle = PAL.sheen;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, 18, Math.PI * 1.12, Math.PI * 1.38);
  ctx.stroke();

  // máscara de la cara (sin contorno: el negro de la cabeza es su línea)
  const maskPath = (c, inf) => {
    c.beginPath();
    c.ellipse(4.5, -3.5, 7.8 + inf, 12.2 + inf, -0.08, 0, Math.PI * 2);
    c.moveTo(14.4 + 7 + inf, -3.5);
    c.ellipse(14.4, -3.5, 7 + inf, 11.5 + inf, 0.1, 0, Math.PI * 2);
    c.moveTo(12 + 14.5 + inf, 8.5);
    c.ellipse(12, 8.5, 14.5 + inf, 9.6 + inf, 0, 0, Math.PI * 2);
  };
  ctx.save();
  maskPath(ctx, 0);
  ctx.fillStyle = PAL.maskSh;
  ctx.fill('nonzero');
  ctx.clip('nonzero');
  ctx.translate(-2.2, -2.6);
  maskPath(ctx, -0.4);
  ctx.fillStyle = PAL.mask;
  ctx.fill('nonzero');
  ctx.restore();

  // coloretes
  if (face.blush !== false) {
    ctx.fillStyle = PAL.blush;
    ctx.beginPath();
    ctx.ellipse(2, 9, 4.6, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // ojos
  const look = face.look || [0.4, 0];
  drawEye(ctx, 4.6, -4.5, 5.6, 9.2, face.eyes, look, id + 100, -1, t);
  drawEye(ctx, 14.6, -4.5, 4.9, 8.6, face.eyesR || face.eyes, look, id + 110, 1, t);

  // cejas
  drawBrows(ctx, face.brows || 'neutral', face.eyes, id);

  // boca
  drawMouth(ctx, face.mouth || 'smile', id, t);

  // nariz de botón
  shaded(ctx, ell(23.5, 4, 4.6, 4.1, 0, id + 200), PAL.nose, PAL.noseSh, 1.7, { k: 0.35, hl: (c) => hiDot(c, 22.2, 2.4, 1.5, 1, -0.4, 0.9) });
}

export function drawEye(ctx, x, y, w, h, kind = 'open', look, id, side, t, lidCol = PAL.mask, lw = 1.5) {
  const [lx, ly] = look;
  if (kind === 'closed' || kind === 'happy') {
    // arco cerrado (feliz: hacia arriba)
    const up = kind === 'happy' ? -1 : 1;
    stroke(ctx, quad(x - w, y + 1, x, y + 1 + up * h * 0.55, x + w, y + 1, 6), 2.6 * Math.max(1, w / 6), INK, id, 0.55, 0.3);
    return;
  }
  if (kind === 'x') {
    const xw = 2.6 * Math.max(1, w / 6);
    stroke(
      ctx,
      [
        [x - w * 0.8, y - h * 0.5],
        [x + w * 0.8, y + h * 0.5],
      ],
      xw,
      INK,
      id,
      0.3,
      0.3
    );
    stroke(
      ctx,
      [
        [x + w * 0.8, y - h * 0.5],
        [x - w * 0.8, y + h * 0.5],
      ],
      xw,
      INK,
      id + 1,
      0.3,
      0.3
    );
    return;
  }
  if (kind === 'spiral') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6 * Math.max(1, w / 6);
    ctx.beginPath();
    const sk = w / 5.5;
    for (let a = 0; a < 11; a += 0.35) ctx.lineTo(x + Math.cos(a * side + t * 9) * a * 0.55 * sk, y + Math.sin(a * side + t * 9) * a * 0.75 * sk);
    ctx.stroke();
    return;
  }
  const big = kind === 'wide' ? 1.18 : 1;
  const W = w * big;
  const Hh = h * big;
  // blanco del ojo con línea de tinta
  shaded(ctx, ell(x, y, W, Hh, 0, id), PAL.eye, '#e6dccb', lw, { k: 0.2 * (w / 5) });
  // pupila de pastel
  const pr = kind === 'wide' ? 0.42 : 0.62;
  const px = x + lx * W * 0.38;
  const py = y + ly * Hh * 0.3 + Hh * 0.1;
  const pw = W * pr;
  const ph = Hh * (pr + 0.06);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, W, Hh, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(px, py, pw, ph, 0, 0, Math.PI * 2);
  ctx.fill();
  // cuña del pastel
  ctx.fillStyle = PAL.eye;
  ctx.beginPath();
  ctx.moveTo(px + pw * 0.05, py - ph * 0.12);
  ctx.lineTo(px + pw * 0.95, py - ph * 0.5);
  ctx.lineTo(px + pw * 0.55, py - ph * 1.0);
  ctx.closePath();
  ctx.fill();
  // brillo
  hiDot(ctx, px - pw * 0.4, py + ph * 0.35, pw * 0.2, ph * 0.13, 0, 0.9);
  // párpado
  if (kind === 'half' || kind === 'sly') {
    ctx.fillStyle = lidCol;
    ctx.beginPath();
    const lid = kind === 'half' ? 0.15 : -0.1;
    ctx.ellipse(x, y - Hh * (0.75 - lid), W * 1.3, Hh * 0.62, side * -0.15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (kind === 'half' || kind === 'sly') {
    const ly2 = y - Hh * (kind === 'half' ? 0.2 : 0.45);
    stroke(
      ctx,
      [
        [x - W * 1.05, ly2 + side * 0.8],
        [x + W * 1.05, ly2 - side * 0.8],
      ],
      2.4 * Math.max(1, w / 6),
      INK,
      id + 7,
      0.4,
      0.2
    );
  }
}

export function drawBrows(ctx, kind, eyes, id) {
  // [y interior, y exterior] para cada ceja (interior = hacia la nariz)
  const presets = {
    neutral: [-17, -18.5],
    up: [-21, -21.5],
    angry: [-13.2, -18.5],
    determined: [-14.5, -18],
    worried: [-19.5, -15.5],
    sly: [-16, -19.5],
  };
  const [yi, yo] = presets[kind] || presets.neutral;
  // ceja izquierda (cerca) y derecha (lejos)
  stroke(ctx, quad(-1.5, yo, 3.5, yo - 2.2, 8.5, yi, 6), 2.8, INK, id + 150, 0.75, 0.25);
  stroke(ctx, quad(11, yi, 15.5, yo - 2, 20, yo + 0.5, 6), 2.5, INK, id + 155, 0.75, 0.25);
}

export function drawMouth(ctx, kind, id, t) {
  const mx = 12.5;
  const my = 11.5;
  const lip = (pts, w = 2.4) => stroke(ctx, pts, w, INK, id + 220, 0.65, 0.25);
  switch (kind) {
    case 'smile':
      lip(quad(mx - 8, my - 1.5, mx - 0.5, my + 5.2, mx + 8.5, my - 2.6, 8));
      lip(quad(mx - 9.5, my - 3, mx - 8.4, my - 1.3, mx - 7, my - 0.3, 3), 1.8);
      break;
    case 'smirk':
      lip(quad(mx - 6, my + 0.5, mx + 1, my + 3.5, mx + 8.5, my - 3.4, 8));
      break;
    case 'frown':
      lip(quad(mx - 7, my + 3, mx, my - 2, mx + 7, my + 3, 8));
      break;
    case 'wavy': {
      const pts = [];
      for (let i = 0; i <= 10; i++) pts.push([mx - 7 + i * 1.4, my + 1 + Math.sin(i * 1.6 + t * 20) * 1.3]);
      lip(pts, 2.1);
      break;
    }
    case 'o':
      shaded(ctx, ell(mx + 1, my + 2, 3.6, 4.6, 0, id + 230), PAL.mouth, null, 2);
      shaded(ctx, ell(mx + 1, my + 4.4, 2.2, 1.4, 0, id + 231), PAL.tongue, null, 0, { noOutline: true });
      break;
    case 'grit': {
      const p = (c, inf) => {
        c.beginPath();
        c.moveTo(mx - 7.5 - inf, my - 0.5 - inf);
        c.quadraticCurveTo(mx + 1, my + 1.2 - inf, mx + 8.5 + inf, my - 2.5 - inf);
        c.quadraticCurveTo(mx + 8 + inf, my + 4 + inf, mx + 1, my + 5.2 + inf);
        c.quadraticCurveTo(mx - 6.5 - inf, my + 4.5 + inf, mx - 7.5 - inf, my - 0.5 - inf);
      };
      shaded(ctx, p, PAL.eye, null, 1.9);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(mx - 6.6, my + 2);
      ctx.quadraticCurveTo(mx + 1, my + 3.4, mx + 8, my + 0.6);
      for (const tx of [mx - 3, mx + 1.2, mx + 5]) {
        ctx.moveTo(tx, my + 0.2);
        ctx.lineTo(tx + 0.2, my + 4.6);
      }
      ctx.stroke();
      break;
    }
    case 'grin':
    case 'open':
    case 'yell': {
      const open = kind === 'grin' ? 5.5 : kind === 'open' ? 8.5 : 10.5;
      const p = (c, inf) => {
        c.beginPath();
        c.moveTo(mx - 8.5 - inf, my - 2 - inf);
        c.quadraticCurveTo(mx, my + 0.6 - inf, mx + 9 + inf, my - 3.2 - inf);
        c.quadraticCurveTo(mx + 6 + inf, my + open + inf, mx, my + open + 0.6 + inf);
        c.quadraticCurveTo(mx - 7 - inf, my + open - 1 + inf, mx - 8.5 - inf, my - 2 - inf);
      };
      shaded(ctx, p, PAL.mouth, null, 2.1);
      ctx.save();
      p(ctx, 0);
      ctx.clip();
      // lengua
      ctx.fillStyle = PAL.tongue;
      ctx.beginPath();
      ctx.ellipse(mx + 1, my + open + 0.5, 6, open * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      // dientes de arriba
      ctx.fillStyle = PAL.eye;
      ctx.beginPath();
      ctx.moveTo(mx - 8, my - 2);
      ctx.quadraticCurveTo(mx, my + 0.6, mx + 9, my - 3.2);
      ctx.lineTo(mx + 8, my + 0.4);
      ctx.quadraticCurveTo(mx, my + 3.2, mx - 7, my + 1.2);
      ctx.fill();
      ctx.restore();
      break;
    }
  }
}

// ---------------------------------------------------------------------------
// Partes del cuerpo
// ---------------------------------------------------------------------------
function torsoPath(ctx, inf) {
  ctx.beginPath();
  ctx.moveTo(0, -31 - inf);
  ctx.bezierCurveTo(9 + inf, -31 - inf, 14.5 + inf, -13, 13.5 + inf, -3);
  ctx.bezierCurveTo(12.5 + inf, 3.5 + inf, -12.5 - inf, 3.5 + inf, -13.5 - inf, -3);
  ctx.bezierCurveTo(-14.5 - inf, -13, -9 - inf, -31 - inf, 0, -31 - inf);
  ctx.closePath();
}

function drawTorso(ctx, id) {
  shaded(ctx, torsoPath, PAL.jacket, PAL.jacketSh, 2.6, { k: 0.5 });
  // brillo de la tela
  ctx.save();
  torsoPath(ctx, 0);
  ctx.clip();
  ctx.fillStyle = PAL.jacketHl;
  ctx.beginPath();
  ctx.ellipse(-5, -20, 3, 7, 0.35, 0, Math.PI * 2);
  ctx.fill();
  // ribete dorado en el bajo
  ctx.strokeStyle = PAL.gold;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-13.5, -2.5);
  ctx.quadraticCurveTo(0, 4.5, 13.5, -2.5);
  ctx.stroke();
  // solapa
  ctx.strokeStyle = 'rgba(29,20,13,0.7)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(2, -29);
  ctx.quadraticCurveTo(7, -18, 5, -2);
  ctx.stroke();
  ctx.restore();
  // cuello blanco
  shaded(ctx, ell(-2, -29, 6, 2.6, -0.15, id + 5), PAL.glove, PAL.gloveSh, 1.4, { k: 0.2 });
  shaded(ctx, ell(7, -29.5, 5, 2.4, 0.2, id + 6), PAL.glove, PAL.gloveSh, 1.4, { k: 0.2 });
  // botones dorados (doble fila)
  for (const [bx, by] of [
    [8.5, -21],
    [9.5, -13],
    [9.6, -5.5],
    [2.5, -20],
    [3, -12.5],
  ]) {
    shaded(ctx, ell(bx, by, 1.9, 1.9, 0, id + bx * 7 + by), PAL.gold, PAL.goldSh, 1, { k: 0.12, hl: (c) => hiDot(c, bx - 0.6, by - 0.6, 0.6, 0.45, 0, 0.9) });
  }
}

function drawLantern(ctx, glow, id, t) {
  // abdomen-farol: dos segmentos y la luz que "respira"
  const rx = 17.5;
  const ry = 13.5;
  const path = ell(0, 0, rx, ry, 0, id, 0.5);
  ctx.fillStyle = INK;
  ctx.save();
  ctx.translate(1, 1.3);
  path(ctx, 2.4);
  ctx.fill();
  ctx.restore();
  path(ctx, 1.5);
  ctx.fill();
  ctx.save();
  path(ctx, 0);
  ctx.clip();
  const core = Math.min(1, 0.35 + glow * 0.6);
  const g = ctx.createRadialGradient(-3, -2, 1, 0, 0, rx * 1.1);
  g.addColorStop(0, mix('#ffe9a0', PAL.lanternHot, core));
  g.addColorStop(0.55, mix('#f4b443', PAL.lantern, core));
  g.addColorStop(1, PAL.lanternSh);
  ctx.fillStyle = g;
  ctx.fillRect(-rx - 3, -ry - 3, rx * 2 + 6, ry * 2 + 6);
  // segmentos
  ctx.strokeStyle = 'rgba(150,70,15,0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(-rx * 0.95, 0, rx * 0.5, ry * 1.3, 0, -1.2, 1.2);
  ctx.moveTo(rx * 0.05 + rx * 0.5 * Math.cos(-1.25), ry * 1.3 * Math.sin(-1.25));
  ctx.ellipse(rx * 0.05, 0, rx * 0.5, ry * 1.3, 0, -1.25, 1.25);
  ctx.stroke();
  ctx.restore();
  hiDot(ctx, -4, -7.5, 6, 2.4, -0.2, 0.75);
  hiDot(ctx, 5, -8.5, 1.6, 1.1, 0, 0.8);
}

function drawWing(ctx, x, y, ang, len, id, flap) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.scale(1, 0.55 + 0.45 * Math.abs(Math.cos(flap)));
  ctx.fillStyle = PAL.wing;
  ctx.strokeStyle = PAL.wingLine;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(len * 0.25, -len * 0.42, len * 0.95, -len * 0.32, len, 0);
  ctx.bezierCurveTo(len * 0.9, len * 0.24, len * 0.3, len * 0.2, 0, 0);
  ctx.fill();
  ctx.stroke();
  // venas
  ctx.strokeStyle = 'rgba(29,20,13,0.35)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(1, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.12, len * 0.92, -len * 0.04);
  ctx.moveTo(len * 0.3, -len * 0.06);
  ctx.lineTo(len * 0.55, -len * 0.26);
  ctx.moveTo(len * 0.55, -len * 0.1);
  ctx.lineTo(len * 0.8, -len * 0.22);
  ctx.stroke();
  hiDot(ctx, len * 0.55, -len * 0.18, len * 0.16, len * 0.05, -0.15, 0.55);
  ctx.restore();
}

function drawCap(ctx, lift, tilt, id) {
  // gorrita de acomodador de cine (pillbox) con barbuquejo dorado
  ctx.save();
  ctx.translate(-4, -19 - lift);
  ctx.rotate(-0.32 + tilt);
  const side = (c, inf) => {
    c.beginPath();
    c.moveTo(-11 - inf, -9 - inf);
    c.lineTo(11 + inf, -9 - inf);
    c.lineTo(12 + inf, 2 + inf);
    c.quadraticCurveTo(0, 5.5 + inf, -12 - inf, 2 + inf);
    c.closePath();
  };
  shaded(ctx, side, PAL.jacket, PAL.jacketSh, 2.3, { k: 0.35 });
  // banda dorada
  ctx.save();
  side(ctx, 0);
  ctx.clip();
  ctx.fillStyle = PAL.gold;
  ctx.beginPath();
  ctx.moveTo(-13, -2.5);
  ctx.quadraticCurveTo(0, 1, 13, -2.5);
  ctx.lineTo(13, 1.5);
  ctx.quadraticCurveTo(0, 5, -13, 1.5);
  ctx.fill();
  ctx.restore();
  // tapa
  shaded(ctx, ell(0, -9, 11.4, 3.6, 0, id + 2), PAL.jacketHl, PAL.jacket, 2, { k: 0.2 });
  // botón
  shaded(ctx, ell(0, -11, 2.3, 1.6, 0, id + 3), PAL.gold, PAL.goldSh, 1.2, { k: 0.1 });
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Personaje completo
// ---------------------------------------------------------------------------
// p: pose (ver chispa_anim.js). o: { glow, t, id, white, ghost }
export function drawChispa(ctx, p, o = {}) {
  const t = o.t || 0;
  const glow = Math.max(0, p.glow ?? o.glow ?? 0.5);
  const id = o.id || 1;
  ctx.save();
  // squash & stretch desde los pies
  ctx.scale(p.sx, p.sy);

  const hipX = p.hipX;
  const hipY = -26 + p.hipY;
  const lean = p.lean;
  const cl = Math.cos(lean);
  const sl = Math.sin(lean);
  const rot = (x, y) => [hipX + x * cl - y * sl, hipY + x * sl + y * cl];

  // halo cálido del farol (aditivo)
  const lc = rot(-16, -5);
  const haloR = 46 + glow * 46;
  const hk = o.halo ?? 1;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const hg = ctx.createRadialGradient(lc[0], lc[1], 2, lc[0], lc[1], haloR);
  hg.addColorStop(0, `rgba(255,214,110,${(0.22 + glow * 0.32) * hk})`);
  hg.addColorStop(0.5, `rgba(255,190,80,${(0.08 + glow * 0.12) * hk})`);
  hg.addColorStop(1, 'rgba(255,190,80,0)');
  ctx.fillStyle = hg;
  ctx.fillRect(lc[0] - haloR, lc[1] - haloR, haloR * 2, haloR * 2);
  ctx.restore();

  // ---- capa trasera: ala, brazo y pierna de atrás ----
  const shB = rot(-3.5, -25);
  const shF = rot(4.5, -24);
  const wingRoot = rot(-6, -25);
  drawWing(ctx, wingRoot[0], wingRoot[1], -2.35 + lean - p.wing * 0.35, 30, id + 900, p.wing * 3);

  const hB = rot(p.bArmX, p.bArmY);
  hoseLimb(ctx, shB[0], shB[1], hB[0], hB[1], p.bArmBend, 4.6, id + 10);
  drawGlove(ctx, hB[0], hB[1], p.bGloveAng + lean, p.bGlove, 0.9, p.bGloveFlip || 1, id + 20);

  const hipB = rot(-4, 0);
  const hipF = rot(4, 0);
  legSmear(ctx, p, 'b');
  hoseLimb(ctx, hipB[0], hipB[1], p.bLegX, p.bLegY - 5, p.bLegBend, 5, id + 30);
  drawBoot(ctx, p.bLegX, p.bLegY - 5, p.bFootAng, 0.92, id + 40);

  // ---- farol ----
  ctx.save();
  ctx.translate(lc[0], lc[1]);
  ctx.rotate(-0.45 + lean + p.lanternRot);
  drawLantern(ctx, glow, id + 60, t);
  ctx.restore();

  // ---- pierna delantera ----
  legSmear(ctx, p, 'f');
  hoseLimb(ctx, hipF[0], hipF[1], p.fLegX, p.fLegY - 5, p.fLegBend, 5, id + 70);
  drawBoot(ctx, p.fLegX, p.fLegY - 5, p.fFootAng, 1, id + 80);

  // ---- torso (chaqueta de acomodador) ----
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(lean);
  drawTorso(ctx, id + 100);
  ctx.restore();

  // ala delantera
  drawWing(ctx, wingRoot[0] + 2, wingRoot[1] + 1, -2.0 + lean - p.wing * 0.5, 34, id + 910, p.wing * 3 + 0.6);

  // ---- cabeza ----
  const hc = rot(2.5 + p.headX, -45 + p.headY);
  ctx.save();
  ctx.translate(hc[0], hc[1]);
  ctx.rotate(lean * 0.6 + p.headTilt);
  ctx.scale(p.headSx || 1, p.headSy || 1);
  drawHead(ctx, p.face, { id: id + 300, ant: [p.antX, p.antY], glow, t });
  drawCap(ctx, p.hatLift, p.hatTilt, id + 400);
  ctx.restore();

  // ---- brazo delantero ----
  const hF = rot(p.fArmX, p.fArmY);
  hoseLimb(ctx, shF[0], shF[1], hF[0], hF[1], p.fArmBend, 4.8, id + 500);
  drawGlove(ctx, hF[0], hF[1], p.fGloveAng + lean, p.fGlove, 1, p.fGloveFlip || 1, id + 510);
  if (p.muzzle > 0) {
    // destello del disparo en la punta del dedo
    const a = p.fGloveAng + lean;
    const mx = hF[0] + Math.cos(a) * 24;
    const my = hF[1] + Math.sin(a) * 24;
    muzzleStar(ctx, mx, my, 7 + p.muzzle * 6, a, id + 520);
  }

  ctx.restore();
}

function muzzleStar(ctx, x, y, r, a, id) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const an = a + (i / 10) * Math.PI * 2;
    const rr = i % 2 ? r * 0.4 : r * (i === 0 ? 1.4 : 0.9 + 0.2 * jit(id + i));
    pts.push([x + Math.cos(an) * rr, y + Math.sin(an) * rr]);
  }
  ctx.fillStyle = INK;
  ctx.beginPath();
  pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
  ctx.closePath();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = PAL.lanternHot;
  ctx.fill();
}

// líneas de "smear" detrás de las botas cuando la pierna va rápida
export function legSmear(ctx, p, which) {
  const s = which === 'f' ? p.fSmear : p.bSmear;
  if (!s) return;
  const x = which === 'f' ? p.fLegX : p.bLegX;
  const y = (which === 'f' ? p.fLegY : p.bLegY) - 2;
  ctx.save();
  ctx.strokeStyle = 'rgba(29,20,13,0.45)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const yy = y - 1 + i * 3.4;
    ctx.moveTo(x - 6 - s * 4, yy);
    ctx.lineTo(x - 6 - s * (14 + i * 4), yy + s * 1.5);
  }
  ctx.stroke();
  // pierna fantasma (multiplicación del dibujo)
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(x - s * 9, y + 2, 9, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Silueta fantasma para dash y Fogonazo
export function drawGhost(ctx, p, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.scale(p.sx, p.sy);
  ctx.fillStyle = color;
  const hipY = -26 + p.hipY;
  ctx.beginPath();
  ctx.ellipse(p.hipX + 2, hipY - 15, 15, 17, p.lean, 0, Math.PI * 2);
  ctx.ellipse(p.hipX - 14, hipY - 5, 18, 13, p.lean - 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(p.hipX + 2.5 + Math.sin(p.lean) * 45, hipY - 45, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function mix(a, b, k) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - k) + ((pb >> 16) & 255) * k);
  const g = Math.round(((pa >> 8) & 255) * (1 - k) + ((pb >> 8) & 255) * k);
  const bl = Math.round((pa & 255) * (1 - k) + (pb & 255) * k);
  return `rgb(${r},${g},${bl})`;
}
