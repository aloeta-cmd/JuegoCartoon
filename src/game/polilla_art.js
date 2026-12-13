// Madame Polilla: diva del cine mudo que se come la luz de los proyectores.
// Antifaz de mascarada (su dibujo natural de polilla), antenas de pluma como tiara,
// cuello de piel, cuatro brazos de manguera con guantes de ópera, impertinentes y abanico,
// y ocelos en las alas con forma de bobina de película.
import { INK, t24, stroke, quad } from '../engine/ink.js';
import { shaded, ell, hiDot, hoseLimb, drawGlove, drawEye } from './chispa_art.js';

export const PPAL = {
  body: '#6b3a6e',
  bodySh: '#43204a',
  bodyHl: '#9a63a0',
  wing: '#cdb3d6',
  wingSh: '#9a7aa8',
  wingEdge: '#7b5a8c',
  rose: '#d79aa8',
  fur: '#f6ecd8',
  furSh: '#d8c7a8',
  mask: '#2a1a33',
  gold: '#f1c443',
  goldSh: '#b5841e',
  glove: '#8b4fa0',
  gloveSh: '#5a2c6a',
  lips: '#7a1f4a',
  face: '#e8cfe0',
  faceSh: '#c7a3bd',
};

/**
 * o: {t, mood ('diva'|'angry'|'sing'|'hurt'|'ko'|'hungry'), flap (0..1), glow (0..1 ocelos),
 *     arms ('pose'|'conduct'|'reach'|'clasp'|'faint'), torn, look:[x,y], id, mouth}
 * Origen: el tórax. Mira hacia la izquierda (x negativa) por defecto.
 */
export function drawPolilla(ctx, x, y, s, o = {}) {
  const t = t24(o.t || 0);
  const id = o.id || 1;
  const flap = o.flap != null ? o.flap : 0.5 + 0.5 * Math.sin(t * 5);
  const mood = o.mood || 'diva';
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const bob = Math.sin(t * 2.4) * 3;
  ctx.translate(0, bob);

  // ---- alas (detrás) ----
  drawWings(ctx, flap, o.glow || 0, o.torn, id, t);

  // ---- abdomen peludo y rayado ----
  shaded(ctx, ell(4, 70, 34, 52, 0.08, id + 20), PPAL.body, PPAL.bodySh, 4, {
    k: 1,
    hl: (c) => {
      c.save();
      ell(4, 70, 34, 52, 0.08, id + 20)(c, 0);
      c.clip();
      c.strokeStyle = PPAL.bodySh;
      c.lineWidth = 7;
      for (const yy of [48, 72, 96]) {
        c.beginPath();
        c.moveTo(-40, yy);
        c.quadraticCurveTo(4, yy + 12, 44, yy - 4);
        c.stroke();
      }
      c.restore();
      hiDot(c, -12, 44, 10, 5, -0.4, 0.2);
    },
  });
  // brazos traseros
  const arms = o.arms || 'pose';
  drawArmPair(ctx, arms, 'back', id, t);
  // ---- tórax ----
  shaded(ctx, ell(0, 4, 40, 34, 0, id + 21), PPAL.body, PPAL.bodySh, 4, { k: 0.8, hl: (c) => hiDot(c, -14, -8, 12, 6, -0.4, 0.22) });
  // ---- cuello de piel (boa) ----
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.05 + (i / 8) * 0.9);
    const fx = Math.cos(a) * 40;
    const fy = -18 + Math.sin(a) * 10;
    shaded(ctx, ell(fx, fy, 13, 11, a, id + 30 + i), PPAL.fur, PPAL.furSh, 2.4, { k: 0.4 });
  }
  // ---- cabeza ----
  drawHead(ctx, mood, o, id, t);
  // brazos delanteros
  drawArmPair(ctx, arms, 'front', id, t);
  ctx.restore();
}

