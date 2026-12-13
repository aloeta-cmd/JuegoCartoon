// Sargento Espantajo — espantapájaros sargento del maizal: cabeza de saco, nariz de botón,
// bigote de paja, gorra de plato con insignia de mazorca, guerrera remendada y un palo por pierna.
// Vista 3/4 mirando a la derecha; origen en la base del palo. ~270 unidades de alto.
import { stroke, quad, INK, t24, mulberry32 } from '../engine/ink.js';
import { shaded, ell, hiDot, hoseLimb, drawGlove, drawEye } from './chispa_art.js';

export const EPAL = {
  jacket: '#6f7d3f',
  jacketSh: '#4a5426',
  jacketHl: '#97a462',
  patch: '#a3884e',
  sack: '#d3ad72',
  sackSh: '#a27c46',
  sackHl: '#ecd09c',
  straw: '#eacb62',
  strawSh: '#b8902f',
  wood: '#8a5a32',
  woodSh: '#5b391d',
  visor: '#3a2416',
  brass: '#e0b448',
  brassSh: '#9b7420',
  button: '#c0402f',
  buttonSh: '#80261a',
  glove: ['#dcbd82', '#a9874d', '#cdae74'],
  belt: '#5a3820',
  red: '#b93b2c',
  crow: '#2b2433',
  crowSh: '#17121d',
  beak: '#e8a23a',
};

// Mechón de paja: varias pajitas con tinta
export function strawTuft(ctx, x, y, ang, len, n, id, spread = 0.9) {
  const rnd = mulberry32(id);
  for (let i = 0; i < n; i++) {
    const a = ang + (i / Math.max(1, n - 1) - 0.5) * spread + (rnd() - 0.5) * 0.2;
    const l = len * (0.7 + rnd() * 0.45);
    const bend = (rnd() - 0.5) * l * 0.4;
    const x2 = x + Math.cos(a) * l;
    const y2 = y + Math.sin(a) * l;
    const cx = (x + x2) / 2 - Math.sin(a) * bend;
    const cy = (y + y2) / 2 + Math.cos(a) * bend;
    const pts = quad(x, y, cx, cy, x2, y2, 6);
    stroke(ctx, pts, 4.2, INK, id + i * 3, 0.75, 0.3);
    stroke(
      ctx,
      pts.map((p) => [p[0] - 0.4, p[1] - 0.5]),
      2.4,
      i % 3 ? EPAL.straw : EPAL.strawSh,
      id + i * 3 + 1,
      0.8,
      0.3
    );
  }
}

