// Hoja de modelo y poses de Chispa (herramienta: no forma parte del build del juego).
import { boil } from '../src/engine/ink.js';
import { drawChispa, drawHead, drawGlove, drawBoot, PAL } from '../src/game/chispa_art.js';
import { ChispaAnim } from '../src/game/chispa_anim.js';

const W = 2400;
const H = 2200;
const cv = document.getElementById('sheet');
cv.width = W;
cv.height = H;
const ctx = cv.getContext('2d');
boil.amount = 0.6;
boil.update(0);

const INKC = '#2a1d12';
const BLUE = 'rgba(70,120,190,0.55)';

// ---------- papel de animación ----------
ctx.fillStyle = '#f2e7cc';
ctx.fillRect(0, 0, W, H);
ctx.strokeStyle = 'rgba(90,140,190,0.12)';
ctx.lineWidth = 1;
for (let x = 0; x < W; x += 40) line(x, 0, x, H);
for (let y = 0; y < H; y += 40) line(0, y, W, y);
// manchas de papel viejo
for (let i = 0; i < 60; i++) {
  ctx.fillStyle = `rgba(150,110,60,${Math.random() * 0.05})`;
  ctx.beginPath();
  ctx.arc(Math.random() * W, Math.random() * H, 20 + Math.random() * 120, 0, Math.PI * 2);
  ctx.fill();
}
// perforaciones de la hoja de animación
ctx.fillStyle = '#2b2118';
for (const x of [W / 2 - 160, W / 2, W / 2 + 160]) {
  ctx.beginPath();
  ctx.ellipse(x, 26, x === W / 2 ? 14 : 22, 9, 0, 0, Math.PI * 2);
  ctx.fill();
}

// ---------- cabecera ----------
text('CHISPA', 60, 110, 92, INKC, 'left', 'bold');
text('Hoja de modelo y poses · «¡Chispa! La Función de Medianoche» · v0.2', 420, 92, 30, INKC, 'left', 'italic');
text('Luciérnaga acomodadora del Cine de Villa Farolillo · Diseño original', 420, 128, 22, '#7a5a3a', 'left', 'italic');
ctx.fillStyle = INKC;
ctx.fillRect(60, 150, W - 120, 4);

// ---------- 1. Construcción ----------
section('1 · CONSTRUCCIÓN', 60, 200);
const idle = poseFor({ onGround: true, vx: 0, vy: 0 }, 0.3);
drawConstruction(300, 770, 4.0);

// ---------- 2. Modelo final + alturas ----------
section('2 · MODELO (3/4)', 640, 200);
heightChart(700, 770, 4.0);
at(950, 770, 4.0, 1, () => drawChispa(ctx, idle, { t: 0.3, id: 1, halo: 0.35 }));
note(['Cabeza grande: ½ de la altura del cuerpo', 'Cuerpo de pera bajo la chaqueta', 'Farol detrás: luz cálida que respira'], 700, 840);

// de espaldas a la izquierda (volteado)
at(1340, 770, 4.0, -1, () => drawChispa(ctx, poseFor({ onGround: true, vx: 0, vy: 0, wave: true }, 0.75), { t: 0.75, id: 2, halo: 0.35 }));
text('saludo (vista volteada)', 1300, 820, 20, '#7a5a3a', 'center', 'italic');

// ---------- 3. Paleta ----------
section('3 · PALETA', 1600, 200);
const sw = [
  ['Tinta', PAL.ink],
  ['Brillo tinta', PAL.sheen],
  ['Cara', PAL.mask],
  ['Cara sombra', PAL.maskSh],
  ['Chaqueta', PAL.jacket],
  ['Chaqueta sombra', PAL.jacketSh],
  ['Oro', PAL.gold],
  ['Oro sombra', PAL.goldSh],
  ['Farol', PAL.lantern],
  ['Farol núcleo', PAL.lanternHot],
  ['Farol borde', PAL.lanternSh],
  ['Guante', PAL.glove],
  ['Guante sombra', PAL.gloveSh],
  ['Bota', PAL.boot],
  ['Nariz', PAL.nose],
  ['Boca', PAL.mouth],
];
sw.forEach(([n, c], i) => {
  const x = 1610 + (i % 4) * 185;
  const y = 250 + Math.floor(i / 4) * 92;
  ctx.fillStyle = c;
  ctx.fillRect(x, y, 56, 56);
  ctx.strokeStyle = INKC;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, 56, 56);
  text(n, x + 66, y + 24, 17, INKC, 'left');
  text(c, x + 66, y + 46, 14, '#7a5a3a', 'left');
});
note(
  ['Línea más gruesa en el contorno y en el lado de sombra (abajo-derecha)', 'Relleno plano en 2 tonos + brillos; luz desde arriba-izquierda', 'Paleta armonizada con los fondos de acuarela'],
  1610,
  700
);

