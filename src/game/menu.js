// Menú principal: la marquesina del Cine de Villa Farolillo.
import { cardText, inkBlob, starburst, t24, INK } from '../engine/ink.js';
import { mulberry32 } from '../engine/ink.js';
import { makeCanvas, wash, paperTexture, paintedPoly, brushLine } from './paint.js';
import { W, H } from './consts.js';
import { drawPanel, drawMenuList, tapList } from './ui.js';
import { Player } from './player.js';
import { save } from './save.js';
import { settings } from './settings.js';
import { rushUnlocked } from './unlocks.js';
import { decoTitle } from './deco.js';
import { tr } from '../i18n/index.js';

// Opciones de accesibilidad: [clave, nombre, valores, etiquetas]
export const OPTS = [
  ['easy', 'Modo Matiné (fácil)', [false, true], ['no', 'sí']],
  ['calm', 'Efectos suaves', [false, true], ['no', 'sí']],
  ['contrast', 'Proyectiles resaltados', [false, true], ['no', 'sí']],
  ['autofire', 'Disparo automático', [false, true], ['no', 'sí']],
  ['musicVol', 'Música', [0, 1, 2, 3], ['muda', '▮', '▮▮', '▮▮▮']],
  ['sfxVol', 'Efectos de sonido', [0, 1, 2, 3], ['mudos', '▮', '▮▮', '▮▮▮']],
  ['quality', 'Calidad', ['auto', 'alta', 'baja'], ['automática', 'alta', 'baja (móvil lento)']],
  ['lang', 'Idioma', ['auto', 'es', 'en'], ['automático', 'español', 'English']],
];
export const OPT_HINT = {
  easy: '5 bombillas, Destello más amplio y más daño a los jefes',
  calm: 'sin sacudidas de cámara, destellos fuertes ni parpadeo',
  contrast: 'contorno rojo y blanco en todo lo que hace daño',
  autofire: 'Chispa dispara sin mantener el botón',
  musicVol: 'volumen de la orquesta',
  sfxVol: 'volumen de los efectos',
  quality: 'resolución interna; «automática» se adapta al dispositivo',
  lang: 'idioma de los textos; «automático» usa el del navegador',
};

export const ITEMS = [
  { label: 'Mapa de Villa Farolillo', go: 'map' },
  { label: 'Función Doble', go: 'rush' },
  { label: 'Jugadores', go: 'coop' },
  { label: 'Opciones', go: 'options' },
  { label: 'Galería', go: 'gallery' },
  { label: 'Cómo se juega', go: 'help' },
  { label: 'Pantalla completa', go: 'fs' },
  { label: 'Borrar progreso', go: 'reset' },
];

function menuItems(app) {
  return app.installPrompt ? [...ITEMS, { label: 'Instalar el juego', go: 'install' }] : ITEMS;
}

export class Menu {
  constructor(app) {
    this.app = app;
    this.t = 0;
    this.sel = 0;
    this.mode = app.cache.menuSeen ? 'menu' : 'title';
    this.bg = app.cache.menuBg || (app.cache.menuBg = paintMenuBg());
    // Chispa saluda en la marquesina
    this.mascot = new Player({ audio: { sfx() {} }, fx: { puff() {} }, film: {}, shots: [] });
    this.mascot.x = 175;
    this.mascot.y = 500;
    this.mascot.drawScale = 1.55;
    this.mascot.wave = true;
    this.mascot.animOnly(0.01);
    this.msg = '';
    this.msgT = 0;
    document.body.classList.remove('playing');
  }

