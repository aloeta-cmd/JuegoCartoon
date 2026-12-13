// Hojas de modelo de los jefes (?who=nubarrona | espantajo). Herramienta: no entra en el build.
import { boil } from '../src/engine/ink.js';
import { drawNubarrona, NPAL } from '../src/game/nubarrona_art.js';
import { drawEspantajo, drawCrow, drawCob, drawPopcorn, strawTuft, EPAL } from '../src/game/espantajo_art.js';
import { drawPolilla, drawNote, PPAL } from '../src/game/polilla_art.js';
import { drawPabilo, BPAL } from '../src/game/pabilo_art.js';
import { ChispaAnim } from '../src/game/chispa_anim.js';
import { drawChispa } from '../src/game/chispa_art.js';
import { drawHollin, drawVeleta, drawMoth, drawTicket, drawFarol, TPAL } from '../src/game/tejados_art.js';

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
else if (who === 'polilla') polilla();
else if (who === 'pabilo') pabilo();
else if (who === 'tejados') tejados();
else if (who === 'reparto') reparto();
else espantajo();
document.title = 'listo';

function nubarrona() {
  header('DOÑA NUBARRONA', 'Jefa 1 · «La tormenta de la Plaza del Reloj»', 'Nube de tormenta presumida: sombrerito con velo, perlas, pestañas y labios pintados');
  section('1 · MODELO', 60, 210);
  at(560, 560, 1.75, () => drawNubarrona(ctx, 0, 0, 1, { t: 0.2, mood: 'smug', hat: true, look: [-0.5, 0.3], id: 1 }));
  note(
    [
      'Silueta de 8 bultos; tinta más gruesa abajo-derecha',
      'Cada bulto iluminado desde arriba-izquierda',
      'Vientre de lluvia más oscuro; collar de perlas',
      'Brazos de manguera con guantes de 4 dedos',
    ],
    120,
    860
  );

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
  swatches(
    [
      ['Nube', NPAL.cloud],
      ['Nube sombra', NPAL.cloudSh],
      ['Nube brillo', NPAL.cloudHl],
      ['Tormenta', NPAL.dark],
      ['Tormenta sombra', NPAL.darkSh],
      ['Labios', NPAL.lips],
      ['Sombrero', NPAL.hat],
      ['Flor', NPAL.flower],
      ['Perla', NPAL.pearl],
    ],
    80,
    1510
  );
}