// o: { t, pose, k, mood, look, id, hit, crow, spin, cap, jacket }
// pose: idle | throw | salute | whistle | shout | spin | slump
// mood: stern | shout | smug | ko
export function drawEspantajo(ctx, x, y, s, o) {
  const t = t24(o.t || 0);
  const id = o.id || 1;
  const pose = o.pose || 'idle';
  const k = o.k ?? 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const sway = pose === 'slump' ? 0.18 : Math.sin(t * 1.6) * 0.03;
  // el cuerpo cuelga del palo: oscila alrededor del punto alto del palo
  const pivot = [0, -150];

  // ---- palo ----
  const stake = (c, inf) => {
    c.beginPath();
    c.moveTo(-7 - inf, 4 + inf);
    c.lineTo(-6 - inf, -150);
    c.lineTo(6 + inf, -152);
    c.lineTo(7 + inf, 4 + inf);
    c.closePath();
  };
  shaded(ctx, stake, EPAL.wood, EPAL.woodSh, 3, { k: 0.35 });
  ctx.strokeStyle = 'rgba(40,20,8,0.5)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-2, -10);
  ctx.quadraticCurveTo(0, -60, -3, -120);
  ctx.moveTo(3, -40);
  ctx.quadraticCurveTo(2, -80, 4, -110);
  ctx.stroke();

  ctx.save();
  ctx.translate(pivot[0], pivot[1]);
  ctx.rotate(sway + (o.spin || 0));
  ctx.translate(-pivot[0], -pivot[1]);

  const arms = armTargets(pose, k, t);
  drawArm(ctx, [-44, -152], arms.back, false, id + 10, o);

  // ---- paja del bajo ----
  for (let i = 0; i < 7; i++) strawTuft(ctx, -34 + i * 11, -64, Math.PI / 2 + (i - 3) * 0.12, 22, 3, id + 100 + i * 10, 0.5);

  if (o.jacket !== false) drawJacket(ctx, id, t);
  else {
    // sin guerrera: relleno de paja atado con cuerda
    const body = (c, inf) => {
      c.beginPath();
      c.ellipse(0, -112, 34 + inf, 50 + inf, 0, 0, Math.PI * 2);
    };
    shaded(ctx, body, EPAL.straw, EPAL.strawSh, 3.5, { k: 0.6 });
    for (let i = 0; i < 14; i++) {
      const rnd = mulberry32(id + i);
      const xx = -26 + rnd() * 52;
      const yy = -150 + rnd() * 80;
      stroke(
        ctx,
        [
          [xx, yy],
          [xx + 4, yy + 16],
        ],
        1.6,
        EPAL.strawSh,
        id + 200 + i,
        0.6,
        0.2
      );
    }
    stroke(ctx, quad(-34, -100, 0, -92, 34, -100, 8), 5, EPAL.belt, id + 220, 0.2, 0.2);
  }

  // ---- cuello de cuerda y cabeza de saco ----
  strawTuft(ctx, -10, -160, -Math.PI / 2 - 0.9, 18, 3, id + 300, 0.6);
  strawTuft(ctx, 14, -160, -Math.PI / 2 + 0.9, 18, 3, id + 310, 0.6);
  const headTilt = pose === 'slump' ? 0.35 : pose === 'shout' ? -0.1 : Math.sin(t * 1.3) * 0.04;
  ctx.save();
  ctx.translate(4, -166);
  ctx.rotate(headTilt);
  drawHead(ctx, o, id, t);
  ctx.restore();

  drawArm(ctx, [46, -152], arms.front, true, id + 20, o);

  ctx.restore();
  ctx.restore();
}

function armTargets(pose, k, t) {
  const wig = Math.sin(t * 8) * 0.15;
  switch (pose) {
    case 'throw': {
      // carga hacia atrás (k<0.5) y lanza hacia delante
      if (k < 0.5) {
        const a = k / 0.5;
        return { front: { x: 60 - a * 20, y: -190 - a * 60, ang: -1.9, kind: 'grab', bend: 20 }, back: { x: -96, y: -140, ang: Math.PI - 0.2, kind: 'open', bend: -10 } };
      }
      const a = (k - 0.5) / 0.5;
      return { front: { x: 70 + a * 60, y: -230 + a * 90, ang: -0.6 + a * 0.6, kind: 'open', bend: -10 }, back: { x: -96, y: -140, ang: Math.PI - 0.2, kind: 'open', bend: -10 } };
    }
    case 'salute':
      return { front: { x: 74, y: -262, ang: -2.6, kind: 'wave', bend: -30 }, back: { x: -40, y: -96, ang: 1.6, kind: 'fist', bend: -14 } };
    case 'whistle':
      return { front: { x: 18, y: -186, ang: -2.6, kind: 'point', bend: 34 }, back: { x: -96, y: -150, ang: Math.PI, kind: 'open', bend: -10 } };
    case 'shout':
      return { front: { x: 84, y: -244, ang: -1.3, kind: 'fist', bend: -16 }, back: { x: -84, y: -238, ang: -1.9, kind: 'fist', bend: 16 } };
    case 'spin':
      return { front: { x: 120, y: -150, ang: 0, kind: 'open', bend: 0 }, back: { x: -120, y: -152, ang: Math.PI, kind: 'open', bend: 0 } };
    case 'slump':
      return { front: { x: 70, y: -86, ang: 1.5, kind: 'open', bend: -16 }, back: { x: -66, y: -88, ang: 1.7, kind: 'open', bend: 16 } };
    default:
      return { front: { x: 100, y: -150 + Math.sin(t * 2) * 4, ang: 0.1 + wig, kind: 'open', bend: -8 }, back: { x: -98, y: -148, ang: Math.PI - 0.1 - wig, kind: 'open', bend: 8 } };
  }
}