// ---------- 4. Ciclo de carrera ----------
section('4 · CORRER (ciclo de 12 dibujos, se muestran 6) · smears en las botas', 60, 960);
for (let i = 0; i < 6; i++) {
  const ph = i / 6;
  const pose = poseFor({ onGround: true, vx: 265, vy: 0 }, 0.5, (a) => (a.runPhase = ph));
  at(170 + i * 175, 1320, 2.5, 1, () => drawChispa(ctx, pose, { t: 0.5 + i * 0.04, id: 10 + i, halo: 0.35 }));
  text(`${i * 2 + 1}`, 170 + i * 175, 1355, 18, '#7a5a3a', 'center', 'italic');
}
groundLine(80, 1320, 1100);

// ---------- 5. Salto, dash ----------
section('5 · SALTO (anticipación · subida · caída · aterrizaje) Y DASH', 1240, 960);
const jumpA = poseFor({ onGround: true, vx: 0, vy: 0 }, 0.2, (a) => a.fire('land', 0.16), 0.03);
const jumpB = poseFor({ onGround: false, vx: 0, vy: -600 }, 0.05);
const jumpC = poseFor({ onGround: false, vx: 0, vy: 400 }, 0.4);
const jumpD = poseFor({ onGround: true, vx: 0, vy: 0 }, 0.2, (a) => a.fire('land', 0.16), 0.02);
const dash = poseFor({ onGround: true, vx: 640, vy: 0, dashing: true }, 0.1);
[
  [jumpA, 1330, 1320],
  [jumpB, 1500, 1280],
  [jumpC, 1670, 1260],
  [jumpD, 1840, 1320],
].forEach(([p, x, y], i) => at(x, y, 2.5, 1, () => drawChispa(ctx, p, { t: 0.2, id: 20 + i, halo: 0.35 })));
// dash con fantasmas y líneas de velocidad
for (let g = 3; g >= 1; g--) at(2120 - g * 34, 1320, 2.5, 1, () => ghost(dash, 0.12 * (4 - g)));
speedLines(1960, 1230, 90);
at(2140, 1320, 2.5, 1, () => drawChispa(ctx, dash, { t: 0.2, id: 30, halo: 0.35 }));
groundLine(1260, 1320, 1080);

// ---------- 6. Acción ----------
section('6 · ACCIÓN', 60, 1420);
const shoot = poseFor({ onGround: true, vx: 0, vy: 0, shooting: true, aim: [1, 0] }, 0.3, (a) => a.fire('shot', 0.09), 0.03);
const shootUp = poseFor({ onGround: true, vx: 0, vy: 0, shooting: true, aim: [0.7, -0.7] }, 0.3);
const duck = poseFor({ onGround: true, vx: 0, vy: 0, duck: true, shooting: true, aim: [1, 0] }, 0.3, (a) => a.fire('shot', 0.09), 0.03);
const hurt = poseFor({ onGround: true, vx: 0, vy: 0 }, 0.2, (a) => a.fire('hurt'), 0.12);
const flash = poseFor({ onGround: true, vx: 0, vy: 0, flashing: true, meter: 0.6 }, 0.2);
const flashHit = poseFor({ onGround: true, vx: 0, vy: 0, meter: 0.8 }, 0.2, (a) => a.fire('flashHit'), 0.1);
const sup = poseFor({ onGround: true, vx: 0, vy: 0, meter: 1 }, 0.2, (a) => a.fire('super'), 0.4);
const vic = poseFor({ onGround: true, vx: 0, vy: 0, victory: true }, 0.12);
const def = poseFor({ onGround: true, vx: 0, vy: 0, dead: true }, 0.3);
const acts = [
  [shoot, 'Disparo', 1.0],
  [shootUp, 'Disparo diagonal', 1.0],
  [duck, 'Agachado', 1.0],
  [hurt, 'Golpe', 1.0],
  [flash, 'Destello', 0.6],
  [flashHit, '¡Absorbido!', 0.8],
  [sup, 'Fogonazo', 1],
  [vic, 'Victoria', 1],
  [def, 'Derrota', 0.1],
];
acts.forEach(([p, label], i) => {
  const x = 170 + i * 250;
  const y = 1790;
  if (label === 'Destello') ring(x - 20, y - 110, 110);
  if (label === 'Fogonazo') burst(x - 10, y - 140, 160);
  at(x, y, 2.5, 1, () => drawChispa(ctx, p, { t: 0.3, id: 40 + i, halo: 0.35 }));
  if (label === 'Derrota') dizzyStars(x + 10, y - 160);
  text(label, x, y + 40, 22, INKC, 'center', 'bold');
});
groundLine(80, 1790, W - 160);

