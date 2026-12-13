// Final y créditos: se encienden las luces del Cine Farolillo y todo el reparto saluda.
import { cardText, starburst, INK } from '../engine/ink.js';
import { W, H, GROUND, clamp } from './consts.js';
import { Player } from './player.js';
import { CineStage } from './stage_cine.js';
import { drawPolilla } from './polilla_art.js';
import { drawNubarrona } from './nubarrona_art.js';
import { drawEspantajo, drawCrow } from './espantajo_art.js';
import { drawHollin, drawMoth } from './tejados_art.js';
import { save } from './save.js';
import { tr } from '../i18n/index.js';

export const CREDITS = [
  ['h', '¡CHISPA!'],
  ['s', 'La Función de Medianoche'],
  ['g', ''],
  ['t', 'REPARTO'],
  ['r', 'Chispa', 'la luciérnaga acomodadora'],
  ['r', 'Pabilo', 'el proyeccionista'],
  ['r', 'Doña Nubarrona', 'la nube presumida'],
  ['r', 'Sargento Espantajo', 'y su cabo cuervo'],
  ['r', 'La Pandilla de las Chimeneas', 'hollines, veletas y polillas'],
  ['r', 'Madame Polilla', 'la diva que se comía la luz'],
  ['g', ''],
  ['t', 'DIBUJO Y ANIMACIÓN'],
  ['p', 'Tinta temblorosa a 24 dibujos por segundo,'],
  ['p', 'trazada a mano... por código'],
  ['g', ''],
  ['t', 'MÚSICA'],
  ['p', 'La Orquesta Sintetizada del Cine Farolillo'],
  ['p', 'hot jazz y stride en tiempo real'],
  ['g', ''],
  ['t', 'DISEÑO Y PROGRAMACIÓN'],
  ['p', 'Claude (Anthropic) para el Estudio Farolillo'],
  ['g', ''],
  ['t', 'UN JUEGO ORIGINAL'],
  ['p', 'Ningún personaje ha sido maltratado.'],
  ['p', 'Alguna bombilla, sí.'],
  ['g', ''],
  ['s', 'Gracias por venir al cine'],
];
const LINE_H = { h: 70, s: 44, t: 48, r: 34, p: 28, g: 30 };

export class Ending {
  constructor(app) {
    this.app = app;
    this.t = 0;
    this.stage = app.cache.stage_polilla || (app.cache.stage_polilla = new CineStage());
    this.chispa = new Player({ audio: { sfx() {} }, fx: { puff() {} }, film: {}, shots: [] });
    this.chispa.x = W / 2;
    this.chispa.y = GROUND;
    this.chispa.drawScale = 1.1;
    this.chispa.victory = true;
    this.chispa.animOnly(0.01);
    // Pabilo, el proyeccionista, sale a saludar con Chispa
    this.pabilo = new Player({ audio: { sfx() {} }, fx: { puff() {} }, film: {}, shots: [] }, 1);
    this.pabilo.x = W / 2 - 70;
    this.pabilo.y = GROUND;
    this.pabilo.drawScale = 1.0;
    this.pabilo.wave = true;
    this.pabilo.animOnly(0.01);
    this.total = CREDITS.reduce((a, c) => a + LINE_H[c[0]], 0);
    this.leaving = -1;
    app.audio.stop();
    app.audio.play('title');
    app.audio.sfx('victory');
    document.body.classList.remove('playing');
    save.at = 'polilla';
  }

  update(dt) {
    const inp = this.app.input;
    this.t += dt;
    this.stage.update(dt);
    this.chispa.animOnly(dt);
    this.pabilo.animOnly(dt);
    if (this.t > 1.5 && (inp.ok() || inp.tap || inp.pressed('pause') || inp.pressed('back'))) {
      // primera pulsación: salta al «FIN»; la segunda vuelve al mapa
      if (this.t < this.finT()) {
        this.t = this.finT();
        this.app.audio.sfx('tick');
      } else if (this.leaving < 0) this.leaving = 0;
    }
    if (this.leaving >= 0) {
      this.leaving += dt;
      if (this.leaving > 0.6) this.app.goMap();
    }
  }

  finT() {
    return 7 + (this.total + H) / 42;
  }