  update(dt) {
    const inp = this.app.input;
    const audio = this.app.audio;
    this.t += dt;
    this.msgT -= dt;
    this.mascot.animOnly(dt);
    if (this.mode === 'title') {
      if (inp.ok() || inp.pressed('pause') || inp.tap) {
        this.app.cache.menuSeen = true;
        this.mode = 'menu';
        audio.init();
        audio.play('menu');
        audio.sfx('select');
      }
      return;
    }
    audio.play('menu');
    if (this.mode === 'help') {
      if (inp.ok() || inp.pressed('back') || inp.pressed('pause') || inp.tap) {
        this.mode = 'menu';
        audio.sfx('tick');
      }
      return;
    }
    if (this.mode === 'options') return this.updateOptions(inp);
    const ITEMS = menuItems(this.app);
    if (this.sel >= ITEMS.length) this.sel = 0;
    if (inp.pressed('up') || inp.pressed('down')) this.confirmReset = false;
    if (inp.pressed('up')) {
      this.sel = (this.sel + ITEMS.length - 1) % ITEMS.length;
      audio.sfx('tick');
    }
    if (inp.pressed('down')) {
      this.sel = (this.sel + 1) % ITEMS.length;
      audio.sfx('tick');
    }
    const tapped = tapList(inp.tap, ITEMS.length, W / 2 + 60, 256, 32);
    if (tapped >= 0) this.sel = tapped;
    if (inp.ok() || tapped >= 0) {
      const it = ITEMS[this.sel];
      if (it.soon) {
        this.msg = tr('¡Próximamente en este cine!');
        this.msgT = 1.6;
        audio.sfx('warn');
        return;
      }
      audio.sfx('select');
      if (it.go === 'map') this.app.goMap();
      else if (it.go === 'rush') {
        if (rushUnlocked()) this.app.startRush();
        else {
          this.msg = tr('Supera el gran final para estrenar la Función Doble');
          this.msgT = 2.2;
          audio.sfx('warn');
          return;
        }
      } else if (it.go === 'gallery') this.app.showGallery();
      else if (it.go === 'options') {
        this.mode = 'options';
        this.osel = 0;
      } else if (it.go === 'install') this.app.install();
      else if (it.go === 'coop') {
        this.app.coop = !this.app.coop;
        localStorage.setItem('chispa.coop', this.app.coop ? '1' : '0');
        this.msg = this.app.coop ? tr('¡Pabilo se une! Usa las flechas + J/K/L o el 2.º mando') : tr('Chispa actúa en solitario');
        this.msgT = 2.4;
      } else if (it.go === 'reset') {
        if (this.confirmReset) {
          save.reset();
          this.confirmReset = false;
          this.msg = tr('Progreso borrado. ¡Función nueva!');
        } else {
          this.confirmReset = true;
          this.msg = tr('¿Seguro? Pulsa otra vez para borrar.');
        }
        this.msgT = 2;
        return;
      } else if (it.go === 'help') this.mode = 'help';
      else if (it.go === 'music') audio.musicOn = !audio.musicOn;
      else if (it.go === 'fs') this.app.toggleFullscreen();
    }
  }

