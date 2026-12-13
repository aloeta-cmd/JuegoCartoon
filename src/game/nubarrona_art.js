// Doña Nubarrona — nube de tormenta presumida: sombrerito con velo, collar de perlas,
// pestañas, labios pintados y lunar. Tinta variable, 2 tonos y brillos.
import { stroke, quad, jit, INK, t24 } from '../engine/ink.js';
import { shaded, ell, hiDot, hoseLimb, drawGlove, drawEye } from './chispa_art.js';

export const NPAL = {
  cloud: '#aebdcf',
  cloudSh: '#7f90a8',
  cloudHl: '#e4ecf4',
  dark: '#7b879e',
  darkSh: '#525d75',
  darkHl: '#a9b4c6',
  belly: 'rgba(58,62,92,0.35)',
  lips: '#c3343a',
  lipsSh: '#86202a',
  mouth: '#55141a',
  tongue: '#e26b66',
  hat: '#7a4b92',
  hatSh: '#4f2d63',
  hatHl: '#a27ab6',
  flower: '#f3a9b8',
  flowerSh: '#c8728a',
  pearl: '#f7f1e4',
  pearlSh: '#c9bfae',
  glove: '#fdf8ec',
  gloveSh: '#c8c4cf',
};

export const LUMPS = [
  [-92, 14, 52],
  [-52, -30, 60],
  [10, -50, 66],
  [72, -26, 58],
  [104, 22, 44],
  [52, 42, 54],
  [-22, 46, 58],
  [0, 6, 72],
];

function lumpsPath(ctx, inf, lumps, br, id) {
  ctx.beginPath();
  for (const [i, l] of lumps.entries()) {
    const r = l[2] * br + inf;
    ctx.moveTo(l[0] + r, l[1]);
    blobSub(ctx, l[0], l[1], r, r * 0.96, id + i * 7);
  }
}

// subtrayecto elíptico tembloroso (sin beginPath)
function blobSub(ctx, x, y, rx, ry, id) {
  const n = 22;
  for (let i = 0; i <= n; i++) {
    const a = ((i % n) / n) * Math.PI * 2;
    const k = 1 + jit(id + (i % n) * 17) * 0.012;
    const X = x + Math.cos(a) * rx * k;
    const Y = y + Math.sin(a) * ry * k;
    if (i === 0) ctx.moveTo(X, Y);
    else ctx.lineTo(X, Y);
  }
  ctx.closePath();
}