// ---------- 7. Expresiones ----------
section('7 · EXPRESIONES', 60, 1890);
const faces = [
  ['Contento', { eyes: 'open', brows: 'neutral', mouth: 'smile', look: [0.4, 0] }],
  ['Decidido', { eyes: 'half', brows: 'determined', mouth: 'grit', look: [1, 0] }],
  ['¡Vamos!', { eyes: 'open', brows: 'determined', mouth: 'grin', look: [0.9, 0] }],
  ['Sorpresa', { eyes: 'wide', brows: 'up', mouth: 'o', look: [0.2, -0.4] }],
  ['¡Ay!', { eyes: 'x', brows: 'worried', mouth: 'yell', look: [0, 0] }],
  ['Pícaro', { eyes: 'open', eyesR: 'happy', brows: 'sly', mouth: 'grin', look: [0.6, -0.2] }],
  ['Feliz', { eyes: 'happy', brows: 'up', mouth: 'open', look: [0, 0] }],
  ['Preocupado', { eyes: 'open', brows: 'worried', mouth: 'frown', look: [-0.6, 0.3] }],
  ['Mareado', { eyes: 'spiral', brows: 'worried', mouth: 'wavy', look: [0, 0] }],
];
faces.forEach(([n, f], i) => {
  const x = 150 + i * 200;
  at(x, 2060, 2.6, 1, () => drawHead(ctx, f, { id: 900 + i * 40, t: 0.4 }));
  text(n, x + 10, 2150, 20, INKC, 'center', 'bold');
});

// ---------- 8. Guantes y botas ----------
section('8 · GUANTES (4 dedos) Y BOTAS', 1880, 1890);
['fist', 'open', 'point', 'thumb', 'wave'].forEach((k, i) => {
  const x = 1910 + (i % 3) * 140;
  const y = 1980 + Math.floor(i / 3) * 95;
  at(x, y, 3, 1, () => drawGlove(ctx, 0, 0, i === 3 || i === 4 ? -0.3 : 0, k, 1, 1, 700 + i * 30));
});
at(2250, 2070, 3.2, 1, () => drawBoot(ctx, 0, 0, 0, 1, 800));

// firma
text('Todo el arte se genera por código en el juego · Hoja generada por tools/hoja-modelo.js', W - 60, H - 14, 16, '#7a5a3a', 'right', 'italic');
document.title = 'listo';

// ======================================================================
function poseFor(st, time, setup, evAt) {
  const a = new ChispaAnim();
  const full = { onGround: true, vx: 0, vy: 0, aim: [1, 0], meter: 0.5, ...st };
  a.blinkT = 99;
  if (setup && evAt === undefined) setup(a);
  let p;
  // dejar que la mezcla entre estados termine y luego avanzar al instante pedido
  const steps = Math.max(1, Math.round(time * 60));
  for (let i = 0; i < steps; i++) {
    if (setup && evAt !== undefined && i === steps - Math.round(evAt * 60) - 1) setup(a);
    p = a.update(1 / 60, full);
  }
  if (setup && evAt === undefined && st.vx) {
    setup(a);
    a.lastFrame = -1;
    p = a.update(0.0001, full);
  }
  return JSON.parse(JSON.stringify(p));
}

function at(x, y, s, flip, fn) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * flip, s);
  fn();
  ctx.restore();
}

