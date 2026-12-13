// Tarjeta de título de cada función: un programa de mano art déco que se abre en iris.
import { cardText, starburst, jit, INK } from '../engine/ink.js';
import { W, H, clamp } from './consts.js';
import { showById } from './shows.js';
import { loadShow } from './registry.js';
import { save } from './save.js';
import { wrapText } from './ui.js';
import { tr } from '../i18n/index.js';

const HOLD = 3.4;

export class TitleCard {
  constructor(app, id) {
    this.app = app;
    this.show = showById(id);
    this.irisIn = false; // la tarjeta abre y cierra su propio iris
    this.irisOut = false;
    loadShow(id).catch(() => {}); // se carga mientras se lee la tarjeta
    this.t = 0;
    this.leaving = -1;
    app.audio.stop();
    app.audio.sfx('fanfare');
    document.body.classList.remove('playing');
  }

  update(dt) {
    const inp = this.app.input;
    this.t += dt;
    if (this.leaving < 0 && (this.t > HOLD || (this.t > 0.7 && (inp.ok() || inp.tap || inp.pressed('pause'))))) {
      this.leaving = 0;
      this.app.audio.sfx('select');
    }
    if (this.leaving >= 0) {
      this.leaving += dt;
      if (this.leaving > 0.45) this.app.startFight(this.show.id);
    }
  }

  draw(ctx) {
    const t = this.t;
    const s = this.show;
    // fondo: sala a oscuras con el haz del proyector
    ctx.fillStyle = '#140c08';
    ctx.fillRect(0, 0, W, H);
    const fl = 0.85 + 0.15 * Math.sin(t * 37) * Math.sin(t * 11);
    const beam = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, 520);
    beam.addColorStop(0, `rgba(255,236,190,${0.35 * fl})`);
    beam.addColorStop(1, 'rgba(255,236,190,0)');
    ctx.fillStyle = beam;
    ctx.fillRect(0, 0, W, H);

    // tarjeta
    const cx = W / 2;
    const cy = H / 2;
    const cw = 760;
    const ch = 440;
    const x0 = cx - cw / 2;
    const y0 = cy - ch / 2;
    ctx.fillStyle = '#efe0bd';
    ctx.fillRect(x0, y0, cw, ch);
    // marco doble con abanicos art déco en las esquinas
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.strokeRect(x0 + 12, y0 + 12, cw - 24, ch - 24);
    ctx.lineWidth = 1.6;
    ctx.strokeRect(x0 + 22, y0 + 22, cw - 44, ch - 44);
    for (const [fx, fy, sx, sy] of [
      [x0 + 22, y0 + 22, 1, 1],
      [x0 + cw - 22, y0 + 22, -1, 1],
      [x0 + 22, y0 + ch - 22, 1, -1],
      [x0 + cw - 22, y0 + ch - 22, -1, -1],
    ]) {
      ctx.save();
      ctx.translate(fx, fy);
      ctx.scale(sx, sy);
      ctx.fillStyle = '#c8442e';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 46, 0, Math.PI / 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#efe0bd';
      ctx.lineWidth = 2;
      for (let i = 1; i < 6; i++) {
        const a = (i / 6) * (Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 46, Math.sin(a) * 46);
        ctx.stroke();
      }
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 46, 0, Math.PI / 2);
      ctx.stroke();
      ctx.restore();
    }
    // rayos detrás del número
    ctx.save();
    ctx.globalAlpha = 0.18;
    starburst(ctx, cx, y0 + 112, 150, 24, '#e3b23c', 9010, t * 0.2);
    ctx.restore();

    const appear = (d) => clamp((t - d) / 0.25, 0, 1);
    ctx.save();
    ctx.globalAlpha = appear(0.25);
    cardText(ctx, tr('EL CINE FAROLILLO PRESENTA'), cx, y0 + 56, 20, '#2a1d12', '#efe0bd', 'center', 9020);
    ctx.restore();
    const k = appear(0.45);
    cardText(ctx, s.final ? tr('GRAN FINAL') : tr('FUNCIÓN Nº {n}', { n: s.num }), cx, y0 + 112, 54 * (0.6 + 0.4 * k), '#e3b23c', INK, 'center', 9030);
    ctx.save();
    ctx.globalAlpha = appear(0.75);
    cardText(ctx, `«${s.title}»`, cx, y0 + 178, 34, '#c8442e', INK, 'center', 9040);
    ctx.restore();

    // retrato en camafeo y reparto
    ctx.save();
    ctx.globalAlpha = appear(1.05);
    const px = x0 + 170;
    const py = y0 + 300;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(px, py, 92, 86, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#d9c39a';
    ctx.fill();
    ctx.clip();
    s.portrait?.(ctx, px, py, 0.75, t);
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(px, py, 92, 86, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(px, py, 100, 94, 0, 0, Math.PI * 2);
    ctx.stroke();

    const tx = x0 + 300;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#2a1d12';
    ctx.font = 'italic 19px Georgia, serif';
    const coop = this.app.coop;
    ctx.fillText(coop ? tr('con la luciérnaga acomodadora y el proyeccionista') : tr('con nuestra luciérnaga acomodadora'), tx, y0 + 252);
    cardText(ctx, coop ? tr('CHISPA Y PABILO') : tr('CHISPA'), tx, y0 + 286, 32, '#f2b84b', INK, 'left', 9050);
    ctx.fillStyle = '#2a1d12';
    ctx.font = 'italic 19px Georgia, serif';
    ctx.fillText(tr('frente a'), tx, y0 + 318);
    cardText(ctx, s.star.toUpperCase(), tx, y0 + 350, 30, '#efe0bd', INK, 'left', 9060);
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = '#5a4030';
    const after = wrapText(ctx, s.blurb, tx, y0 + 380, x0 + cw - 50 - tx, 20);
    const rec = save.get(s.id);
    if (rec?.cleared) {
      ctx.fillStyle = '#c8442e';
      ctx.fillText(tr('Tu mejor crítica: {stars}', { stars: '★'.repeat(rec.stars) + '☆'.repeat(3 - rec.stars) }), tx, (after || y0 + 400) + 4);
    }
    ctx.restore();

    // iris de apertura y cierre
    let iris = clamp(t / 0.45, 0, 1);
    if (this.leaving >= 0) iris = Math.min(iris, 1 - clamp(this.leaving / 0.45, 0, 1));
    if (iris < 1) {
      const r = iris * 620 + 1;
      ctx.fillStyle = '#0a0604';
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.arc(cx + jit(9070) * 2, cy, r, 0, Math.PI * 2, true);
      ctx.fill();
    }
  }
}
