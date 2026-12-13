// Arte de «Los Tejados»: la Pandilla de las Chimeneas (hollines, gallo veleta, polillas),
// entradas doradas y faroles de control.
import { INK, t24, stroke, quad, starburst } from '../engine/ink.js';
import { shaded, ell, hiDot, hoseLimb, drawEye, drawBoot } from './chispa_art.js';
import { tr } from '../i18n/index.js';

export const TPAL = {
  soot: '#2e2a33',
  sootSh: '#17141b',
  sootHl: '#5a5463',
  tin: '#6fa894',
  tinSh: '#3f6e60',
  tinHl: '#b6e0cf',
  moth: '#b7a3c9',
  mothSh: '#7d6a92',
  mothWing: '#d9cbe4',
  gold: '#f1c443',
  goldSh: '#b5841e',
  brick: '#a2533c',
  brickSh: '#6e3424',
  lamp: '#fff0a8',
};

// Hollín: bola de tizne con patitas de manguera y botas. o: {t, hop, look, mood, id, hurt}
export function drawHollin(ctx, x, y, s, o = {}) {
  const t = t24(o.t || 0);
  const id = o.id || 1;
  const hop = o.hop || 0; // 0 en suelo · 1 en el aire
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * (o.flip || 1), s);
  const sq = 1 + Math.sin(t * 9) * 0.04 - hop * 0.08;
  // piernas
  const lg = hop ? 6 : 12;
  hoseLimb(ctx, -8, -12, -12, -2 + (hop ? -4 : 0), 4, 4, id + 1);
  hoseLimb(ctx, 8, -12, 12, -2 + (hop ? -4 : 0), -4, 4, id + 2);
  drawBoot(ctx, -13, -lg + 12 - (hop ? 6 : 0), 0, 0.55, id + 3);
  drawBoot(ctx, 13, -lg + 12 - (hop ? 6 : 0), 0, 0.55, id + 4);
  // cuerpo peludo: corona de mechones + bola
  ctx.save();
  ctx.translate(0, -30);
  ctx.scale(1 / sq, sq);
  ctx.fillStyle = INK;
  ctx.beginPath();
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    const r = i % 2 ? 22 : 28 + Math.sin(t * 7 + i) * 1.5;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  shaded(ctx, ell(0, 0, 22, 22, 0, id + 5), TPAL.soot, TPAL.sootSh, 2, { k: 0.7, hl: (c) => hiDot(c, -9, -10, 6, 3, -0.5, 0.18) });
  // ojos de pastel muy grandes
  const look = o.look || [-1, 0];
  const kind = o.hurt ? 'x' : o.mood === 'mad' ? 'half' : 'open';
  drawEye(ctx, -8, -3, 8, 11, kind, look, id + 6, -1, t, TPAL.soot, 1.6);
  drawEye(ctx, 8, -3, 8, 11, kind, look, id + 7, 1, t, TPAL.soot, 1.6);
  // ceño
  ctx.strokeStyle = TPAL.sootHl;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, -16);
  ctx.lineTo(-3, -12);
  ctx.moveTo(14, -16);
  ctx.lineTo(3, -12);
  ctx.stroke();
  // sonrisa pícara con colmillo
  ctx.fillStyle = '#7a1f1a';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-8, 9);
  ctx.quadraticCurveTo(0, 17 + (o.mood === 'mad' ? 3 : 0), 9, 8);
  ctx.quadraticCurveTo(0, 12, -8, 9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff8e6';
  ctx.beginPath();
  ctx.moveTo(3, 10.5);
  ctx.lineTo(5.5, 10);
  ctx.lineTo(4.4, 13.5);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

// Gallo veleta de hojalata sobre su mástil. o: {t, ang (-1..1 giro), charge, id, hit}
export function drawVeleta(ctx, x, y, s, o = {}) {
  const t = t24(o.t || 0);
  const id = o.id || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // mástil y cruz de los vientos
  shaded(
    ctx,
    (c, inf) => {
      c.beginPath();
      c.rect(-3 - inf, -96 - inf, 6 + inf * 2, 96 + inf * 2);
    },
    '#5b4a3a',
    '#3a2c20',
    2.2,
    { k: 0.2 }
  );
  shaded(
    ctx,
    (c, inf) => {
      c.beginPath();
      c.rect(-30 - inf, -52 - inf, 60 + inf * 2, 4 + inf * 2);
    },
    '#5b4a3a',
    null,
    1.8
  );
  ctx.fillStyle = INK;
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('O', -36, -46);
  ctx.fillText('E', 36, -46);
  // base
  shaded(ctx, ell(0, -2, 14, 6, 0, id + 1), '#6a5a48', '#3a2c20', 2.2);
  // el gallo (gira sobre el eje: escala x)
  const sx = o.ang == null ? 1 : Math.cos(o.ang * Math.PI * 0.5) || 0.05;
  ctx.save();
  ctx.translate(0, -110);
  ctx.scale(sx < 0 ? Math.min(-0.12, sx) : Math.max(0.12, sx), 1);
  const tin = o.charge > 0 && Math.floor(t * 20) % 2 ? TPAL.tinHl : TPAL.tin;
  // cola en abanico
  shaded(
    ctx,
    (c, inf) => {
      c.beginPath();
      c.moveTo(-10, 4);
      c.quadraticCurveTo(-42 - inf, -30, -30 - inf, -44 - inf);
      c.quadraticCurveTo(-22, -24, -16, -24);
      c.quadraticCurveTo(-30, -44 - inf, -12, -50 - inf);
      c.quadraticCurveTo(-8, -20, -2 + inf, 0);
      c.closePath();
    },
    tin,
    TPAL.tinSh,
    2.6,
    { k: 0.4 }
  );
  // cuerpo
  shaded(ctx, ell(4, 2, 20, 14, -0.15, id + 2), tin, TPAL.tinSh, 2.8, { k: 0.6, hl: (c) => hiDot(c, -2, -4, 8, 3, -0.3, 0.5) });
  // remaches
  ctx.fillStyle = TPAL.tinSh;
  for (const [rx, ry] of [
    [-6, 6],
    [6, 10],
    [14, 2],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // cuello y cabeza
  shaded(ctx, ell(20, -18, 10, 12, 0.2, id + 3), tin, TPAL.tinSh, 2.6, { k: 0.4 });
  // cresta roja
  shaded(
    ctx,
    (c, inf) => {
      c.beginPath();
      c.moveTo(12, -28);
      c.quadraticCurveTo(13, -40 - inf, 18, -33);
      c.quadraticCurveTo(21, -43 - inf, 24, -33);
      c.quadraticCurveTo(29, -40 - inf, 28, -26);
      c.closePath();
    },
    '#c8442e',
    '#80261a',
    2,
    { k: 0.2 }
  );
  // pico abierto (de él salen las flechas)
  const open = o.charge > 0 ? 5 : 1.5;
  shaded(
    ctx,
    (c, inf) => {
      c.beginPath();
      c.moveTo(28, -22 - inf);
      c.lineTo(40 + inf, -20 - open * 0.3);
      c.lineTo(28, -18);
      c.lineTo(38 + inf, -14 + open);
      c.lineTo(27, -13 + inf);
      c.closePath();
    },
    TPAL.gold,
    TPAL.goldSh,
    1.8,
    { k: 0.2 }
  );
  // ojo de hojalata furioso
  drawEye(ctx, 21, -21, 5.5, 7, o.charge > 0 ? 'wide' : 'half', [1, 0.2], id + 4, 1, t, tin, 1.5);
  // patas
  stroke(ctx, quad(0, 14, -2, 22, -4, 28, 4), 2.6, INK, id + 5, 0.9, 0.2);
  stroke(ctx, quad(10, 14, 12, 22, 10, 28, 4), 2.6, INK, id + 6, 0.9, 0.2);
  ctx.restore();
  if (o.charge > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `rgba(255,240,170,${0.3 + 0.3 * Math.sin(t * 40)})`;
    ctx.beginPath();
    ctx.arc(36 * Math.sign(sx || 1), -126, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

// Flecha de veleta
export function drawArrow(ctx, x, y, ang) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-18, 0);
  ctx.lineTo(10, 0);
  ctx.stroke();
  ctx.strokeStyle = TPAL.tin;
  ctx.lineWidth = 2;
  ctx.stroke();
  shaded(
    ctx,
    (c, inf) => {
      c.beginPath();
      c.moveTo(18 + inf, 0);
      c.lineTo(6 - inf, -7 - inf);
      c.lineTo(8, 0);
      c.lineTo(6 - inf, 7 + inf);
      c.closePath();
    },
    TPAL.tin,
    TPAL.tinSh,
    1.8,
    { k: 0.2 }
  );
  shaded(
    ctx,
    (c, inf) => {
      c.beginPath();
      c.moveTo(-14, 0);
      c.lineTo(-22 - inf, -7 - inf);
      c.lineTo(-18, 0);
      c.lineTo(-22 - inf, 7 + inf);
      c.closePath();
    },
    '#c8442e',
    null,
    1.5
  );
  ctx.restore();
}

// Polilla traviesa (sobrina de Madame Polilla). o: {t, flip, dive, id}
export function drawMoth(ctx, x, y, s, o = {}) {
  const t = t24(o.t || 0);
  const id = o.id || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * (o.flip || 1), s);
  if (o.rot) ctx.rotate(o.rot);
  const flap = Math.sin(t * 30) * 0.8;
  const wing = (dy, k, idd) =>
    shaded(
      ctx,
      (c, inf) => {
        c.save();
        c.translate(-2, -6);
        c.scale(1, k);
        c.beginPath();
        c.moveTo(0, 0);
        c.bezierCurveTo(-10 - inf, -28 - inf + dy, -34 - inf, -26 - inf + dy, -30 - inf, -6 + dy);
        c.bezierCurveTo(-28, 4, -10, 8, 0, 0);
        c.closePath();
        c.restore();
      },
      TPAL.mothWing,
      TPAL.moth,
      2,
      { k: 0.3 }
    );
  wing(-2, 0.5 + flap * 0.5, id + 1);
  // cuerpo peludo con rayas
  shaded(ctx, ell(0, 0, 13, 9, 0.15, id + 2), TPAL.moth, TPAL.mothSh, 2.4, { k: 0.4 });
  ctx.strokeStyle = TPAL.mothSh;
  ctx.lineWidth = 2;
  for (const bx of [-6, -1]) {
    ctx.beginPath();
    ctx.moveTo(bx, -7);
    ctx.lineTo(bx - 1, 7);
    ctx.stroke();
  }
  // cabeza
  shaded(ctx, ell(13, -4, 8, 8, 0, id + 3), TPAL.mothWing, TPAL.moth, 2.2, { k: 0.3 });
  // antenas plumosas
  stroke(ctx, quad(15, -11, 18, -22, 26, -24, 5), 1.8, INK, id + 4, 0.8, 0.3);
  stroke(ctx, quad(12, -11, 10, -22, 16, -27, 5), 1.8, INK, id + 5, 0.8, 0.3);
  drawEye(ctx, 15, -5, 3.6, 5, o.dive ? 'wide' : 'sly', [1, 0.3], id + 6, 1, t, TPAL.mothWing, 1.2);
  wing(2, 0.6 - flap * 0.5, id + 7);
  ctx.restore();
}

// Entrada dorada que gira
export function drawTicket(ctx, x, y, t, id = 1) {
  const sx = Math.cos(t * 3);
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 4) * 4);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgba(255,220,120,0.28)';
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.scale(Math.abs(sx) < 0.15 ? 0.15 * Math.sign(sx || 1) : sx, 1);
  shaded(
    ctx,
    (c, inf) => {
      c.beginPath();
      const w = 20 + inf;
      const h = 12 + inf;
      c.moveTo(-w, -h);
      c.lineTo(w, -h);
      c.arc(w, 0, 4, -Math.PI / 2, Math.PI / 2, true);
      c.lineTo(w, h);
      c.lineTo(-w, h);
      c.arc(-w, 0, 4, Math.PI / 2, -Math.PI / 2, true);
      c.closePath();
    },
    TPAL.gold,
    TPAL.goldSh,
    2.4,
    { k: 0.3 }
  );
  ctx.setLineDash([2, 3]);
  ctx.strokeStyle = TPAL.goldSh;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-10, -10);
  ctx.lineTo(-10, 10);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = INK;
  ctx.font = 'bold 8px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(tr('ENTRADA'), 4, 3);
  ctx.restore();
  if (Math.floor(t * 3 + id) % 4 === 0) starburst(ctx, x + 14, y - 12, 5, 4, '#fff6c8', id, t);
}