// o: { t, mood, mouth (0..1), arms, dark, hit, hat, bow, look, id, squeeze, puff }
// mood: smug | blow | angry | shout | wince | ko
export function drawNubarrona(ctx, x, y, s, o) {
  const t = t24(o.t || 0);
  const id = o.id || 1;
  const dark = !!o.dark;
  const base = dark ? NPAL.dark : NPAL.cloud;
  const sh = dark ? NPAL.darkSh : NPAL.cloudSh;
  const hl = dark ? NPAL.darkHl : NPAL.cloudHl;
  ctx.save();
  ctx.translate(x, y);
  const sq = (o.squeeze || 0) * Math.sin(t * 30) * 0.05;
  const puff = o.puff || 0;
  ctx.scale(s * (1 + sq + puff * 0.2), s * (1 - sq + puff * 0.2));
  const br = 1 + Math.sin(t * 2.4) * 0.02;

  drawArms(ctx, t, o, false, id);

  // ---- silueta: tinta gruesa abajo-derecha ----
  ctx.fillStyle = INK;
  ctx.save();
  ctx.translate(3.5, 4.5);
  lumpsPath(ctx, 6, LUMPS, br, id);
  ctx.fill();
  ctx.restore();
  lumpsPath(ctx, 3.5, LUMPS, br, id);
  ctx.fill();

  // ---- relleno a 2 tonos ----
  ctx.save();
  lumpsPath(ctx, 0, LUMPS, br, id);
  ctx.fillStyle = sh;
  ctx.fill();
  ctx.clip();
  // cada bulto iluminado desde arriba-izquierda: quedan medias lunas de sombra entre bultos
  ctx.fillStyle = base;
  for (const [i, l] of LUMPS.entries()) {
    ctx.beginPath();
    blobSub(ctx, l[0] - l[2] * 0.12, l[1] - l[2] * 0.16, l[2] * br * 0.9, l[2] * br * 0.86, id + i * 7 + 2);
    ctx.fill();
  }
  // vientre de lluvia
  ctx.fillStyle = dark ? 'rgba(40,44,70,0.45)' : NPAL.belly;
  ctx.beginPath();
  ctx.ellipse(0, 92, 170, 46, 0, 0, Math.PI * 2);
  ctx.fill();
  // brillos
  ctx.fillStyle = hl;
  for (const l of LUMPS) {
    if (l[1] > 10) continue;
    ctx.beginPath();
    ctx.ellipse(l[0] - l[2] * 0.36, l[1] - l[2] * 0.5, l[2] * 0.34, l[2] * 0.15, -0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // rizos de tinta en los bultos de los lados (lejos de la cara)
  stroke(ctx, quad(-118, 34, -104, 54, -80, 52, 8), 3, 'rgba(29,20,13,0.7)', id + 50, 0.9, 0.2);
  stroke(ctx, quad(-84, -46, -96, -26, -88, -8, 8), 2.6, 'rgba(29,20,13,0.6)', id + 51, 0.9, 0.2);
  stroke(ctx, quad(122, 30, 112, 52, 88, 56, 8), 3, 'rgba(29,20,13,0.7)', id + 52, 0.9, 0.2);
  stroke(ctx, quad(30, 80, 52, 92, 76, 84, 8), 2.6, 'rgba(29,20,13,0.6)', id + 53, 0.9, 0.2);
  if (o.hit > 0.5) {
    ctx.save();
    lumpsPath(ctx, 0, LUMPS, br, id);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fill();
    ctx.restore();
  }

  drawFace(ctx, t, o, id, base);

  if (o.hat) drawHat(ctx, t, id);
  if (o.bow) {
    shaded(ctx, ell(-20, -96, 15, 9, 0.4, id + 650), NPAL.lips, NPAL.lipsSh, 3, { k: 0.4 });
    shaded(ctx, ell(10, -98, 15, 9, -0.4, id + 651), NPAL.lips, NPAL.lipsSh, 3, { k: 0.4 });
    shaded(ctx, ell(-5, -97, 6.5, 6.5, 0, id + 652), NPAL.lipsSh, null, 2.5, { hl: (c) => hiDot(c, -7, -99, 2, 1.2) });
  }

  drawArms(ctx, t, o, true, id);
  ctx.restore();
}

function drawFace(ctx, t, o, id, base) {
  const mood = o.mood || 'smug';
  const look = o.look || [0, 0];
  const blink = o.t % 4.2 < 0.1 && mood !== 'ko';
  const ey = -6;
  let eyes = blink ? 'closed' : 'open';
  if (mood === 'angry') eyes = 'half';
  if (mood === 'shout') eyes = 'wide';
  if (mood === 'wince') eyes = 'closed';
  if (mood === 'ko') eyes = 'spiral';
  if (mood === 'blow') eyes = blink ? 'closed' : 'open';

  // coloretes (más grandes si sopla)
  const blowK = mood === 'blow' ? 1 : 0;
  ctx.fillStyle = 'rgba(222,104,110,0.45)';
  ctx.beginPath();
  ctx.ellipse(-56 - blowK * 6, 26, 15 + blowK * 6, 9 + blowK * 4, 0, 0, Math.PI * 2);
  ctx.ellipse(54 + blowK * 6, 26, 15 + blowK * 6, 9 + blowK * 4, 0, 0, Math.PI * 2);
  ctx.fill();
  if (blowK) {
    // mofletes hinchados
    for (const sx of [-1, 1]) {
      const pts = [];
      for (let k = 0; k <= 8; k++) {
        const a = -1.2 + (k / 8) * 2.4;
        pts.push([sx * (44 + Math.cos(a) * 20), 28 + Math.sin(a) * 18]);
      }
      stroke(ctx, pts, 2.6, 'rgba(29,20,13,0.75)', id + 70 + sx, 0.9, 0.2);
    }
  }

  drawEye(ctx, -30, ey, 16, 23, eyes, look, id + 300, -1, t, base, 3);
  drawEye(ctx, 26, ey, 15, 22, eyes, look, id + 310, 1, t, base, 3);

  // pestañas rizadas (por fuera)
  if (eyes !== 'spiral') {
    for (const [ex, side] of [
      [-30, -1],
      [26, 1],
    ]) {
      for (let k = 0; k < 3; k++) {
        const bx = ex + side * (6 + k * 5);
        const by = ey - 20 + k * 4;
        stroke(ctx, quad(bx, by, bx + side * 6, by - 8, bx + side * 12, by - 6 + k * 2, 5), 3, INK, id + 330 + k + side * 9, 0.8, 0.2);
      }
    }
  }

  // cejas finas de dama
  const angry = mood === 'angry' || mood === 'shout';
  const up = mood === 'wince' || mood === 'ko';
  const browY = (inner, outer) => [inner, outer];
  const [bi, bo] = angry ? browY(-30, -42) : up ? browY(-46, -38) : browY(-44, -46);
  stroke(ctx, quad(-50, ey + bo, -32, ey - 52 + (angry ? 6 : 0), -12, ey + bi), 4.6, INK, id + 400, 0.8, 0.2);
  stroke(ctx, quad(8, ey + bi, 26, ey - 52 + (angry ? 6 : 0), 44, ey + bo), 4.6, INK, id + 410, 0.8, 0.2);

  // lunar
  shaded(ctx, ell(22, 40, 2.6, 2.6, 0, id + 420), INK, null, 0, { noOutline: true });

  // boca
  const mx = -4;
  const my = 40;
  const open = Math.max(o.mouth || 0, mood === 'shout' ? 1 : mood === 'ko' ? 0.5 : 0);
  if (mood === 'blow' && open < 0.5) {
    // labios fruncidos soplando
    shaded(ctx, ell(mx, my + 2, 10, 9, 0, id + 500), NPAL.lips, NPAL.lipsSh, 3, { k: 0.4 });
    shaded(ctx, ell(mx, my + 2, 4, 4.5, 0, id + 501), NPAL.mouth, null, 1.5);
    hiDot(ctx, mx - 4, my - 3, 3, 1.6, -0.3, 0.7);
  } else if (open > 0.15 || mood === 'shout') {
    const h = 8 + open * 18;
    const p = (c, inf) => {
      c.beginPath();
      c.moveTo(mx - 26 - inf, my - 4);
      c.quadraticCurveTo(mx, my - 10 - inf, mx + 26 + inf, my - 4);
      c.quadraticCurveTo(mx + 18 + inf, my + h + inf, mx, my + h + 2 + inf);
      c.quadraticCurveTo(mx - 18 - inf, my + h + inf, mx - 26 - inf, my - 4);
    };
    // labios
    shaded(ctx, (c, inf) => p(c, inf + 4), NPAL.lips, NPAL.lipsSh, 3, { k: 0.3 });
    shaded(ctx, p, NPAL.mouth, null, 0, { noOutline: true });
    ctx.save();
    p(ctx, 0);
    ctx.clip();
    ctx.fillStyle = NPAL.tongue;
    ctx.beginPath();
    ctx.ellipse(mx + 2, my + h + 2, 14, h * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    if (mood === 'angry' || mood === 'shout') {
      ctx.fillStyle = '#fffaf0';
      ctx.fillRect(mx - 24, my - 10, 48, 7);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath();
        ctx.moveTo(mx + k * 8, my - 10);
        ctx.lineTo(mx + k * 8, my - 3);
        ctx.stroke();
      }
    }
    ctx.restore();
  } else if (mood === 'angry') {
    // dientes apretados
    const p = (c, inf) => {
      c.beginPath();
      c.moveTo(mx - 24 - inf, my - inf);
      c.quadraticCurveTo(mx, my - 6 - inf, mx + 24 + inf, my - inf);
      c.quadraticCurveTo(mx, my + 14 + inf, mx - 24 - inf, my - inf);
    };
    shaded(ctx, (c, inf) => p(c, inf + 4), NPAL.lips, NPAL.lipsSh, 3, { k: 0.3 });
    shaded(ctx, p, '#fffaf0', '#d9d2c4', 0, { noOutline: true });
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(mx - 22, my + 2);
    ctx.quadraticCurveTo(mx, my + 5, mx + 22, my + 2);
    for (let k = -2; k <= 2; k++) {
      ctx.moveTo(mx + k * 8, my - 3);
      ctx.lineTo(mx + k * 8, my + 9);
    }
    ctx.stroke();
  } else {
    // sonrisa presumida con labios pintados
    const p = (c, inf) => {
      c.beginPath();
      c.moveTo(mx - 22 - inf, my - 2);
      c.quadraticCurveTo(mx - 8, my - 9 - inf, mx, my - 5 - inf);
      c.quadraticCurveTo(mx + 8, my - 9 - inf, mx + 24 + inf, my - 5);
      c.quadraticCurveTo(mx + 4, my + 12 + inf, mx - 22 - inf, my - 2);
    };
    shaded(ctx, p, NPAL.lips, NPAL.lipsSh, 2.6, { k: 0.3, hl: (c) => hiDot(c, mx - 6, my - 4, 5, 1.6, -0.1, 0.6) });
    stroke(ctx, quad(mx - 20, my - 1, mx, my + 2, mx + 22, my - 4, 6), 2, INK, id + 520, 0.7, 0.2);
  }

  // collar de perlas bajo la barbilla
  for (let k = -5; k <= 5; k++) {
    const px = k * 13;
    const py = 78 + Math.abs(k) * k * 0 + k * k * -0.5;
    shaded(ctx, ell(px, py, 5.4, 5.4, 0, id + 560 + k), NPAL.pearl, NPAL.pearlSh, 1.6, { k: 0.15, hl: (c) => hiDot(c, px - 1.8, py - 1.8, 1.5, 1, 0, 0.95) });
  }
}

function drawHat(ctx, t, id) {
  ctx.save();
  ctx.translate(-34, -100);
  ctx.rotate(-0.26 + Math.sin(t * 2.6) * 0.04);
  // ala
  shaded(ctx, ell(0, 10, 44, 10, 0, id + 600), NPAL.hat, NPAL.hatSh, 3.4, { k: 0.4 });
  // copa
  const crown = (c, inf) => {
    c.beginPath();
    c.moveTo(-26 - inf, 8);
    c.quadraticCurveTo(-28 - inf, -22 - inf, 0, -24 - inf);
    c.quadraticCurveTo(28 + inf, -22 - inf, 26 + inf, 8);
    c.quadraticCurveTo(0, 14 + inf, -26 - inf, 8);
  };
  shaded(ctx, crown, NPAL.hat, NPAL.hatSh, 3.2, { k: 0.5, hl: (c) => hiDot(c, -10, -14, 8, 3, -0.3, 0.45) });
  // cinta
  ctx.save();
  crown(ctx, 0);
  ctx.clip();
  ctx.fillStyle = '#c3343a';
  ctx.fillRect(-30, -2, 60, 8);
  ctx.restore();
  // velo de redecilla
  ctx.save();
  ctx.strokeStyle = 'rgba(29,20,13,0.45)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(30, 6);
  ctx.quadraticCurveTo(58, 26, 44, 58);
  ctx.lineTo(18, 40);
  ctx.closePath();
  ctx.clip();
  for (let k = -60; k < 80; k += 6) {
    ctx.beginPath();
    ctx.moveTo(k, -10);
    ctx.lineTo(k + 60, 70);
    ctx.moveTo(k + 60, -10);
    ctx.lineTo(k, 70);
    ctx.stroke();
  }
  ctx.restore();
  // pluma
  stroke(ctx, quad(-18, -18, -44, -58, -14, -74, 10), 9, INK, id + 640, 0.85, 0.3);
  stroke(ctx, quad(-18, -18, -43, -57, -15, -72, 10), 6, '#eef1f6', id + 641, 0.9, 0.3);
  // flor
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + t * 0.8;
    shaded(ctx, ell(24 + Math.cos(a) * 8, -12 + Math.sin(a) * 8, 6.4, 6.4, 0, id + 620 + k), NPAL.flower, NPAL.flowerSh, 2, { k: 0.25 });
  }
  shaded(ctx, ell(24, -12, 4.6, 4.6, 0, id + 630), '#ebbd52', '#a87a24', 2, { k: 0.15 });
  ctx.restore();
}

function drawArms(ctx, t, o, front, id) {
  const side = front ? 1 : -1;
  const sx = side * 112;
  const sy = 22;
  let hx,
    hy,
    ang,
    kind = 'open';
  switch (o.arms) {
    case 'up':
      hx = side * 150 + Math.sin(t * 20) * 6;
      hy = -96;
      ang = -Math.PI / 2 + side * 0.3;
      break;
    case 'blow':
      hx = side * 74;
      hy = 70;
      ang = side > 0 ? Math.PI * 0.85 : Math.PI * 0.15;
      kind = 'fist';
      break;
    case 'wring':
      hx = side * 44 + Math.sin(t * 25) * 10 * side;
      hy = 108;
      ang = Math.PI / 2;
      kind = 'grab';
      break;
    case 'flap':
      hx = side * 152;
      hy = 10 + Math.sin(t * 14 + side) * 26;
      ang = side > 0 ? 0 : Math.PI;
      break;
    default:
      // en jarras
      hx = side * 132;
      hy = 66 + Math.sin(t * 3 + side) * 5;
      ang = side > 0 ? 2.4 : 0.74;
      kind = 'fist';
  }
  if (o.mood === 'ko') {
    hx = side * 160;
    hy = 76 + Math.sin(t * 20) * 10;
    ang = Math.PI / 2;
    kind = 'open';
  }
  hoseLimb(ctx, sx, sy, hx, hy, side * 24, 9, id + (front ? 700 : 710));
  drawGlove(ctx, hx, hy, ang, kind, 1.9, side > 0 ? 1 : -1, id + (front ? 720 : 730));
}