function drawArm(ctx, sh, h, front, id, o) {
  hoseLimb(ctx, sh[0], sh[1], h.x, h.y, h.bend, 15, id, [EPAL.jacketHl, EPAL.jacket]);
  if (front && o.jacket !== false) {
    // galones de sargento en la manga
    const mx = sh[0] + (h.x - sh[0]) * 0.28;
    const my = sh[1] + (h.y - sh[1]) * 0.28;
    for (let i = 0; i < 3; i++)
      stroke(
        ctx,
        [
          [mx - 6, my - 3 + i * 4],
          [mx, my + 2 + i * 4],
          [mx + 6, my - 3 + i * 4],
        ],
        2.4,
        EPAL.brass,
        id + 60 + i,
        0.2,
        0.15
      );
  }
  // paja asomando por el puño
  const a = Math.atan2(h.y - sh[1], h.x - sh[0]);
  strawTuft(ctx, h.x - Math.cos(a) * 4, h.y - Math.sin(a) * 4, a + Math.PI * 0.75, 12, 2, id + 70, 0.5);
  strawTuft(ctx, h.x - Math.cos(a) * 4, h.y - Math.sin(a) * 4, a - Math.PI * 0.75, 12, 2, id + 80, 0.5);
  drawGlove(ctx, h.x, h.y, h.ang, h.kind, 2.3, front ? 1 : -1, id + 30, EPAL.glove);
  if (h.kind === 'grab' && o.pose === 'throw') {
    // mazorca en la mano
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.rotate(h.ang);
    drawCob(ctx, 20, 0, 1.1, id + 90);
    ctx.restore();
  }
}

function drawJacket(ctx, id, t) {
  const path = (c, inf) => {
    c.beginPath();
    c.moveTo(-46 - inf, -156 - inf);
    c.quadraticCurveTo(0, -166 - inf, 48 + inf, -156 - inf);
    c.quadraticCurveTo(40 + inf, -110, 32 + inf, -88);
    c.lineTo(42 + inf, -62 + inf);
    c.quadraticCurveTo(0, -54 + inf, -40 - inf, -62 + inf);
    c.lineTo(-30 - inf, -88);
    c.quadraticCurveTo(-40 - inf, -110, -46 - inf, -156 - inf);
    c.closePath();
  };
  shaded(ctx, path, EPAL.jacket, EPAL.jacketSh, 4, { k: 1.1 });
  ctx.save();
  path(ctx, 0);
  ctx.clip();
  // brillo de la tela
  ctx.fillStyle = EPAL.jacketHl;
  ctx.beginPath();
  ctx.ellipse(-22, -138, 8, 18, 0.3, 0, Math.PI * 2);
  ctx.fill();
  // remiendo con puntadas
  ctx.fillStyle = EPAL.patch;
  ctx.save();
  ctx.translate(20, -112);
  ctx.rotate(0.12);
  ctx.fillRect(-9, -9, 18, 17);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(-9, -9, 18, 17);
  ctx.setLineDash([3, 3]);
  ctx.lineWidth = 1;
  ctx.strokeRect(-6, -6, 12, 11);
  ctx.setLineDash([]);
  ctx.restore();
  // cinturón con hebilla
  ctx.fillStyle = EPAL.belt;
  ctx.fillRect(-50, -94, 100, 10);
  ctx.restore();
  shaded(
    ctx,
    (c, inf) => {
      c.beginPath();
      c.rect(-2 - inf, -96 - inf, 14 + inf * 2, 14 + inf * 2);
    },
    EPAL.brass,
    EPAL.brassSh,
    2,
    { k: 0.15 }
  );
  // botones
  for (const by of [-148, -132, -116, -104]) shaded(ctx, ell(4, by, 3, 3, 0, id + by), EPAL.brass, EPAL.brassSh, 1.6, { k: 0.12, hl: (c) => hiDot(c, 3, by - 1, 1, 0.7) });
  // medalla: chapa de botella con cinta
  ctx.fillStyle = EPAL.red;
  ctx.beginPath();
  ctx.moveTo(-28, -150);
  ctx.lineTo(-18, -150);
  ctx.lineTo(-20, -136);
  ctx.lineTo(-26, -136);
  ctx.fill();
  const cap = (c, inf) => {
    c.beginPath();
    for (let i = 0; i <= 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const r = (i % 2 ? 7 : 8.4) + inf;
      c.lineTo(-23 + Math.cos(a) * r, -130 + Math.sin(a) * r);
    }
    c.closePath();
  };
  shaded(ctx, cap, EPAL.brass, EPAL.brassSh, 2, { k: 0.2, hl: (c) => hiDot(c, -25, -133, 2.5, 1.4) });
  // cuello de la guerrera
  stroke(ctx, quad(-30, -160, 2, -150, 34, -160, 8), 6, EPAL.jacketSh, id + 40, 0.2, 0.2);
}