function drawWings(ctx, flap, glow, torn, id, t) {
  const up = -0.5 + flap * 0.7;
  for (const side of [1, -1]) {
    // ala superior
    ctx.save();
    ctx.translate(side * 24, -6);
    ctx.rotate(side * (up - 0.15));
    ctx.scale(side, 1);
    const big = (c, inf) => {
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(30, -70 - inf, 120 + inf, -120 - inf, 170 + inf, -86 - inf);
      if (torn && side === 1) {
        c.lineTo(150, -60);
        c.lineTo(168, -44);
        c.lineTo(140, -30);
      }
      c.bezierCurveTo(190 + inf, -30, 120, 10 + inf, 20, 18 + inf);
      c.closePath();
    };
    shaded(ctx, big, PPAL.wing, PPAL.wingSh, 3.4, {
      k: 1.4,
      hl: (c) => {
        // borde festoneado y venas
        c.save();
        big(c, 0);
        c.clip();
        c.strokeStyle = PPAL.wingEdge;
        c.lineWidth = 9;
        big(c, 0);
        c.stroke();
        c.strokeStyle = 'rgba(90,60,110,0.45)';
        c.lineWidth = 1.6;
        for (const [ex, ey] of [
          [150, -90],
          [170, -40],
          [110, -100],
          [90, 10],
        ]) {
          c.beginPath();
          c.moveTo(8, 4);
          c.quadraticCurveTo(ex * 0.5, ey * 0.3, ex, ey);
          c.stroke();
        }
        c.restore();
        drawReelSpot(c, 104, -50, 26, glow, id + 2, t);
      },
    });
    ctx.restore();
    // ala inferior
    ctx.save();
    ctx.translate(side * 20, 18);
    ctx.rotate(side * (up * 0.5 + 0.35));
    ctx.scale(side, 1);
    const small = (c, inf) => {
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(60, -10 - inf, 120 + inf, 30, 100 + inf, 80 + inf);
      c.bezierCurveTo(80, 100 + inf, 30, 70, 0, 26 + inf);
      c.closePath();
    };
    shaded(ctx, small, PPAL.rose, '#a8707e', 3, { k: 1, hl: (c) => drawReelSpot(c, 70, 46, 15, glow, id + 3, t) });
    ctx.restore();
  }
}

