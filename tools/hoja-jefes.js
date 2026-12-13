// Hojas de modelo de los jefes (?who=nubarrona | espantajo). Herramienta: no entra en el build.
import { boil } from '../src/engine/ink.js';
import { drawNubarrona, NPAL } from '../src/game/nubarrona_art.js';
import { drawEspantajo, drawCrow, drawCob, drawPopcorn, strawTuft, EPAL } from '../src/game/espantajo_art.js';

const who = new URLSearchParams(location.search).get('who') || 'nubarrona';
const W = 2400;
const H = 1700;
const cv = document.getElementById('sheet');
cv.width = W;
cv.height = H;
const ctx = cv.getContext('2d');
boil.amount = 0.6;
boil.update(0);
const INKC = '#2a1d12';

paper();

if (who === 'nubarrona') nubarrona();
else espantajo();
document.title = 'listo';

function nubarrona() {
  header('DOÑA NUBARRONA', 'Jefa 1 · «La tormenta de la Plaza del Reloj»', 'Nube de tormenta presumida: sombrerito con velo, perlas, pestañas y labios pintados');
  section('1 · MODELO', 60, 210);
  at(560, 560, 1.75, () => drawNubarrona(ctx, 0, 0, 1, { t: 0.2, mood: 'smug', hat: true, look: [-0.5, 0.3], id: 1 }));
  note(['Silueta de 8 bultos; tinta más gruesa abajo-derecha', 'Cada bulto iluminado desde arriba-izquierda', 'Vientre de lluvia más oscuro; collar de perlas', 'Brazos de manguera con guantes de 4 dedos'], 120, 860);

  section('2 · FASE 2 (enfadada) Y FASE 3 (dos nubecillas)', 1100, 210);
  at(1420, 520, 1.15, () => drawNubarrona(ctx, 0, 0, 1, { t: 0.4, mood: 'angry', dark: true, arms: 'up', hat: true, look: [-0.6, 0.4], id: 2 }));
  at(1960, 430, 0.62, () => drawNubarrona(ctx, 0, 0, 1, { t: 0.6, mood: 'angry', dark: true, arms: 'flap', hat: true, look: [-1, 0.3], id: 3 }));
  at(2200, 620, 0.62, () => drawNubarrona(ctx, 0, 0, 1, { t: 0.9, mood: 'shout', dark: true, arms: 'flap', bow: true, look: [-1, 0.3], id: 4 }));

  section('3 · EXPRESIONES Y GESTOS', 60, 990);
  const moods = [
    ['Presumida', { mood: 'smug', arms: 'rest' }],
    ['Soplando', { mood: 'blow', arms: 'blow' }],
    ['Escupe lluvia', { mood: 'smug', mouth: 1, arms: 'blow' }],
    ['Enfadada', { mood: 'angry', arms: 'rest', dark: true }],
    ['¡Grita!', { mood: 'shout', arms: 'up', dark: true }],
    ['Estrujándose', { mood: 'angry', arms: 'wring', dark: true }],
    ['¡Ay!', { mood: 'wince', arms: 'flap' }],
    ['K.O.', { mood: 'ko', mouth: 0.5 }],
  ];
  moods.forEach(([n, o], i) => {
    const x = 180 + i * 290;
    at(x, 1250, 0.68, () => drawNubarrona(ctx, 0, 0, 1, { t: 0.3 + i * 0.1, hat: true, look: [-0.4, 0.3], id: 20 + i * 5, ...o }));
    text(n, x, 1420, 22, INKC, 'center', 'bold');
  });

  section('4 · PALETA', 60, 1480);
  swatches([['Nube', NPAL.cloud], ['Nube sombra', NPAL.cloudSh], ['Nube brillo', NPAL.cloudHl], ['Tormenta', NPAL.dark], ['Tormenta sombra', NPAL.darkSh], ['Labios', NPAL.lips], ['Sombrero', NPAL.hat], ['Flor', NPAL.flower], ['Perla', NPAL.pearl]], 80, 1510);
}