function drawHead(ctx, o, id, t) {
  // saco de arpillera, atado al cuello
  const sack = (c, inf) => {
    c.beginPath();
    c.moveTo(-34 - inf, 2);
    c.bezierCurveTo(-60 - inf, -30, -46 - inf, -96 - inf, 2, -96 - inf);
    c.bezierCurveTo(52 + inf, -96 - inf, 64 + inf, -30, 38 + inf, 2);
    c.quadraticCurveTo(2, 14 + inf, -34 - inf, 2);
    c.closePath();
  };
  shaded(ctx, sack, EPAL.sack, EPAL.sackSh, 4.2, { k: 1.1 });
  // trama de arpillera
  ctx.save();
  sack(ctx, 0);
  ctx.clip();
  ctx.strokeStyle = 'rgba(110,80,40,0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = -60; x < 60; x += 5) {
    ctx.moveTo(x, -100);
    ctx.lineTo(x + 6, 20);
  }
  for (let y = -100; y < 20; y += 5) {
    ctx.moveTo(-60, y);
    ctx.lineTo(60, y - 4);
  }
  ctx.stroke();
  ctx.fillStyle = EPAL.sackHl;
  ctx.beginPath();
  ctx.ellipse(-18, -70, 12, 6, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // costura lateral
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(-36, -76);
  ctx.quadraticCurveTo(-48, -40, -30, -4);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  // cuerda del cuello
  stroke(ctx, quad(-34, 2, 2, 12, 38, 2, 8), 7, INK, id + 500, 0.2, 0.2);
  stroke(ctx, quad(-33, 1, 2, 10, 37, 1, 8), 4, '#c9a15e', id + 501, 0.3, 0.2);

  const mood = o.mood || 'stern';
  const look = o.look || [0.5, 0];
  const blink = o.t % 3.7 < 0.1 && mood !== 'ko';
  let eyes = blink ? 'closed' : 'open';
  if (mood === 'stern') eyes = blink ? 'closed' : 'half';
  if (mood === 'shout') eyes = 'wide';
  if (mood === 'ko') eyes = 'x';
  if (mood === 'smug') eyes = blink ? 'closed' : 'sly';
  drawEye(ctx, -8, -48, 11, 16, eyes, look, id + 520, -1, t, EPAL.sack, 2.6);
  drawEye(ctx, 24, -48, 10, 15, eyes, look, id + 530, 1, t, EPAL.sack, 2.6);
  // cejas de paja
  const angry = mood === 'stern' || mood === 'shout';
  strawTuft(ctx, 2, angry ? -60 : -68, Math.PI + (angry ? 0.35 : 0.1), 18, 3, id + 540, 0.3);
  strawTuft(ctx, 16, angry ? -60 : -68, angry ? -0.35 : -0.1, 18, 3, id + 550, 0.3);

  // boca cosida
  const mx = 10;
  const my = -12;
  if (mood === 'shout' || (o.mouth || 0) > 0.3) {
    const h = 14 + (o.mouth || 1) * 8;
    const p = (c, inf) => {
      c.beginPath();
      c.moveTo(mx - 22 - inf, my - 4);
      c.quadraticCurveTo(mx, my - 8 - inf, mx + 22 + inf, my - 4);
      c.quadraticCurveTo(mx + 14 + inf, my + h + inf, mx, my + h + inf);
      c.quadraticCurveTo(mx - 14 - inf, my + h + inf, mx - 22 - inf, my - 4);
    };
    shaded(ctx, p, '#4a1410', null, 3);
    ctx.save();
    p(ctx, 0);
    ctx.clip();
    ctx.fillStyle = '#d9645a';
    ctx.beginPath();
    ctx.ellipse(mx, my + h, 12, h * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // hilos de la costura estirados
    ctx.strokeStyle = '#e8dcc0';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = -2; i <= 2; i++) {
      ctx.moveTo(mx + i * 7, my - 6);
      ctx.lineTo(mx + i * 6, my + h - 2);
    }
    ctx.stroke();
  } else {
    const curve = mood === 'smug' ? 6 : mood === 'ko' ? -2 : -4;
    const pts = quad(mx - 20, my, mx, my + curve, mx + 20, my - 2, 10);
    stroke(ctx, pts, 3, INK, id + 560, 0.4, 0.2);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 1; i < 10; i += 2) {
      const [px, py] = pts[i];
      ctx.moveTo(px - 2, py - 4);
      ctx.lineTo(px + 2, py + 4);
    }
    ctx.stroke();
  }

  // bigote de paja (manillar)
  strawTuft(ctx, 14, -24, Math.PI - 0.25, 30, 5, id + 570, 0.5);
  strawTuft(ctx, 20, -24, -0.2, 28, 5, id + 580, 0.5);
  // nariz de botón con 4 agujeros
  shaded(ctx, ell(18, -28, 9, 8, 0, id + 590), EPAL.button, EPAL.buttonSh, 2.6, { k: 0.4, hl: (c) => hiDot(c, 14, -32, 3, 1.6, -0.4, 0.7) });
  ctx.fillStyle = INK;
  for (const [hx, hy] of [
    [15.5, -30],
    [20.5, -30],
    [15.5, -25.5],
    [20.5, -25.5],
  ]) {
    ctx.beginPath();
    ctx.arc(hx, hy, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  if (o.cap !== false) drawCap(ctx, id, t, o);
  if (o.crow) drawCrow(ctx, -4, -128, 0.9, { t: o.t, id: id + 800, perched: true, look: [1, 0.2] });
}

function drawCap(ctx, id, t, o) {
  ctx.save();
  ctx.translate(4, -92);
  ctx.rotate(-0.12);
  // copa (plato)
  const crown = (c, inf) => {
    c.beginPath();
    c.moveTo(-40 - inf, 0);
    c.quadraticCurveTo(-56 - inf, -30 - inf, 4, -34 - inf);
    c.quadraticCurveTo(62 + inf, -32 - inf, 46 + inf, 0);
    c.quadraticCurveTo(4, 8 + inf, -40 - inf, 0);
  };
  shaded(ctx, crown, EPAL.jacket, EPAL.jacketSh, 4, { k: 0.8, hl: (c) => hiDot(c, -14, -24, 14, 4, -0.1, 0.35) });
  // banda
  ctx.save();
  crown(ctx, 0);
  ctx.clip();
  ctx.fillStyle = EPAL.jacketSh;
  ctx.fillRect(-60, -10, 130, 12);
  ctx.restore();
  // visera de cuero brillante
  const visor = (c, inf) => {
    c.beginPath();
    c.moveTo(4 - inf, -2);
    c.quadraticCurveTo(46, -6 - inf, 66 + inf, 8);
    c.quadraticCurveTo(40, 16 + inf, 4 - inf, 6 + inf);
    c.closePath();
  };
  shaded(ctx, visor, EPAL.visor, '#1f130b', 3, { k: 0.2, hl: (c) => hiDot(c, 40, 4, 12, 2, 0.1, 0.5) });
  // insignia: mazorca dorada
  shaded(ctx, ell(14, -16, 6, 10, 0.3, id + 610), EPAL.brass, EPAL.brassSh, 2.2, { k: 0.2 });
  ctx.strokeStyle = EPAL.brassSh;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = -2; i <= 2; i++) {
    ctx.moveTo(10 + i, -24 + 2);
    ctx.lineTo(18 + i, -8);
  }
  ctx.stroke();
  stroke(ctx, quad(10, -8, 2, -14, 4, -24, 5), 3, '#7f9a3c', id + 620, 0.6, 0.2);
  ctx.restore();
}