// ocelo con forma de bobina de cine; con glow se ilumina como un proyector
function drawReelSpot(ctx, x, y, r, glow, id, t) {
  if (glow > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `rgba(255,236,170,${0.45 * glow})`;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  shaded(ctx, ell(x, y, r, r, 0, id), glow > 0.5 ? '#fff3c4' : PPAL.gold, PPAL.goldSh, 2.4, { k: 0.4 });
  ctx.fillStyle = PPAL.mask;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
  ctx.fill();
  // agujeros de la bobina, girando
  ctx.fillStyle = glow > 0.5 ? '#fff3c4' : PPAL.wing;
  for (let i = 0; i < 5; i++) {
    const a = t * 1.5 + (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 0.36, y + Math.sin(a) * r * 0.36, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PPAL.gold;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.12, 0, Math.PI * 2);
  ctx.fill();
}

function drawHead(ctx, mood, o, id, t) {
  const hx = -4;
  const hy = -62;
  // antenas de pluma (tiara)
  for (const side of [-1, 1]) {
    const bx = hx + side * 14;
    const by = hy - 40;
    const tipx = hx + side * 60;
    const tipy = hy - 120 + Math.sin(t * 3 + side) * 4;
    stroke(ctx, quad(bx, by, hx + side * 20, hy - 100, tipx, tipy, 10), 3.4, INK, id + 40 + side, 0.85, 0.3);
    // plumitas
    for (let i = 1; i < 8; i++) {
      const u = i / 8;
      const px = (1 - u) * (1 - u) * bx + 2 * (1 - u) * u * (hx + side * 20) + u * u * tipx;
      const py = (1 - u) * (1 - u) * by + 2 * (1 - u) * u * (hy - 100) + u * u * tipy;
      const l = 14 * Math.sin(u * Math.PI) + 4;
      ctx.strokeStyle = PPAL.wingEdge;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + side * l, py + l * 0.4);
      ctx.moveTo(px, py);
      ctx.lineTo(px - side * l * 0.6, py - l * 0.7);
      ctx.stroke();
    }
  }
  // cabeza peluda
  shaded(ctx, ell(hx, hy, 44, 40, 0, id + 50), PPAL.face, PPAL.faceSh, 4, { k: 0.8, hl: (c) => hiDot(c, hx - 18, hy - 20, 10, 5, -0.4, 0.5) });
  // flequillo de pelusa
  for (let i = 0; i < 6; i++) shaded(ctx, ell(hx - 30 + i * 12, hy - 34 - Math.sin((i / 5) * Math.PI) * 5, 9, 7, 0, id + 60 + i), PPAL.face, PPAL.faceSh, 2, { k: 0.3 });
  // tiara
  shaded(
    ctx,
    (c, inf) => {
      c.beginPath();
      c.moveTo(hx - 22 - inf, hy - 36);
      c.lineTo(hx - 12, hy - 50 - inf);
      c.lineTo(hx - 4, hy - 42);
      c.lineTo(hx, hy - 60 - inf);
      c.lineTo(hx + 4, hy - 42);
      c.lineTo(hx + 12, hy - 50 - inf);
      c.lineTo(hx + 22 + inf, hy - 36);
      c.closePath();
    },
    PPAL.gold,
    PPAL.goldSh,
    2.4,
    { k: 0.3 }
  );
  ctx.fillStyle = '#9fe3f0';
  ctx.beginPath();
  ctx.arc(hx, hy - 50, 4, 0, Math.PI * 2);
  ctx.fill();

  // antifaz de mascarada
  shaded(
    ctx,
    (c, inf) => {
      c.beginPath();
      c.moveTo(hx - 44 - inf, hy - 14);
      c.quadraticCurveTo(hx - 26, hy - 30 - inf, hx - 4, hy - 16);
      c.quadraticCurveTo(hx + 18, hy - 30 - inf, hx + 40 + inf, hy - 16);
      c.quadraticCurveTo(hx + 34, hy + 10 + inf, hx + 14, hy + 6);
      c.quadraticCurveTo(hx - 4, hy - 2, hx - 22, hy + 8 + inf);
      c.quadraticCurveTo(hx - 42, hy + 8, hx - 44 - inf, hy - 14);
      c.closePath();
    },
    PPAL.mask,
    null,
    2
  );
  // brillitos del antifaz
  ctx.fillStyle = PPAL.gold;
  for (const [sx, sy] of [
    [-38, -12],
    [32, -14],
    [-4, -12],
  ]) {
    ctx.beginPath();
    ctx.arc(hx + sx, hy + sy, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  // ojos
  const look = o.look || [-1, 0.2];
  const ek = mood === 'ko' ? 'spiral' : mood === 'hurt' ? 'x' : mood === 'sing' ? 'closed' : mood === 'angry' || mood === 'hungry' ? 'half' : 'sly';
  drawEye(ctx, hx - 20, hy - 6, 11, 15, ek, look, id + 70, -1, t, PPAL.mask, 2.4);
  drawEye(ctx, hx + 16, hy - 6, 11, 15, ek, look, id + 71, 1, t, PPAL.mask, 2.4);
  if (mood === 'hungry' || o.eyeGlow) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255,240,170,0.6)';
    for (const ex of [hx - 20, hx + 16]) {
      ctx.beginPath();
      ctx.arc(ex, hy - 6, 14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  // pestañas largas
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (const [ex, side] of [
    [hx - 20, -1],
    [hx + 16, 1],
  ]) {
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + side * (0.5 + i * 0.35);
      ctx.beginPath();
      ctx.moveTo(ex + Math.cos(a) * 11, hy - 6 + Math.sin(a) * 15);
      ctx.quadraticCurveTo(ex + Math.cos(a) * 18, hy - 6 + Math.sin(a) * 21, ex + Math.cos(a) * 20 + side * 3, hy - 6 + Math.sin(a) * 19);
      ctx.stroke();
    }
  }
  // cejas finísimas de diva
  const browUp = mood === 'angry' ? -2 : mood === 'diva' || mood === 'sing' ? -8 : -5;
  for (const [ex, side] of [
    [hx - 20, -1],
    [hx + 16, 1],
  ]) {
    stroke(ctx, quad(ex - 12 * side * -1, hy - 28 + (mood === 'angry' ? (side === -1 ? 4 : -2) : 0), ex, hy - 34 + browUp, ex + 12 * side, hy - 28, 6), 2.6, INK, id + 80 + side, 0.6, 0.2);
  }
  // nariz respingona
  stroke(ctx, quad(hx - 2, hy + 8, hx - 8, hy + 14, hx - 2, hy + 16, 4), 2, INK, id + 85, 0.6, 0.2);
  // boca
  const my = hy + 26;
  ctx.fillStyle = PPAL.lips;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  const m = o.mouth || 0;
  if (mood === 'sing' || m > 0.5) {
    ctx.beginPath();
    ctx.ellipse(hx - 2, my + 2, 9, 11 + m * 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3a0c22';
    ctx.beginPath();
    ctx.ellipse(hx - 2, my + 4, 5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (mood === 'angry' || mood === 'hungry') {
    ctx.beginPath();
    ctx.moveTo(hx - 16, my);
    ctx.quadraticCurveTo(hx - 2, my - 6, hx + 12, my + 2);
    ctx.quadraticCurveTo(hx - 2, my + 12, hx - 16, my);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff8e6';
    ctx.fillRect(hx - 10, my - 1, 16, 4);
  } else if (mood === 'ko' || mood === 'hurt') {
    ctx.beginPath();
    ctx.ellipse(hx - 2, my + 2, 8, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // sonrisa de medio lado, labios de corazón
    ctx.beginPath();
    ctx.moveTo(hx - 14, my + 1);
    ctx.quadraticCurveTo(hx - 8, my - 5, hx - 2, my - 1);
    ctx.quadraticCurveTo(hx + 4, my - 6, hx + 12, my - 3);
    ctx.quadraticCurveTo(hx + 2, my + 10, hx - 14, my + 1);
    ctx.fill();
    ctx.stroke();
    hiDot(ctx, hx - 6, my - 1, 3, 1.3, -0.2, 0.6);
  }
  // lunar con forma de estrella
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(hx + 22, my - 6, 2.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawArmPair(ctx, arms, layer, id, t) {
  const sw = Math.sin(t * 3);
  const gc = [PPAL.glove, PPAL.gloveSh, PPAL.gold];
  // [hombro, mano, curva, tipo de guante, ángulo]
  let L;
  if (layer === 'back') {
    // brazos de abajo (cuerpo)
    L =
      arms === 'conduct'
        ? [
            [[-26, 30], [-74, 6 + sw * 10], -14, 'point', Math.PI],
            [[30, 30], [76, 2 - sw * 10], 14, 'point', 0],
          ]
        : arms === 'faint'
          ? [
              [[-26, 30], [-60, 70], -10, 'open', 2.2],
              [[30, 30], [70, 68], 10, 'open', 0.9],
            ]
          : [
              [[-26, 30], [-50, 66], -12, 'fist', 2.0],
              [[30, 30], [56, 64], 12, 'fist', 1.1],
            ];
  } else {
    L =
      arms === 'reach'
        ? [
            [[-30, -6], [-110, -20 + sw * 6], -20, 'grab', Math.PI],
            [[30, -6], [96, -40], 20, 'open', -0.4],
          ]
        : arms === 'clasp'
          ? [
              [[-30, -6], [-12, 22], -24, 'open', -0.3],
              [[30, -6], [10, 24], 24, 'open', Math.PI + 0.3],
            ]
          : arms === 'faint'
            ? [
                [[-30, -6], [-24, -70], -30, 'open', -1.6],
                [[30, -6], [80, 10], 14, 'open', 0.3],
              ]
            : // pose: impertinentes ante los ojos y abanico
              [
                [[-30, -6], [-56, -60], -26, 'fist', -1.2],
                [[30, -6], [82, -26 + sw * 6], 18, 'fist', -0.6],
              ];
  }
  for (const [[sx, sy], [hx, hy], bend, kind, ang] of L) {
    hoseLimb(ctx, sx, sy, hx, hy, bend, 7, id + 90 + sx, PPAL.glove);
    drawGlove(ctx, hx, hy, ang, kind, 1.3, hx < 0 ? -1 : 1, id + 100 + hx, gc);
  }
  if (layer === 'front' && (arms === 'pose' || !arms)) {
    // impertinentes (gafas de ópera con mango)
    const [hx, hy] = [-56, -60];
    stroke(ctx, quad(hx, hy, hx + 4, hy - 10, hx + 10, hy - 18, 4), 3, PPAL.goldSh, id + 120, 0.9, 0.2);
    ctx.strokeStyle = PPAL.goldSh;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(hx + 4, hy - 26, 8, 0, Math.PI * 2);
    ctx.arc(hx + 22, hy - 26, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(200,230,255,0.4)';
    ctx.fill();
    // abanico de plumas
    const [fx, fy] = [82, -26 + sw * 6];
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(-0.8 + sw * 0.2);
    for (let i = 0; i < 7; i++) {
      const a = -1.1 + (i / 6) * 2.2;
      shaded(ctx, ell(Math.sin(a) * 26, -Math.cos(a) * 26, 7, 18, a, id + 130 + i), i % 2 ? PPAL.rose : PPAL.fur, i % 2 ? '#a8707e' : PPAL.furSh, 2, { k: 0.3 });
    }
    ctx.restore();
  }
}

// Nota musical del aria (proyectil)
export function drawNote(ctx, x, y, r, t, pink) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 6) * 0.25);
  const c = pink ? '#e58fb0' : '#efe0ff';
  shaded(ctx, ell(0, 0, r, r * 0.75, -0.4, 4600), c, pink ? '#a8506e' : '#a98fc0', 2.4, { k: 0.3 });
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(r * 0.85, -2);
  ctx.lineTo(r * 0.85, -r * 2.6);
  ctx.quadraticCurveTo(r * 1.9, -r * 2.2, r * 1.6, -r * 1.2);
  ctx.stroke();
  ctx.restore();
}
