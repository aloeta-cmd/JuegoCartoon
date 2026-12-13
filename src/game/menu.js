// Menú principal: la marquesina del Cine de Villa Farolillo.
import { cardText, inkBlob, inkPoly, starburst, jit, t24, INK } from '../engine/ink.js';
import { mulberry32 } from '../engine/ink.js';
import { makeCanvas, wash, paperTexture, paintedPoly, brushLine } from './paint.js';
import { W, H, COL } from './consts.js';
import { drawPanel, drawMenuList, tapList } from './ui.js';
import { Player } from './player.js';
import { save } from './save.js';

const ITEMS = [
  { label: 'Mapa de Villa Farolillo', go: 'map' },
  { label: 'Jugadores', go: 'coop' },
  { label: 'Cómo se juega', go: 'help' },
  { label: 'Música', go: 'music' },
  { label: 'Pantalla completa', go: 'fs' },
  { label: 'Borrar progreso', go: 'reset' },
];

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
    if (inp.pressed('up') || inp.pressed('down')) this.confirmReset = false;
    if (inp.pressed('up')) {
      this.sel = (this.sel + ITEMS.length - 1) % ITEMS.length;
      audio.sfx('tick');
    }
    if (inp.pressed('down')) {
      this.sel = (this.sel + 1) % ITEMS.length;
      audio.sfx('tick');
    }
    const tapped = tapList(inp.tap, ITEMS.length, W / 2 + 60, 250, 40);
    if (tapped >= 0) this.sel = tapped;
    if (inp.ok() || tapped >= 0) {
      const it = ITEMS[this.sel];
      if (it.soon) {
        this.msg = '¡Próximamente en este cine!';
        this.msgT = 1.6;
        audio.sfx('warn');
        return;
      }
      audio.sfx('select');
      if (it.go === 'map') this.app.goMap();
      else if (it.go === 'coop') {
        this.app.coop = !this.app.coop;
        localStorage.setItem('chispa.coop', this.app.coop ? '1' : '0');
        this.msg = this.app.coop ? '¡Pabilo se une! Él usa flechas + J/K/L o el 2.º mando' : 'Chispa actúa en solitario';
        this.msgT = 2.4;
      }
      else if (it.go === 'reset') {
        if (this.confirmReset) {
          save.reset();
          this.confirmReset = false;
          this.msg = 'Progreso borrado. ¡Función nueva!';
        } else {
          this.confirmReset = true;
          this.msg = '¿Seguro? Pulsa otra vez para borrar.';
        }
        this.msgT = 2;
        return;
      }
      else if (it.go === 'help') this.mode = 'help';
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
    cardText(ctx, '¡CHISPA!', W / 2, 98 + wob, 74, '#e3b23c', INK, 'center', 6100);
    cardText(ctx, 'La Función de Medianoche', W / 2, 160, 30, '#f3e6c4', INK, 'center', 6110);

    // Chispa saludando
    this.mascot.draw(ctx);

    if (this.mode === 'title') {
      if (Math.floor(t * 2) % 2 === 0) cardText(ctx, this.app.input.usingTouch ? 'Toca para empezar' : 'Pulsa Intro, Z o un botón', W / 2, 340, 28, '#fff6c8', INK, 'center', 6200);
      cardText(ctx, '— Un cortometraje animado en tres funciones —', W / 2, 400, 16, '#e9d9b0', INK, 'center', 6210);
    } else if (this.mode === 'menu') {
      drawPanel(ctx, W / 2 + 60, 370, 470, 310, 6300);
      const audio = this.app.audio;
      const labels = ITEMS.map((it) => (it.go === 'music' ? `Música: ${audio.musicOn ? 'sí' : 'no'}` : it.go === 'coop' ? (this.app.coop ? 'Jugadores: 2 (con Pabilo)' : 'Jugadores: 1') : it.go === 'map' && save.clearedCount() ? `${it.label}  ★${save.totalStars()}` : it.label));
      drawMenuList(ctx, labels, this.sel, W / 2 + 60, 250, 40, t, ITEMS.map((i) => i.soon));
      if (this.msgT > 0) {
        starburst(ctx, 820, 230, 70, 12, '#e3b23c', 6400, t);
        cardText(ctx, '¡Ojo!', 820, 230, 22, '#c8442e', INK, 'center', 6410);
        cardText(ctx, this.msg, W / 2 + 60, 512, 18, '#fff6c8', INK, 'center', 6420);
      }
    } else if (this.mode === 'help') {
      this.drawHelp(ctx);
    }
  }

  drawHelp(ctx) {
    drawPanel(ctx, W / 2, 360, 820, 330, 6500);
    const touch = this.app.input.usingTouch;
    const coop = this.app.coop && !touch;
    const rows = coop
      ? [
          ['Chispa (jugador 1)', 'WASD · G salta · F dispara · H dash'],
          ['', 'R Destello · Q cambia · E Fogonazo · 1.er mando'],
          ['Pabilo (jugador 2)', 'Flechas · K salta · J dispara · L dash'],
          ['', 'I Destello · U cambia · O Fogonazo · 2.º mando'],
          ['Relevo de luz', 'si uno se apaga, el otro lo reenciende'],
          ['', 'quedándose un momento junto a su lucecita'],
        ]
      : touch
      ? [
          ['Moverse / apuntar', 'Palanca izquierda'],
          ['Saltar / Disparar', 'Botones Salto y Fuego'],
          ['Dash', 'Botón Dash'],
          ['Destello', 'Botón Destello, justo antes del golpe'],
          ['Cambiar disparo / Fogonazo', '⇄ y ★'],
        ]
      : [
          ['Moverse / apuntar', 'Flechas o WASD · stick / cruceta'],
          ['Saltar', 'Z o Espacio · A'],
          ['Disparar (mantener)', 'X o J · X / gatillo derecho'],
          ['Dash', 'C o Mayús · B'],
          ['Destello', 'V o K · Y / gatillo izquierdo'],
          ['Cambiar disparo / Fogonazo', 'Q o Tab · RB  /  E o L · LB'],
        ];
    cardText(ctx, 'CÓMO SE JUEGA', W / 2, 222, 30, '#e3b23c', INK, 'center', 6510);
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
    ctx.fillText('Destello: enciende tu cola justo antes de un impacto (gotas, granizo ¡o rayos!)', W / 2, 444);
    ctx.fillText('para absorberlo y devolverlo como rayo. Cinco Destellos cargan el Fogonazo.', W / 2, 466);
    cardText(ctx, 'Pulsa para volver', W / 2, 500, 16, '#fff6c8', INK, 'center', 6520);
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
    brushLine(g, rnd, [[x + 38, 0], [x + 44, H / 2], [x + 40, H]], 1.2, 'rgba(27,10,5,0.5)');
  }
  for (let i = 0; i < 20; i++) wash(g, rnd, rnd() * W, rnd() * H, 120, 200, '#3a0c08', 0.08, 2);
  // marquesina
  paintedPoly(g, rnd, [[130, 22], [830, 22], [850, 118], [830, 214], [130, 214], [110, 118]], '#2c1f3a', 4, 1);
  paintedPoly(g, rnd, [[146, 34], [814, 34], [832, 118], [814, 202], [146, 202], [128, 118]], '#3d2b52', 2, 1);
  // suelo del escenario
  paintedPoly(g, rnd, [[0, 470], [W, 470], [W, H], [0, H]], '#8b5a32', 3, 1);
  for (let x = 0; x < W; x += 60) brushLine(g, rnd, [[x, 472], [x - 30, H]], 1.2, 'rgba(27,19,12,0.6)');
  // foco
  const sp = g.createRadialGradient(W / 2, 380, 20, W / 2, 380, 420);
  sp.addColorStop(0, 'rgba(255,235,180,0.35)');
  sp.addColorStop(1, 'rgba(255,235,180,0)');
  g.fillStyle = sp;
  g.fillRect(0, 0, W, H);
  paperTexture(g, W, H, 12, 18);
  return c;
}