// Cuervo cadete (con casquito)
export function drawCrow(ctx, x, y, s, o) {
  const t = t24(o.t || 0);
  const id = o.id || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * (o.flip || 1), s);
  if (o.rot) ctx.rotate(o.rot);
  const flap = o.perched ? Math.sin(t * 3) * 0.15 : Math.sin(t * 26) * 0.9;
  // ala trasera
  shaded(ctx, ell(-4, -8 - flap * 6, 16, 7, -0.6 - flap, id + 1), EPAL.crowSh, null, 2.4);
  // cuerpo
  shaded(ctx, ell(0, 0, 18, 13, 0.1, id), EPAL.crow, EPAL.crowSh, 2.8, { k: 0.5, hl: (c) => hiDot(c, -6, -6, 6, 2.4, -0.3, 0.25) });
  // cola
  shaded(ctx, ell(-20, 4, 10, 4, 0.3, id + 2), EPAL.crowSh, null, 2.2);
  // cabeza
  shaded(ctx, ell(14, -10, 11, 10, 0, id + 3), EPAL.crow, EPAL.crowSh, 2.6, { k: 0.3 });
  // pico
  shaded(
    ctx,
    (c, inf) => {
      c.beginPath();
      c.moveTo(22 - inf, -14 - inf);
      c.lineTo(37 + inf, -9);
      c.lineTo(22 - inf, -5 + inf);
      c.closePath();
    },
    EPAL.beak,
    '#b06e1a',
    2,
    { k: 0.15 }
  );
  drawEye(ctx, 16, -13, 4.2, 6, o.eyes || 'open', o.look || [1, 0], id + 10, 1, t, EPAL.crow, 1.4);
  // casquito militar
  shaded(
    ctx,
    (c, inf) => {
      c.beginPath();
      c.ellipse(13, -18, 12 + inf, 7 + inf, -0.15, Math.PI, Math.PI * 2);
      c.closePath();
    },
    EPAL.jacket,
    EPAL.jacketSh,
    2.2,
    { k: 0.3 }
  );
  // ala delantera
  shaded(ctx, ell(-2, -4 - flap * 8, 15, 6.5, -0.4 - flap * 1.1, id + 4), EPAL.crow, EPAL.crowSh, 2.4, { k: 0.3 });
  // patitas
  if (o.perched) {
    ctx.strokeStyle = EPAL.beak;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-2, 12);
    ctx.lineTo(-3, 18);
    ctx.moveTo(5, 12);
    ctx.lineTo(6, 18);
    ctx.stroke();
  }
  ctx.restore();
}