function espantajo() {
  header('SARGENTO ESPANTAJO', 'Jefe 2 · «La instrucción del Maizal»', 'Espantapájaros sargento: cabeza de saco, nariz de botón, bigote de paja y gorra de plato');
  section('1 · MODELO', 60, 210);
  at(430, 900, 2.0, () => drawEspantajo(ctx, 0, 0, 1, { t: 0.2, pose: 'idle', mood: 'stern', crow: true, look: [0.6, 0.1], id: 1 }));
  note(
    ['Un palo por pierna; los brazos cuelgan del travesaño', 'Saco de arpillera con trama y costura', 'Galones y chapa de botella por medalla', 'El cabo cuervo vive en su gorra (fase 1)'],
    80,
    960
  );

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
  [
    ['posado', { perched: true }],
    ['volando', {}],
    ['¡aviso!', { eyes: 'wide' }],
    ['en picado', { eyes: 'half', rot: 0.6 }],
  ].forEach(([n, o], i) => {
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
  swatches(
    [
      ['Guerrera', EPAL.jacket],
      ['Guerrera sombra', EPAL.jacketSh],
      ['Saco', EPAL.sack],
      ['Saco sombra', EPAL.sackSh],
      ['Paja', EPAL.straw],
      ['Paja sombra', EPAL.strawSh],
      ['Botón', EPAL.button],
      ['Latón', EPAL.brass],
      ['Cuervo', EPAL.crow],
    ],
    80,
    1550
  );
}

function poseOf(st, secs = 0.6, ev) {
  const a = new ChispaAnim();
  const base = { onGround: true, vx: 0, vy: 0, duck: false, dashing: false, shooting: false, aim: [1, 0], flashing: false, meter: 0.6, dead: false, victory: false, wave: false };
  let p;
  for (let i = 0; i < secs * 60; i++) {
    if (ev && i === Math.floor(secs * 60) - 6) a.fire(ev);
    p = a.update(1 / 60, { ...base, ...st });
  }
  return p;
}

function pabilo() {
  header('PABILO', 'Jugador 2 · el proyeccionista del Cine Farolillo', 'Velita de cera con llama por pelo, visera de celuloide, chaleco de punto y pajarita');
  section('1 · MODELO', 60, 210);
  at(420, 900, 6, () => drawPabilo(ctx, poseOf({}), { t: 0.2 }));
  note(
    ['Mismo esqueleto de poses que Chispa: se animan juntos', 'La llama crece con el medidor de luz', 'Gotas de cera que se escurren por el cuerpo', 'Visera verde translúcida de proyeccionista'],
    80,
    980
  );
  section('2 · POSES', 900, 210);
  const poses = [
    ['Corre', { vx: 260 }, 0.5],
    ['Salta', { onGround: false, vy: -500 }, 0.3],
    ['Dispara', { shooting: true }, 0.4],
    ['Agachado', { duck: true }, 0.4],
    ['Dash', { dashing: true, vx: 640 }, 0.2],
    ['Destello', { flashing: true }, 0.3],
    ['Victoria', { victory: true }, 1.2],
    ['Apagado', { dead: true }, 1.2],
  ];
  poses.forEach(([n, st, secs], i) => {
    const x = 1010 + (i % 4) * 330;
    const y = 640 + Math.floor(i / 4) * 520;
    at(x, y, 3.4, () => drawPabilo(ctx, poseOf(st, secs), { t: 0.3 + i * 0.2 }));
    text(n, x, y + 50, 22, INKC, 'center', 'bold');
  });
  section('3 · PALETA', 60, 1520);
  swatches(
    [
      ['Cera', BPAL.wax],
      ['Cera sombra', BPAL.waxSh],
      ['Chaleco', BPAL.vest],
      ['Chaleco sombra', BPAL.vestSh],
      ['Rayas', BPAL.vestStripe],
      ['Pajarita', BPAL.bow],
      ['Llama', BPAL.flame],
      ['Llama sombra', BPAL.flameSh],
      ['Visera', BPAL.visorRim],
    ],
    80,
    1550
  );
}

function polilla() {
  header('MADAME POLILLA', 'Jefa final · «La Función de Medianoche»', 'Diva del cine mudo que se come la luz: antifaz, tiara de antenas, boa, impertinentes y abanico');
  section('1 · MODELO', 60, 210);
  at(470, 640, 1.65, () => drawPolilla(ctx, 0, 0, 1, { t: 0.2, mood: 'diva', arms: 'pose', flap: 0.55, id: 1 }));
  note(
    [
      'Cuatro brazos de manguera con guantes de ópera',
      'Ocelos de las alas = bobinas de cine (brillan al atacar)',
      'El antifaz es su dibujo natural de polilla',
      'Alas en dos tonos con borde festoneado',
    ],
    80,
    1010
  );
  section('2 · ACTITUDES', 960, 210);
  const poses = [
    ['Dirige el polvo', { mood: 'diva', arms: 'conduct', flap: 0.9 }],
    ['¡Luces!', { mood: 'angry', arms: 'pose', glow: 1, flap: 0.2 }],
    ['Hambrienta', { mood: 'hungry', arms: 'reach', eyeGlow: true }],
    ['Aria', { mood: 'sing', arms: 'clasp', torn: true }],
  ];
  poses.forEach(([n, o], i) => {
    const x = 1110 + (i % 2) * 560;
    const y = 470 + Math.floor(i / 2) * 470;
    at(x, y, 0.95, () => drawPolilla(ctx, 0, 0, 1, { t: 0.3 + i * 0.2, look: [-0.6, 0.2], id: 10 + i * 20, ...o }));
    text(n, x, y + 190, 22, INKC, 'center', 'bold');
  });
  section('3 · DERROTA', 60, 1120);
  at(300, 1310, 0.8, () => drawPolilla(ctx, 0, 0, 1, { t: 0.9, mood: 'ko', arms: 'faint', flap: 0.15, torn: true, id: 90 }));
  section('4 · NOTAS', 620, 1120);
  at(700, 1260, 2.4, () => drawNote(ctx, 0, 0, 10, 0.2, false));
  at(820, 1260, 2.4, () => drawNote(ctx, 0, 0, 10, 0.5, true));
  section('5 · PALETA', 60, 1520);
  swatches(
    [
      ['Cuerpo', PPAL.body],
      ['Cuerpo sombra', PPAL.bodySh],
      ['Ala', PPAL.wing],
      ['Ala sombra', PPAL.wingSh],
      ['Rosa', PPAL.rose],
      ['Boa', PPAL.fur],
      ['Antifaz', PPAL.mask],
      ['Guante', PPAL.glove],
      ['Oro', PPAL.gold],
    ],
    80,
    1550
  );
}

function tejados() {
  header('LA PANDILLA', 'Los Tejados · enemigos y objetos', 'Hollines, gallos veleta de hojalata y polillas traviesas; entradas doradas y faroles');
  section('1 · HOLLÍN', 60, 210);
  [
    ['quieto', {}],
    ['salta', { hop: 1 }],
    ['enfadado', { mood: 'mad' }],
    ['¡puf!', { hurt: true }],
  ].forEach(([n, o], i) => {
    at(160 + i * 220, 560, 3, () => drawHollin(ctx, 0, 0, 1, { t: 0.2 + i * 0.3, look: [-1, 0.2], id: 10 + i * 10, ...o }));
    text(n, 160 + i * 220, 610, 20, INKC, 'center', 'italic');
  });
  section('2 · GALLO VELETA', 1000, 210);
  at(1180, 640, 2.4, () => drawVeleta(ctx, 0, 0, 1, { t: 0.2, ang: 1, id: 100 }));
  at(1560, 640, 2.4, () => drawVeleta(ctx, 0, 0, 1, { t: 0.2, ang: -1, charge: 0.4, id: 110 }));
  text('vigila', 1180, 690, 20, INKC, 'center', 'italic');
  text('¡dispara!', 1560, 690, 20, INKC, 'center', 'italic');
  section('3 · POLILLAS', 60, 760);
  at(220, 960, 3, () => drawMoth(ctx, 0, 0, 1, { t: 0.2, flip: -1, id: 200 }));
  at(520, 960, 3, () => drawMoth(ctx, 0, 0, 1, { t: 0.5, flip: -1, dive: true, rot: 0.5, id: 210 }));
  section('4 · ENTRADA Y FAROL', 1000, 760);
  at(1150, 960, 3, () => drawTicket(ctx, 0, 0, 0, 300));
  at(1450, 1080, 1.6, () => drawFarol(ctx, 0, 0, false, 0, 310));
  at(1700, 1080, 1.6, () => drawFarol(ctx, 0, 0, true, 0, 320));
  section('5 · PALETA', 60, 1520);
  swatches(
    [
      ['Hollín', TPAL.soot],
      ['Hojalata', TPAL.tin],
      ['Hojalata sombra', TPAL.tinSh],
      ['Polilla', TPAL.moth],
      ['Ala', TPAL.mothWing],
      ['Oro', TPAL.gold],
      ['Ladrillo', TPAL.brick],
      ['Farol', TPAL.lamp],
    ],
    80,
    1550
  );
}

// ---------------------------------------------------------------------------
// Cartel del reparto (extra de la galería: rango S en la Función Doble)
function reparto() {
  // fondo art déco: abanico de rayos sobre ciruela
  const g = ctx.createRadialGradient(W / 2, H * 0.62, 100, W / 2, H * 0.62, 1500);
  g.addColorStop(0, '#5a3a62');
  g.addColorStop(1, '#1f1426');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, H * 0.62);
  for (let i = 0; i < 36; i++) {
    ctx.rotate((Math.PI * 2) / 36);
    ctx.fillStyle = i % 2 ? 'rgba(242,213,138,0.07)' : 'rgba(242,213,138,0.02)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(2000, -90);
    ctx.lineTo(2000, 90);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // marco escalonado dorado
  ctx.strokeStyle = '#e3b23c';
  for (const [m, lw] of [
    [36, 8],
    [62, 3],
  ]) {
    ctx.lineWidth = lw;
    ctx.beginPath();
    const s = 40;
    const pts = [
      [m + s, m],
      [W - m - s, m],
      [W - m - s, m + s],
      [W - m, m + s],
      [W - m, H - m - s],
      [W - m - s, H - m - s],
      [W - m - s, H - m],
      [m + s, H - m],
      [m + s, H - m - s],
      [m, H - m - s],
      [m, m + s],
      [m + s, m + s],
    ];
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.stroke();
  }
  // reparto: fondo
  at(W / 2, 760, 1.35, () => drawPolilla(ctx, 0, 0, 1, { t: 0.4, mood: 'diva', arms: 'pose', id: 500 }));
  at(560, 640, 1.25, () => drawNubarrona(ctx, 0, 0, 1, { t: 0.3, mood: 'smug', hat: true, look: [0.5, 0.3], id: 600 }));
  at(1900, 1380, 1.25, () => {
    ctx.scale(-1, 1);
    drawEspantajo(ctx, 0, 0, 1, { t: 0.2, pose: 'salute', mood: 'smug', crow: true, look: [0.5, 0], id: 700 });
  });
  at(420, 1240, 2.4, () => drawHollin(ctx, 0, 0, 1, { t: 0.5, mood: 'mad', look: [1, 0], id: 800 }));
  at(330, 1000, 2.2, () => drawMoth(ctx, 0, 0, 1, { t: 0.2, id: 850 }));
  at(2080, 560, 2.2, () => drawMoth(ctx, 0, 0, 1, { t: 0.7, flip: -1, id: 860 }));
  // protagonistas delante
  at(1020, 1500, 3.2, () => drawChispa(ctx, poseOf({ wave: true, victory: true }, 1.2), { t: 0.3 }));
  at(1380, 1500, 3.2, () => {
    ctx.scale(-1, 1);
    drawPabilo(ctx, poseOf({ victory: true }, 1.2), { t: 0.5 });
  });
  // rótulos
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  const title = (t, y, size, fill) => {
    ctx.font = `bold ${size}px Georgia, serif`;
    ctx.lineWidth = size * 0.14;
    ctx.strokeStyle = '#1b130c';
    ctx.strokeText(t, W / 2, y);
    ctx.fillStyle = fill;
    ctx.fillText(t, W / 2, y);
  };
  title('¡CHISPA!', 250, 210, '#e3b23c');
  title('LA FUNCIÓN DE MEDIANOCHE', 340, 64, '#f3e6c4');
  ctx.fillStyle = '#c8442e';
  ctx.fillRect(W / 2 - 430, 1560, 860, 76);
  ctx.strokeStyle = '#e3b23c';
  ctx.lineWidth = 4;
  ctx.strokeRect(W / 2 - 430, 1560, 860, 76);
  title('FUNCIÓN DOBLE · RANGO S', 1616, 46, '#fff6c8');
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillStyle = '#e9d9b0';
  ctx.fillText('El Cine Farolillo presenta a todo su reparto · Diseño original', W / 2, 400);
}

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