// Farol de control (se enciende al pasar)
export function drawFarol(ctx, x, y, on, t, id = 1) {
  ctx.save();
  ctx.translate(x, y);
  shaded(
    ctx,
    (c, inf) => {
      c.beginPath();
      c.rect(-3 - inf, -86, 6 + inf * 2, 86 + inf);
    },
    '#3a3440',
    '#1e1a22',
    2,
    { k: 0.2 }
  );
  shaded(ctx, ell(0, -2, 10, 4, 0, id), '#3a3440', null, 2);
  if (on) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, -100, 4, 0, -100, 90);
    g.addColorStop(0, `rgba(255,220,130,${0.5 + 0.06 * Math.sin(t * 9)})`);
    g.addColorStop(1, 'rgba(255,220,130,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-90, -190, 180, 180);
    ctx.restore();
  }
  shaded(
    ctx,
    (c, inf) => {
      c.beginPath();
      c.moveTo(-12 - inf, -88 + inf);
      c.lineTo(12 + inf, -88 + inf);
      c.lineTo(9 + inf, -112 - inf);
      c.lineTo(-9 - inf, -112 - inf);
      c.closePath();
    },
    on ? TPAL.lamp : '#6a6270',
    on ? '#e7b84f' : '#4a4450',
    2.4,
    { k: 0.3 }
  );
  shaded(
    ctx,
    (c, inf) => {
      c.beginPath();
      c.moveTo(-14 - inf, -112);
      c.lineTo(0, -124 - inf);
      c.lineTo(14 + inf, -112);
      c.closePath();
    },
    '#3a3440',
    '#1e1a22',
    2.2,
    { k: 0.2 }
  );
  ctx.restore();
}