function ghost(p, a) {
  ctx.save();
  ctx.globalAlpha = a;
  ctx.scale(p.sx, p.sy);
  ctx.fillStyle = '#f0b64a';
  ctx.beginPath();
  ctx.ellipse(p.hipX - 6, -40, 20, 20, 0.4, 0, Math.PI * 2);
  ctx.ellipse(p.hipX + 14, -66, 24, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function speedLines(x, y, len) {
  ctx.strokeStyle = INKC;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) line(x - i * 8, y + i * 18, x - i * 8 + len, y + i * 18);
}

function ring(x, y, r) {
  ctx.save();
  ctx.strokeStyle = 'rgba(240,180,60,0.9)';
  ctx.lineWidth = 5;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    line(x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(a) * (r + 26), y + Math.sin(a) * (r + 26));
  }
  ctx.restore();
}

function burst(x, y, r) {
  ctx.save();
  ctx.fillStyle = 'rgba(255,226,120,0.55)';
  ctx.strokeStyle = INKC;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const rr = i % 2 ? r * 0.55 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function dizzyStars(x, y) {
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.3;
    star(x + Math.cos(a) * 60, y + Math.sin(a) * 16, 14);
  }
}

function star(x, y, r) {
  ctx.fillStyle = PAL.gold;
  ctx.strokeStyle = INKC;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
    const rr = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawConstruction(x, y, s) {
  // lápiz azul: línea de acción, formas básicas y guías
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = BLUE;
  ctx.lineWidth = 0.8;
  const hip = [0, -26];
  // línea de acción
  ctx.beginPath();
  ctx.moveTo(-4, 2);
  ctx.quadraticCurveTo(6, -40, 2, -95);
  ctx.stroke();
  // cabeza
  circle(2.5, -71, 23);
  line(2.5 - 23, -71, 2.5 + 23, -71);
  ctx.beginPath();
  ctx.ellipse(2.5, -71, 9, 23, 0, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  // pera del torso
  ctx.beginPath();
  ctx.moveTo(0, hip[1] - 31);
  ctx.bezierCurveTo(9, hip[1] - 31, 14.5, hip[1] - 13, 13.5, hip[1] - 3);
  ctx.bezierCurveTo(12.5, hip[1] + 3.5, -12.5, hip[1] + 3.5, -13.5, hip[1] - 3);
  ctx.bezierCurveTo(-14.5, hip[1] - 13, -9, hip[1] - 31, 0, hip[1] - 31);
  ctx.stroke();
  // farol
  ctx.beginPath();
  ctx.ellipse(-16, -31, 17.5, 13.5, -0.45, 0, Math.PI * 2);
  ctx.stroke();
  // piernas y brazos (mangueras)
  ctx.beginPath();
  ctx.moveTo(4, -26);
  ctx.quadraticCurveTo(8, -14, 7, -5);
  ctx.moveTo(-4, -26);
  ctx.quadraticCurveTo(-7, -14, -6, -5);
  ctx.moveTo(4.5, -50);
  ctx.quadraticCurveTo(16, -42, 12, -33);
  ctx.stroke();
  circle(7, -1, 7);
  circle(-6, -1, 6);
  circle(18, -33, 7);
  // suelo
  line(-30, 0, 30, 0);
  ctx.restore();
  text('línea de acción + formas básicas', x, y + 40, 18, '#4a6ea0', 'center', 'italic');
}

function heightChart(x, y, s) {
  ctx.save();
  ctx.strokeStyle = 'rgba(42,29,18,0.4)';
  ctx.setLineDash([8, 8]);
  ctx.lineWidth = 2;
  const marks = [
    [0, 'suelo'],
    [-48, '1 cabeza'],
    [-94, '2 cabezas'],
    [-118, 'antenas'],
  ];
  for (const [u, l] of marks) {
    line(x - 20, y + u * s, x + 560, y + u * s);
    text(l, x - 26, y + u * s + 6, 16, '#7a5a3a', 'right', 'italic');
  }
  ctx.restore();
}

function groundLine(x, y, w) {
  ctx.strokeStyle = 'rgba(42,29,18,0.35)';
  ctx.lineWidth = 2;
  line(x, y + 2, x + w, y + 2);
}

function section(t, x, y) {
  text(t, x, y, 26, '#b93b2c', 'left', 'bold');
}

function note(lines, x, y) {
  lines.forEach((l, i) => text('· ' + l, x, y + i * 26, 18, INKC, 'left', 'italic'));
}

function text(t, x, y, size, color, align = 'left', style = '') {
  ctx.font = `${style} ${size}px Georgia, serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(t, x, y);
}

function line(a, b, c, d) {
  ctx.beginPath();
  ctx.moveTo(a, b);
  ctx.lineTo(c, d);
  ctx.stroke();
}

function circle(x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
}