function espantajo() {
  header('SARGENTO ESPANTAJO', 'Jefe 2 · «La instrucción del Maizal»', 'Espantapájaros sargento: cabeza de saco, nariz de botón, bigote de paja y gorra de plato');
  section('1 · MODELO', 60, 210);
  at(430, 900, 2.0, () => drawEspantajo(ctx, 0, 0, 1, { t: 0.2, pose: 'idle', mood: 'stern', crow: true, look: [0.6, 0.1], id: 1 }));
  note(['Un palo por pierna; los brazos cuelgan del travesaño', 'Saco de arpillera con trama y costura', 'Galones y chapa de botella por medalla', 'El cabo cuervo vive en su gorra (fase 1)'], 80, 960);

  section('2 · POSES', 920, 210);
  const poses = [
    ['Lanza (carga)', { pose: 'throw', k: 0.45, mood: 'stern' }],
    ['Lanza (suelta)', { pose: 'throw', k: 0.9, mood: 'shout', mouth: 0.8 }],
    ['¡Firmes!', { pose: 'salute', mood: 'shout' }],
    ['Silbido', { pose: 'whistle', mood: 'smug' }],
    ['¡Grita!', { pose: 'shout', mood: 'shout' }],
  ];
  poses.forEach(([n, o], i) => {
    const x = 1040 + i * 280;
    at(x, 640, 1.05, () => drawEspantajo(ctx, 0, 0, 1, { t: 0.3 + i * 0.2, crow: i === 0, look: [0.7, 0.1], id: 10 + i * 9, ...o }));
    text(n, x, 680, 22, INKC, 'center', 'bold');
  });
  section('3 · FASE 3: MOLINILLO (sin guerrera) Y K.O.', 920, 760);
  at(1100, 1180, 1.05, () => drawEspantajo(ctx, 0, 0, 1, { t: 0.5, pose: 'spin', spin: 0.5, jacket: false, mood: 'shout', id: 70 }));
  at(1400, 1180, 1.05, () => drawEspantajo(ctx, 0, 0, 1, { t: 0.7, pose: 'shout', jacket: false, mood: 'stern', id: 80 }));
  at(1720, 1180, 1.05, () => drawEspantajo(ctx, 0, 0, 1, { t: 0.9, pose: 'slump', mood: 'ko', id: 90 }));
  text('girando', 1100, 1220, 20, INKC, 'center', 'italic');
  text('aterrizaje', 1400, 1220, 20, INKC, 'center', 'italic');
  text('derrota', 1720, 1220, 20, INKC, 'center', 'italic');

  section('4 · CUERVOS CADETES', 1940, 760);
  [['posado', { perched: true }], ['volando', {}], ['¡aviso!', { eyes: 'wide' }], ['en picado', { eyes: 'half', rot: 0.6 }]].forEach(([n, o], i) => {
    const x = 2020 + (i % 2) * 190;
    const y = 880 + Math.floor(i / 2) * 170;
    at(x, y, 2.2, () => drawCrow(ctx, 0, 0, 1, { t: 0.2 + i * 0.13, id: 200 + i * 20, flip: -1, look: [1, 0.2], ...o }));
    text(n, x, y + 70, 18, INKC, 'center', 'italic');
  });

  section('5 · PROYECTILES', 60, 1300);
  at(140, 1400, 3, () => drawCob(ctx, 0, 0, 1, 300, -0.3));
  text('mazorca', 140, 1460, 18, INKC, 'center', 'italic');
  at(330, 1400, 3, () => drawPopcorn(ctx, 0, 0, 8, 310));
  text('palomitas', 330, 1460, 18, INKC, 'center', 'italic');
  at(560, 1400, 2.6, () => {
    for (let i = 0; i < 5; i++) strawTuft(ctx, -26, -6 + i * 3, 0, 52, 1, 320 + i * 7, 0);
  });
  text('haz de paja', 600, 1460, 18, INKC, 'center', 'italic');

  section('6 · PALETA', 60, 1520);
  swatches([['Guerrera', EPAL.jacket], ['Guerrera sombra', EPAL.jacketSh], ['Saco', EPAL.sack], ['Saco sombra', EPAL.sackSh], ['Paja', EPAL.straw], ['Paja sombra', EPAL.strawSh], ['Botón', EPAL.button], ['Latón', EPAL.brass], ['Cuervo', EPAL.crow]], 80, 1550);
}

// ---------------------------------------------------------------------------
function paper() {
  ctx.fillStyle = '#f2e7cc';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(90,140,190,0.12)';
  ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 40) line(x, 0, x, H);
  for (let y = 0; y < H; y += 40) line(0, y, W, y);
  ctx.fillStyle = '#2b2118';
  for (const x of [W / 2 - 160, W / 2, W / 2 + 160]) {
    ctx.beginPath();
    ctx.ellipse(x, 26, x === W / 2 ? 14 : 22, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function header(name, sub, sub2) {
  text(name, 60, 120, 84, INKC, 'left', 'bold');
  ctx.font = 'bold 84px Georgia, serif';
  const w = ctx.measureText(name).width;
  text(`Hoja de modelo · ${sub}`, 100 + w, 96, 28, INKC, 'left', 'italic');
  text(sub2 + ' · Diseño original', 100 + w, 130, 20, '#7a5a3a', 'left', 'italic');
  ctx.fillStyle = INKC;
  ctx.fillRect(60, 160, W - 120, 4);
}

function swatches(list, x0, y0) {
  list.forEach(([n, c], i) => {
    const x = x0 + i * 250;
    ctx.fillStyle = c;
    ctx.fillRect(x, y0, 56, 56);
    ctx.strokeStyle = INKC;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y0, 56, 56);
    text(n, x + 66, y0 + 24, 17, INKC, 'left');
    text(c, x + 66, y0 + 46, 14, '#7a5a3a', 'left');
  });
}

function at(x, y, s, fn) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  fn();
  ctx.restore();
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