  draw(ctx) {
    ctx.drawImage(this.bg, 0, 0);
    const t = this.t;
    // bombillas de la marquesina
    const bulbs = 30;
    for (let i = 0; i < bulbs; i++) {
      const u = i / bulbs;
      let x, y;
      if (u < 0.5) {
        x = 150 + (u / 0.5) * 660;
        y = 40;
      } else {
        x = 150 + ((u - 0.5) / 0.5) * 660;
        y = 196;
      }
      const on = (Math.floor(t * 6) + i) % 3 !== 0;
      if (on) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(255,210,110,0.3)';
        ctx.beginPath();
        ctx.arc(x, y, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      inkBlob(ctx, x, y, 6, 6, on ? '#fff0a8' : '#8a7a60', 1.5, 6000 + i);
    }
    // título
    const wob = Math.sin(t24(t) * 3) * 2;
    if (this.mode !== 'options') {
      cardText(ctx, tr('¡CHISPA!'), W / 2, 98 + wob, 74, '#e3b23c', INK, 'center', 6100);
      cardText(ctx, tr('La Función de Medianoche'), W / 2, 160, 30, '#f3e6c4', INK, 'center', 6110);
    }

    // Chispa saludando
    this.mascot.draw(ctx);

    if (this.mode === 'title') {
      if (Math.floor(t * 2) % 2 === 0) cardText(ctx, this.app.input.usingTouch ? tr('Toca para empezar') : tr('Pulsa Intro, Z o un botón'), W / 2, 340, 28, '#fff6c8', INK, 'center', 6200);
      cardText(ctx, tr('— Un cortometraje animado en tres funciones —'), W / 2, 400, 16, '#e9d9b0', INK, 'center', 6210);
    } else if (this.mode === 'menu') {
      drawPanel(ctx, W / 2 + 60, 372, 470, 316, 6300);
      const audio = this.app.audio;
      const ITEMS = menuItems(this.app);
      const labels = ITEMS.map((it) =>
        it.go === 'music'
          ? `Música: ${audio.musicOn ? 'sí' : 'no'}`
          : it.go === 'coop'
            ? this.app.coop
              ? tr('Jugadores: 2 (con Pabilo)')
              : tr('Jugadores: 1')
            : it.go === 'rush'
              ? rushUnlocked()
                ? `${tr(it.label)}${save.rush ? '  · ' + save.rush.rank : ''}`
                : `${tr(it.label)}  🔒`
              : it.go === 'map' && save.clearedCount()
                ? `${tr(it.label)}  ★${save.totalStars()}`
                : tr(it.label)
      );
      drawMenuList(
        ctx,
        labels,
        this.sel,
        W / 2 + 60,
        256,
        32,
        t,
        ITEMS.map((i) => i.soon)
      );
      if (this.msgT > 0) {
        starburst(ctx, 820, 230, 70, 12, '#e3b23c', 6400, t);
        cardText(ctx, tr('¡Ojo!'), 820, 230, 22, '#c8442e', INK, 'center', 6410);
        cardText(ctx, this.msg, W / 2 + 60, 512, 18, '#fff6c8', INK, 'center', 6420);
      }
    } else if (this.mode === 'help') {
      this.drawHelp(ctx);
    } else if (this.mode === 'options') {
      this.drawOptions(ctx);
    }
  }

  updateOptions(inp) {
    const audio = this.app.audio;
    const n = OPTS.length + 1;
    if (inp.pressed('up')) {
      this.osel = (this.osel + n - 1) % n;
      audio.sfx('tick');
    }
    if (inp.pressed('down')) {
      this.osel = (this.osel + 1) % n;
      audio.sfx('tick');
    }
    const tapped = tapList(inp.tap, n, W / 2, 200, 32, 300);
    if (tapped >= 0) this.osel = tapped;
    const back = inp.pressed('back') || inp.pressed('pause') || ((inp.ok() || tapped >= 0) && this.osel === OPTS.length);
    if (back) {
      this.mode = 'menu';
      audio.sfx('select');
      return;
    }
    let dir = 0;
    if (inp.pressed('right') || inp.ok() || tapped >= 0) dir = 1;
    if (inp.pressed('left')) dir = -1;
    if (dir && this.osel < OPTS.length) {
      const [k, , vals] = OPTS[this.osel];
      const i = vals.indexOf(settings.get(k));
      settings.set(k, vals[(i + dir + vals.length) % vals.length]);
      audio.sfx('select');
    }
  }

  drawOptions(ctx) {
    drawPanel(ctx, W / 2, 322, 780, 400, 6600);
    decoTitle(ctx, tr('OPCIONES'), W / 2, 136, 28, { id: 6610, t: this.t, rays: false });
    const labels = OPTS.map(([k, name, vals, tags]) => `${tr(name)}:  ${tr(tags[Math.max(0, vals.indexOf(settings.get(k)))])}`);
    labels.push(tr('Volver'));
    drawMenuList(ctx, labels, this.osel, W / 2, 200, 32, this.t);
    const hint = this.osel < OPTS.length ? tr(OPT_HINT[OPTS[this.osel][0]]) : '';
    ctx.font = 'italic 16px Georgia, serif';
    ctx.fillStyle = '#2a1d12';
    ctx.textAlign = 'center';
    ctx.fillText(hint, W / 2, 516);
    cardText(ctx, this.app.input.usingTouch ? tr('Toca una opción para cambiarla') : tr('◂ ▸ o Intro para cambiar · Retroceso para volver'), W / 2, 488, 15, '#fff6c8', INK, 'center', 6620);
  }

  drawHelp(ctx) {
    drawPanel(ctx, W / 2, 360, 820, 330, 6500);
    const touch = this.app.input.usingTouch;
    const coop = this.app.coop && !touch;
    const rows = coop
      ? [
          [tr('Chispa (jugador 1)'), tr('WASD · G salta · F dispara · H dash')],
          ['', tr('R Destello · Q cambia · E Fogonazo · 1.er mando')],
          [tr('Pabilo (jugador 2)'), tr('Flechas · K salta · J dispara · L dash')],
          ['', tr('I Destello · U cambia · O Fogonazo · 2.º mando')],
          [tr('Relevo de luz'), tr('si uno se apaga, el otro lo reenciende')],
          ['', tr('quedándose un momento junto a su lucecita')],
        ]
      : touch
        ? [
            [tr('Moverse / apuntar'), tr('Palanca izquierda')],
            [tr('Saltar / Disparar'), tr('Botones Salto y Fuego')],
            ['Dash', tr('Botón Dash')],
            [tr('Destello'), tr('Botón Destello, justo antes del golpe')],
            [tr('Cambiar disparo / Fogonazo'), tr('⇄ y ★')],
          ]
        : [
            [tr('Moverse / apuntar'), tr('Flechas o WASD · stick / cruceta')],
            [tr('Saltar'), tr('Z o Espacio · A')],
            [tr('Disparar (mantener)'), tr('X o J · X / gatillo derecho')],
            ['Dash', tr('C o Mayús · B')],
            [tr('Destello'), tr('V o K · Y / gatillo izquierdo')],
            [tr('Cambiar disparo / Fogonazo'), tr('Q o Tab · RB  /  E o L · LB')],
          ];
    decoTitle(ctx, tr('CÓMO SE JUEGA'), W / 2, 214, 26, { id: 6510, t: this.t, rays: false });
    ctx.font = 'bold 17px Georgia, serif';
    rows.forEach((r, i) => {
      const y = 262 + i * 28;
      ctx.textAlign = 'right';
      ctx.fillStyle = '#c8442e';
      ctx.fillText(r[0], W / 2 - 14, y);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#2a1d12';
      ctx.fillText(r[1], W / 2 + 14, y);
    });
    ctx.font = 'italic 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#2a1d12';
    ctx.fillText(tr('Destello: enciende tu cola justo antes de un impacto (gotas, granizo ¡o rayos!)'), W / 2, 444);
    ctx.fillText(tr('para absorberlo y devolverlo como rayo. Cinco Destellos cargan el Fogonazo.'), W / 2, 466);
    cardText(ctx, tr('Pulsa para volver'), W / 2, 500, 16, '#fff6c8', INK, 'center', 6520);
  }
}

function paintMenuBg() {
  const rnd = mulberry32(77);
  const [c, g] = makeCanvas(W, H);
  // telón rojo
  g.fillStyle = '#5a1410';
  g.fillRect(0, 0, W, H);
  for (let x = -20; x < W + 40; x += 38) {
    const grad = g.createLinearGradient(x, 0, x + 38, 0);
    grad.addColorStop(0, '#6e1a12');
    grad.addColorStop(0.5, '#b2382a');
    grad.addColorStop(1, '#5a1410');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(x, 0);
    g.quadraticCurveTo(x + 19 + (rnd() - 0.5) * 10, H / 2, x + 4, H);
    g.lineTo(x + 42, H);
    g.quadraticCurveTo(x + 57, H / 2, x + 38, 0);
    g.fill();
    brushLine(
      g,
      rnd,
      [
        [x + 38, 0],
        [x + 44, H / 2],
        [x + 40, H],
      ],
      1.2,
      'rgba(27,10,5,0.5)'
    );
  }
  for (let i = 0; i < 20; i++) wash(g, rnd, rnd() * W, rnd() * H, 120, 200, '#3a0c08', 0.08, 2);
  // marquesina
  paintedPoly(
    g,
    rnd,
    [
      [130, 22],
      [830, 22],
      [850, 118],
      [830, 214],
      [130, 214],
      [110, 118],
    ],
    '#2c1f3a',
    4,
    1
  );
  paintedPoly(
    g,
    rnd,
    [
      [146, 34],
      [814, 34],
      [832, 118],
      [814, 202],
      [146, 202],
      [128, 118],
    ],
    '#3d2b52',
    2,
    1
  );
  // suelo del escenario
  paintedPoly(
    g,
    rnd,
    [
      [0, 470],
      [W, 470],
      [W, H],
      [0, H],
    ],
    '#8b5a32',
    3,
    1
  );
  for (let x = 0; x < W; x += 60)
    brushLine(
      g,
      rnd,
      [
        [x, 472],
        [x - 30, H],
      ],
      1.2,
      'rgba(27,19,12,0.6)'
    );
  // foco
  const sp = g.createRadialGradient(W / 2, 380, 20, W / 2, 380, 420);
  sp.addColorStop(0, 'rgba(255,235,180,0.35)');
  sp.addColorStop(1, 'rgba(255,235,180,0)');
  g.fillStyle = sp;
  g.fillRect(0, 0, W, H);
  paperTexture(g, W, H, 12, 18);
  return c;
}
