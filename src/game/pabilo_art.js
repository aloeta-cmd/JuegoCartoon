// Pabilo, el proyeccionista del Cine Farolillo: una velita de cera con una llama por pelo,
// visera verde de celuloide, chaleco de punto y pajarita. Usa el mismo esqueleto de poses que Chispa.
import { INK, t24 } from '../engine/ink.js';
import { shaded, ell, hiDot, hoseLimb, drawGlove, drawBoot, drawEye, drawBrows, drawMouth, legSmear } from './chispa_art.js';

export const BPAL = {
  wax: '#f4e9cf',
  waxSh: '#d8c39a',
  waxHl: '#fffaf0',
  vest: '#3f8f86',
  vestSh: '#27625b',
  vestStripe: '#f2c46d',
  bow: '#c8442e',
  bowSh: '#80261a',
  visor: 'rgba(70,170,120,0.65)',
  visorRim: '#2f6b4f',
  flame: '#ffcc4d',
  flameHot: '#fff6d0',
  flameSh: '#e8742a',
  nose: '#e79a7e',
  noseSh: '#b8664c',
  boot: '#2f4f6a',
};

// p: pose de ChispaAnim. o: { t, id }
export function drawPabilo(ctx, p, o = {}) {
  const t = o.t || 0;
  const glow = Math.max(0, p.glow ?? 0.5);
  const id = (o.id || 1) + 2000;
  ctx.save();
  ctx.scale(p.sx, p.sy);
  const hipX = p.hipX;
  const hipY = -26 + p.hipY;
  const lean = p.lean;
  const cl = Math.cos(lean);
  const sl = Math.sin(lean);
  const rot = (x, y) => [hipX + x * cl - y * sl, hipY + x * sl + y * cl];
  const hc = rot(2.5 + p.headX, -45 + p.headY);

  // halo de la llama
  const fx = hc[0] + 2;
  const fy = hc[1] - 36;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const R = 40 + glow * 40;
  const hg = ctx.createRadialGradient(fx, fy, 2, fx, fy, R);
  hg.addColorStop(0, `rgba(255,200,100,${0.25 + glow * 0.3})`);
  hg.addColorStop(1, 'rgba(255,190,80,0)');
  ctx.fillStyle = hg;
  ctx.fillRect(fx - R, fy - R, R * 2, R * 2);
  ctx.restore();

  // brazo y pierna de atrás
  const shB = rot(-5, -24);
  const shF = rot(6, -23);
  const hB = rot(p.bArmX, p.bArmY);
  hoseLimb(ctx, shB[0], shB[1], hB[0], hB[1], p.bArmBend, 4.6, id + 10);
  drawGlove(ctx, hB[0], hB[1], p.bGloveAng + lean, p.bGlove, 0.9, p.bGloveFlip || 1, id + 20);
  const hipB = rot(-5, 0);
  const hipF = rot(5, 0);
  legSmear(ctx, p, 'b');
  hoseLimb(ctx, hipB[0], hipB[1], p.bLegX, p.bLegY - 5, p.bLegBend, 5, id + 30);
  drawBoot(ctx, p.bLegX, p.bLegY - 5, p.bFootAng, 0.92, id + 40);
  legSmear(ctx, p, 'f');
  hoseLimb(ctx, hipF[0], hipF[1], p.fLegX, p.fLegY - 5, p.fLegBend, 5, id + 70);
  drawBoot(ctx, p.fLegX, p.fLegY - 5, p.fFootAng, 1, id + 80);

  // cuerpo de cera con chaleco
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(lean);
  drawBody(ctx, id + 100);
  ctx.restore();

  // cabeza: cima de la vela con cara, visera y llama
  ctx.save();
  ctx.translate(hc[0], hc[1]);
  ctx.rotate(lean * 0.6 + p.headTilt);
  ctx.scale(p.headSx || 1, p.headSy || 1);
  drawHeadP(ctx, p.face, glow, id + 300, t, p);
  ctx.restore();

  // brazo delantero
  const hF = rot(p.fArmX, p.fArmY);
  hoseLimb(ctx, shF[0], shF[1], hF[0], hF[1], p.fArmBend, 4.8, id + 500);
  drawGlove(ctx, hF[0], hF[1], p.fGloveAng + lean, p.fGlove, 1, p.fGloveFlip || 1, id + 510);
  if (p.muzzle > 0) {
    const a = p.fGloveAng + lean;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255,190,90,0.8)';
    ctx.beginPath();
    ctx.arc(hF[0] + Math.cos(a) * 24, hF[1] + Math.sin(a) * 24, 6 + p.muzzle * 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawBody(ctx, id) {
  // vela rechoncha: cilindro de cera
  const body = (c, inf) => {
    c.beginPath();
    c.moveTo(-14 - inf, 2 + inf);
    c.lineTo(-15 - inf, -30);
    c.quadraticCurveTo(0, -36 - inf, 16 + inf, -30);
    c.lineTo(15 + inf, 2 + inf);
    c.quadraticCurveTo(0, 6 + inf, -14 - inf, 2 + inf);
    c.closePath();
  };
  shaded(ctx, body, BPAL.wax, BPAL.waxSh, 2.6, { k: 0.5 });
  // chaleco de punto a rayas
  const vest = (c, inf) => {
    c.beginPath();
    c.moveTo(-14.5 - inf, -2);
    c.lineTo(-15 - inf, -27);
    c.lineTo(-4, -30);
    c.lineTo(1, -16);
    c.lineTo(6, -30);
    c.lineTo(15.5 + inf, -27);
    c.lineTo(15 + inf, -2);
    c.quadraticCurveTo(0, 2 + inf, -14.5 - inf, -2);
    c.closePath();
  };
  shaded(ctx, vest, BPAL.vest, BPAL.vestSh, 2.2, {
    k: 0.4,
    hl: (c) => {
      c.save();
      vest(c, 0);
      c.clip();
      c.strokeStyle = BPAL.vestStripe;
      c.lineWidth = 1.6;
      for (const y of [-22, -14, -6]) {
        c.beginPath();
        c.moveTo(-16, y);
        c.lineTo(16, y + 1);
        c.stroke();
      }
      c.restore();
    },
  });
  // pajarita
  shaded(
    ctx,
    (c, inf) => {
      c.beginPath();
      c.moveTo(1, -29);
      c.lineTo(-7 - inf, -33 - inf);
      c.lineTo(-7 - inf, -25 + inf);
      c.closePath();
      c.moveTo(1, -29);
      c.lineTo(9 + inf, -33 - inf);
      c.lineTo(9 + inf, -25 + inf);
      c.closePath();
    },
    BPAL.bow,
    BPAL.bowSh,
    1.6,
    { k: 0.2 }
  );
  shaded(ctx, ell(1, -29, 2.4, 2.4, 0, id + 3), BPAL.bow, BPAL.bowSh, 1.2, { k: 0.1 });
  // gotas de cera que se escurren
  for (const [dx, len] of [
    [-12, 9],
    [12, 6],
  ]) {
    shaded(
      ctx,
      (c, inf) => {
        c.beginPath();
        c.moveTo(dx - 3 - inf, -33);
        c.lineTo(dx - 2.5 - inf, -33 + len);
        c.arc(dx, -33 + len, 2.5 + inf, Math.PI, 0, true);
        c.lineTo(dx + 3 + inf, -33);
        c.closePath();
      },
      BPAL.wax,
      BPAL.waxSh,
      1.6,
      { k: 0.2 }
    );
  }
}

function drawHeadP(ctx, face, glow, id, t, p) {
  const tt = t24(t);
  // llama-pelo sobre la mecha
  const fl = Math.sin(tt * 17) * 0.12 + Math.sin(tt * 7) * 0.08;
  const h = 22 + glow * 14;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(2, -22);
  ctx.quadraticCurveTo(3, -27, 1, -31);
  ctx.stroke();
  ctx.save();
  ctx.translate(1, -30);
  ctx.rotate(fl - (p.lean || 0) * 0.8 - (p.antX || 0) * 0.02);
  const flame = (c, inf) => {
    c.beginPath();
    c.moveTo(0, 2 + inf);
    c.bezierCurveTo(-12 - inf, 0, -8 - inf, -h * 0.6, 0, -h - inf);
    c.bezierCurveTo(4, -h * 0.7, 12 + inf, -h * 0.5, 9 + inf, -4);
    c.quadraticCurveTo(7, 2 + inf, 0, 2 + inf);
    c.closePath();
  };
  shaded(ctx, flame, BPAL.flame, BPAL.flameSh, 2.2, {
    k: 0.5,
    hl: (c) => {
      c.fillStyle = BPAL.flameHot;
      c.beginPath();
      c.ellipse(0, -h * 0.3, 3.5, h * 0.22, 0.1, 0, Math.PI * 2);
      c.fill();
    },
  });
  ctx.restore();

  // cima de la vela: cabeza redondeada de cera
  const head = (c, inf) => {
    c.beginPath();
    c.moveTo(-17 - inf, 14 + inf);
    c.lineTo(-18 - inf, -6);
    c.quadraticCurveTo(-17 - inf, -22 - inf, 2, -23 - inf);
    c.quadraticCurveTo(21 + inf, -22 - inf, 22 + inf, -6);
    c.lineTo(21 + inf, 14 + inf);
    c.quadraticCurveTo(2, 20 + inf, -17 - inf, 14 + inf);
    c.closePath();
  };
  shaded(ctx, head, BPAL.wax, BPAL.waxSh, 2.8, { k: 0.6, hl: (c) => hiDot(c, -9, -13, 5, 2.4, -0.4, 0.7) });
  // charquito de cera alrededor de la mecha
  ctx.fillStyle = BPAL.waxSh;
  ctx.beginPath();
  ctx.ellipse(2, -20, 7, 2, 0, 0, Math.PI * 2);
  ctx.fill();

  // ojos (mismo vocabulario de expresiones que Chispa)
  const look = face.look || [0.4, 0];
  drawEye(ctx, 4.6, -2.5, 5.6, 9.2, face.eyes, look, id + 100, -1, t, BPAL.wax);
  drawEye(ctx, 14.6, -2.5, 4.9, 8.6, face.eyesR || face.eyes, look, id + 110, 1, t, BPAL.wax);
  ctx.save();
  ctx.translate(0, 2);
  drawBrows(ctx, face.brows || 'neutral', face.eyes, id);
  ctx.translate(0, 1);
  drawMouth(ctx, face.mouth || 'smile', id, t);
  ctx.restore();
  // coloretes y nariz de gota de cera
  ctx.fillStyle = 'rgba(226,104,90,0.35)';
  ctx.beginPath();
  ctx.ellipse(1, 10, 4.4, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();
  shaded(ctx, ell(22, 6, 3.8, 4.4, 0.2, id + 200), BPAL.nose, BPAL.noseSh, 1.6, { k: 0.3, hl: (c) => hiDot(c, 21, 4.4, 1.3, 0.9, -0.4, 0.9) });

  // visera verde de proyeccionista
  ctx.save();
  ctx.globalAlpha = 1;
  shaded(
    ctx,
    (c, inf) => {
      c.beginPath();
      c.moveTo(-18 - inf, -12);
      c.quadraticCurveTo(2, -18 - inf, 22 + inf, -12);
      c.lineTo(34 + inf, -8 + inf);
      c.quadraticCurveTo(10, -6 + inf, -18 - inf, -7 + inf);
      c.closePath();
    },
    BPAL.visor,
    null,
    2
  );
  ctx.strokeStyle = BPAL.visorRim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-18, -12);
  ctx.quadraticCurveTo(2, -18, 22, -12);
  ctx.stroke();
  ctx.restore();
}
