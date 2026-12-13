// ¡Chispa! La Función de Medianoche — arranque, bucle y escenas.
import { boil } from './engine/ink.js';
import { Film } from './engine/film.js';
import { Input } from './engine/input.js';
import { Audio } from './engine/audio.js';
import { W, H, DT } from './game/consts.js';
import { Menu } from './game/menu.js';
import { Fight } from './game/fight.js';
import { Results } from './game/results.js';
import { TownMap } from './game/map.js';
import { TitleCard } from './game/titlecard.js';
import { Ending } from './game/ending.js';
import { save } from './game/save.js';
import { cardText } from './engine/ink.js';
import { setupPwa } from './pwa.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });

const app = {
  input: new Input(),
  audio: new Audio(),
  film: new Film(W, H),
  cache: {},
  scene: null,
  coop: localStorage.getItem('chispa.coop') === '1',
  scale: 1,
  startFight(id = 'nubarrona') {
    this.audio.init();
    this.maybeFullscreen();
    this.scene = new Fight(this, id);
  },
  goMenu() {
    this.scene = new Menu(this);
  },
  goMap() {
    this.audio.init();
    this.scene = new TownMap(this);
  },
  showEnding() {
    this.scene = new Ending(this);
  },
  showTitleCard(id) {
    this.audio.init();
    this.maybeFullscreen();
    save.attempt(id);
    this.scene = new TitleCard(this, id);
  },
  showResults(r) {
    this.scene = new Results(this, r);
  },
  toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else this.requestFullscreen();
  },
  requestFullscreen() {
    const el = document.documentElement;
    const p = el.requestFullscreen?.({ navigationUI: 'hide' }) || el.webkitRequestFullscreen?.();
    Promise.resolve(p)
      .then(() => screen.orientation?.lock?.('landscape'))
      .catch(() => {});
  },
  maybeFullscreen() {
    if (this.input.usingTouch && !document.fullscreenElement) this.requestFullscreen();
  },
};

// En táctil, el primer toque activa el audio y pide pantalla completa (requiere gesto del usuario).
app.input.onFirstGesture = () => {
  app.audio.init();
  if (app.input.usingTouch) app.requestFullscreen();
};

// ---------- Tamaño del lienzo ----------
function resize() {
  const vw = innerWidth;
  const vh = innerHeight;
  const s = Math.min(vw / W, vh / H);
  const cssW = Math.floor(W * s);
  const cssH = Math.floor(H * s);
  canvas.style.width = cssW + 'px';
  canvas.style.height = cssH + 'px';
  // resolución interna limitada para mantener 60 FPS en móviles
  const dpr = Math.min(devicePixelRatio || 1, 2);
  let bw = cssW * dpr;
  if (bw > 1920) bw = 1920;
  const k = bw / W;
  canvas.width = Math.round(W * k);
  canvas.height = Math.round(H * k);
  app.scale = k;
  app.portrait = vh > vw && app.input.usingTouch;
}
app.input.toLogical = (cx, cy) => {
  const r = canvas.getBoundingClientRect();
  return [((cx - r.left) / r.width) * W, ((cy - r.top) / r.height) * H];
};
addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(resize, 200));
resize();

// Depuración: ?debug expone el estado del juego en la consola
if (new URLSearchParams(location.search).has('debug')) window.__chispa = app;

app.goMenu();
setupPwa(__APP_VERSION__);

// ---------- Bucle principal: lógica fija a 60 Hz ----------
let last = performance.now();
let acc = 0;
let clock = 0;

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.25;
  acc += dt;
  let steps = 0;
  while (acc >= DT && steps < 5) {
    app.input.update();
    if (!app.portrait) app.scene.update(DT);
    clock += DT;
    app.film.step(Math.floor(clock * 24), DT);
    acc -= DT;
    steps++;
  }
  if (steps === 5) acc = 0;
  boil.update(clock);
  render();
}

function render() {
  const k = app.scale;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.save();
  const [ox, oy] = app.film.offset();
  ctx.translate(ox, oy);
  app.scene.draw(ctx);
  ctx.restore();
  app.film.draw(ctx);
  if (app.portrait) {
    ctx.fillStyle = 'rgba(15,8,2,0.85)';
    ctx.fillRect(0, 0, W, H);
    cardText(ctx, 'Gira el dispositivo', W / 2, H / 2 - 20, 54, '#f3e6c4');
    cardText(ctx, 'La función se ve en horizontal', W / 2, H / 2 + 40, 26, '#e3b23c');
  }
}

requestAnimationFrame(frame);
