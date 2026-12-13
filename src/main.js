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
import { save } from './game/save.js';
import { Loading } from './game/loading.js';
import { SceneDirector } from './game/iris.js';
import { Rush } from './game/rush.js';
import { RushCard, RushResults } from './game/rush_scenes.js';
import { Gallery } from './game/gallery.js';
import { loadShow, isLoaded, hasShow } from './game/registry.js';
import { settings } from './game/settings.js';
import { cardText } from './engine/ink.js';
import { setupPwa } from './pwa.js';
import { tr, setLang, detectLang } from './i18n/index.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });

const app = {
  input: new Input(),
  audio: new Audio(),
  film: new Film(W, H),
  cache: {},
  director: new SceneDirector(),
  get scene() {
    return this.director.scene;
  },
  set scene(s) {
    this.director.scene = s;
  },
  coop: localStorage.getItem('chispa.coop') === '1',
  scale: 1,
  startFight(id = 'nubarrona') {
    this.audio.init();
    this.maybeFullscreen();
    if (!hasShow(id)) id = 'nubarrona';
    if (isLoaded(id)) this.scene = new Fight(this, id);
    else
      this.scene = new Loading(
        this,
        () => loadShow(id),
        () => (this.scene = new Fight(this, id))
      );
  },
  goMenu() {
    this.rush = null;
    this.scene = new Menu(this);
  },
  goMap() {
    this.rush = null;
    this.audio.init();
    this.scene = new TownMap(this);
  },
  // Función Doble: jefes seguidos con cronómetro
  rush: null,
  startRush() {
    this.audio.init();
    this.maybeFullscreen();
    this.rush = new Rush(undefined, !!this.coop);
    this.scene = new RushCard(this);
  },
  // el combate de un acto ha terminado (r: resultados del acto)
  rushActDone(r) {
    this.rush.finishAct(r);
    if (this.rush.done) {
      const rush = this.rush;
      this.rush = null;
      this.scene = new RushResults(this, rush);
    } else this.scene = new RushCard(this);
  },
  showGallery() {
    this.scene = new Gallery(this);
  },
  showEnding() {
    this.scene = new Loading(
      this,
      () => import('./game/ending.js'),
      (m) => (this.scene = new m.Ending(this))
    );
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
  if (bw > maxBackingW()) bw = maxBackingW();
  const k = bw / W;
  canvas.width = Math.round(W * k);
  canvas.height = Math.round(H * k);
  app.scale = k;
  app.portrait = vh > vw && app.input.usingTouch;
}
// calidad: alta 1920 px · baja 960 px · auto (en móvil empieza en 1280 y baja si el ritmo cae)
let autoCap = null;
function maxBackingW() {
  const q = settings.get('quality');
  if (q === 'alta') return 1920;
  if (q === 'baja') return 960;
  if (autoCap == null) autoCap = app.input.usingTouch ? 1280 : 1920;
  return autoCap;
}
app.applySettings = () => {
  const l = settings.get('lang');
  setLang(l === 'auto' ? detectLang() : l);
  app.film.calm = settings.get('calm');
  app.film.lowGrain = settings.get('quality') === 'baja' || (autoCap != null && autoCap <= 960);
  app.audio.setVolumes(settings.get('musicVol'), settings.get('sfxVol'));
  resize();
};
settings.onChange = () => app.applySettings();

// instalar como aplicación (si el navegador lo ofrece)
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  app.installPrompt = e;
});
addEventListener('appinstalled', () => (app.installPrompt = null));
app.install = () => {
  const p = app.installPrompt;
  if (!p) return false;
  p.prompt();
  p.userChoice.finally(() => (app.installPrompt = null));
  return true;
};

app.input.toLogical = (cx, cy) => {
  const r = canvas.getBoundingClientRect();
  return [((cx - r.left) / r.width) * W, ((cy - r.top) / r.height) * H];
};
addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(resize, 200));
resize();
app.applySettings();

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
    if (!app.portrait && app.director.update(DT)) app.director.current.update(DT);
    clock += DT;
    app.film.step(Math.floor(clock * 24), DT);
    acc -= DT;
    steps++;
  }
  if (steps === 5) acc = 0;
  adapt(dt);
  boil.update(clock);
  render();
}

// si el ritmo cae de forma sostenida, se baja la resolución interna (sólo en «auto»)
let slow = 0;
function adapt(dt) {
  if (settings.get('quality') !== 'auto' || document.hidden) return;
  if (dt > 1 / 45) slow += dt;
  else slow = Math.max(0, slow - dt * 0.5);
  if (slow > 3 && autoCap > 960) {
    autoCap = autoCap > 1280 ? 1280 : 960;
    slow = 0;
    app.applySettings();
  }
}

function render() {
  const k = app.scale;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.save();
  const [ox, oy] = app.film.offset();
  ctx.translate(ox, oy);
  app.director.current.draw(ctx);
  app.director.drawOverlay(ctx);
  ctx.restore();
  app.film.draw(ctx);
  if (app.portrait) {
    ctx.fillStyle = 'rgba(15,8,2,0.85)';
    ctx.fillRect(0, 0, W, H);
    cardText(ctx, tr('Gira el dispositivo'), W / 2, H / 2 - 20, 54, '#f3e6c4');
    cardText(ctx, tr('La función se ve en horizontal'), W / 2, H / 2 + 40, 26, '#e3b23c');
  }
}

requestAnimationFrame(frame);