  draw(ctx) {
    const t = this.t;
    this.stage.drawBack(ctx, t, 0);
    // la pantalla del cine proyecta los créditos
    const scrollStart = 7;
    // butacas y público que aplaude
    ctx.fillStyle = '#140608';
    for (let x = -10; x < W + 40; x += 46) {
      const clap = Math.abs(Math.sin(t * 9 + x)) * 4;
      ctx.beginPath();
      ctx.arc(x, H - 30 - clap, 15, 0, Math.PI * 2);
      ctx.fill();
    }
    if (t < scrollStart) {
      const k = clamp(t / 0.6, 0, 1);
      ctx.globalAlpha = k;
      cardText(ctx, tr('¡Y LA FUNCIÓN'), W / 2, 120, 40, '#f2c46d', INK, 'center', 9700);
      cardText(ctx, tr('EMPEZÓ A TIEMPO!'), W / 2, 170, 40, '#f2c46d', INK, 'center', 9710);
      ctx.globalAlpha = 1;
    } else {
      // créditos en la pantalla
      ctx.save();
      ctx.beginPath();
      ctx.rect(150, 50, 660, 330);
      ctx.clip();
      ctx.fillStyle = 'rgba(20,12,10,0.78)';
      ctx.fillRect(150, 50, 660, 330);
      let y = 380 + 20 - (t - scrollStart) * 42;
      for (const c of CREDITS) {
        const h = LINE_H[c[0]];
        y += h;
        if (y < 20 || y > 420) continue;
        if (c[0] === 'h') cardText(ctx, tr(c[1]), W / 2, y, 56, '#f2b84b', INK, 'center', 9720);
        else if (c[0] === 's') cardText(ctx, tr(c[1]), W / 2, y, 26, '#efe0bd', INK, 'center', 9730);
        else if (c[0] === 't') cardText(ctx, tr(c[1]), W / 2, y, 24, '#c8442e', '#efe0bd', 'center', 9740);
        else if (c[0] === 'r') {
          ctx.font = 'bold 20px Georgia, serif';
          ctx.fillStyle = '#f3e6c4';
          ctx.textAlign = 'right';
          ctx.fillText(tr(c[1]), W / 2 - 14, y);
          ctx.font = 'italic 18px Georgia, serif';
          ctx.textAlign = 'left';
          ctx.fillStyle = '#d8c7a8';
          ctx.fillText(tr(c[2]), W / 2 + 14, y);
        } else if (c[0] === 'p') {
          ctx.font = 'italic 18px Georgia, serif';
          ctx.fillStyle = '#efe0bd';
          ctx.textAlign = 'center';
          ctx.fillText(tr(c[1]), W / 2, y);
        }
      }
      ctx.restore();
    }
    // saludo del reparto sobre el escenario (delante de la pantalla)
    this.drawCast(ctx, t);
    if (t >= scrollStart) {
      if (t >= this.finT()) {
        const k = clamp((t - this.finT()) / 0.4, 0, 1);
        starburst(ctx, W / 2, 210, 150 * k, 20, '#e3b23c', 9750, t * 0.3);
        cardText(ctx, tr('FIN'), W / 2, 220, 96 * k, '#fff6c8', INK, 'center', 9760);
        if (Math.floor(t * 2) % 2 === 0) cardText(ctx, tr('Pulsa para volver al mapa'), W / 2, 330, 18, '#fff6c8', INK, 'center', 9770);
      }
    }
    // iris de salida
    if (this.leaving >= 0) {
      const r = Math.max(1, 620 * (1 - this.leaving / 0.6));
      ctx.fillStyle = '#0a0604';
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2, true);
      ctx.fill();
    }
  }

  drawCast(ctx, t) {
    const bow = (ph) => Math.max(0, Math.sin(t * 1.6 + ph)) ** 3;
    const enter = (d) => clamp((t - d) / 0.8, 0, 1);
    // Nubarrona flota arriba a la izquierda, ya sin lluvia
    let k = enter(0.4);
    drawNubarrona(ctx, 120, 170 + (1 - k) * -300 + bow(0) * 10, 0.5, { t, mood: 'smug', hat: true, arms: 'up', look: [0.5, 0.4], id: 9800 });
    // Espantajo saluda a la derecha
    k = enter(0.8);
    ctx.save();
    ctx.translate(820 + (1 - k) * 300, GROUND);
    ctx.scale(-1, 1);
    drawEspantajo(ctx, 0, 0, 0.62, { t, pose: 'salute', mood: 'smug', crow: false, look: [0.6, 0], id: 9810 });
    ctx.restore();
    drawCrow(ctx, 900 + (1 - k) * 300, 150 + Math.sin(t * 3) * 10, 1.3, { t, id: 9815, flip: -1, look: [-1, 0.2] });
    // hollín y polillas a los pies
    k = enter(1.2);
    drawHollin(ctx, 330 - (1 - k) * 400, GROUND, 1, { t, hop: bow(1) > 0.5 ? 1 : 0, look: [1, -0.2], id: 9820 });
    drawMoth(ctx, 250, 330 + Math.sin(t * 2) * 20, 1.1, { t, flip: 1, id: 9830 });
    drawMoth(ctx, 580, 280 + Math.cos(t * 2) * 20, 1.1, { t: t + 1, flip: -1, id: 9840 });
    // Madame Polilla hace una gran reverencia
    k = enter(1.6);
    drawPolilla(ctx, 690 + (1 - k) * 300, 350 + bow(2) * 24, 0.5, { t, mood: 'diva', arms: bow(2) > 0.3 ? 'clasp' : 'pose', torn: true, flap: 0.6, id: 9850 });
    // Chispa en el centro, con Pabilo
    this.pabilo.draw(ctx);
    this.chispa.draw(ctx);
  }
}