// Mazorca (proyectil y atrezo)
export function drawCob(ctx, x, y, s, id, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  shaded(ctx, ell(-4, 0, 13, 6, 0, id), EPAL.straw, EPAL.strawSh, 2.4, { k: 0.3 });
  ctx.fillStyle = EPAL.strawSh;
  for (let i = -3; i <= 2; i++)
    for (const j of [-2, 2]) {
      ctx.beginPath();
      ctx.arc(-4 + i * 3.6, j * 1.3, 1, 0, Math.PI * 2);
      ctx.fill();
    }
  // hojas
  shaded(ctx, ell(10, -3, 9, 3, -0.4, id + 1), '#8fae4a', '#5f7a2c', 2, { k: 0.15 });
  shaded(ctx, ell(10, 3, 9, 3, 0.4, id + 2), '#7f9a3c', '#5f7a2c', 2, { k: 0.15 });
  ctx.restore();
}

export function drawPopcorn(ctx, x, y, r, id) {
  shaded(ctx, ell(x, y, r, r * 0.9, 0, id), '#fff8e6', '#e6d3a8', 2, { k: 0.15 });
  shaded(ctx, ell(x + r * 0.5, y - r * 0.4, r * 0.6, r * 0.55, 0, id + 1), '#fffdf4', '#e6d3a8', 1.6, { k: 0.1 });
  shaded(ctx, ell(x - r * 0.5, y - r * 0.3, r * 0.55, r * 0.5, 0, id + 2), '#fffdf4', '#e6d3a8', 1.6, { k: 0.1 });
}
