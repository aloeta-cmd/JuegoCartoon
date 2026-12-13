// Escenas de la Función Doble: la tarjeta de cada acto («Entreacto») y la cartelera final con el rango.
import { cardText, starburst, INK } from '../engine/ink.js';
import { W, H } from './consts.js';
import { drawPanel, drawMenuList, tapList } from './ui.js';
import { decoTitle, decoRule, DECO } from './deco.js';
import { showById } from './shows.js';
import { loadShow } from './registry.js';
import { contentById } from '../content/index.js';
import { rushRank } from './grade.js';
import { save } from './save.js';
import { fmtClock } from './rush.js';
import { tr } from '../i18n/index.js';

function curtainBg(ctx, t) {
  ctx.fillStyle = '#1f1426';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, H * 0.6);
  for (let i = 0; i < 28; i++) {
    ctx.rotate((Math.PI * 2) / 28);
    ctx.fillStyle = i % 2 ? 'rgba(242,213,138,0.08)' : 'rgba(242,213,138,0.02)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(900, -50 - Math.sin(t + i) * 4);
    ctx.lineTo(900, 50);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

const ACT = (i, n) => (i === 0 ? 'PRIMER ACTO' : i === n - 1 ? 'ACTO FINAL' : 'SEGUNDO ACTO');

// Tarjeta antes de cada acto
export class RushCard {
  constructor(app) {
    this.app = app;
    this.kind = 'rush-card';
    this.rush = app.rush;
    this.id = this.rush.current;
    this.t = 0;
    loadShow(this.id).catch(() => {});
    app.audio.stop();
    app.audio.sfx('fanfare');
    document.body.classList.remove('playing');
  }

  update(dt) {
    this.t += dt;
    const inp = this.app.input;
    if (this.t > 2.6 || (this.t > 0.8 && (inp.ok() || inp.tap))) {
      if (!this.going) {
        this.going = true;
        this.app.startFight(this.id);
      }
    }
  }

  draw(ctx) {
    const t = this.t;
    curtainBg(ctx, t);
    const r = this.rush;
    decoTitle(ctx, tr('FUNCIÓN DOBLE'), W / 2, 70, 34, { id: 9500, t });
    cardText(ctx, tr(ACT(r.idx, r.total)), W / 2, 140, 30, DECO.goldPale, INK, 'center', 9510);
    const s = showById(this.id);
    s.portrait(ctx, W / 2, 290, 0.9, t);
    cardText(ctx, (contentById(this.id).name && tr(contentById(this.id).name)).toUpperCase(), W / 2, 430, 34, DECO.cream, INK, 'center', 9520);
    decoRule(ctx, W / 2, 462, 300);
    if (r.idx > 0) {
      cardText(ctx, `⏱ ${fmtClock(r.time)}`, W / 2, 492, 22, DECO.gold, INK, 'center', 9530);
      cardText(ctx, tr('+{n} bombilla en el entreacto', { n: r.cfg.refill }), W / 2, 520, 15, DECO.cream, INK, 'center', 9540);
    } else cardText(ctx, tr('Tres jefes seguidos · un solo cronómetro'), W / 2, 500, 18, DECO.cream, INK, 'center', 9530);
  }
}

// Cartelera final con parciales, total y rango
export class RushResults {
  constructor(app, rush) {
    this.app = app;
    this.kind = 'rush-results';
    this.rush = rush;
    this.t = 0;
    this.sel = 0;
    this.r = rushRank({ time: rush.time, hits: rush.hits, flashes: rush.flashes, coop: rush.coop }, rush.cfg);
    const hadS = save.rush?.rank === 'S';
    this.record = save.recordRush(this.r.rank, rush.time);
    this.unlocked = this.r.rank === 'S' && !hadS;
    this.opts = ['Otra Función Doble', 'Volver al menú'];
    app.audio.play('title');
    app.audio.sfx(this.r.rank === 'S' || this.r.rank === 'A' ? 'victory' : 'fanfare');
    document.body.classList.remove('playing');
  }

  update(dt) {
    this.t += dt;
    if (this.t < 1.4) return;
    const inp = this.app.input;
    if (inp.pressed('up') || inp.pressed('down')) {
      this.sel = 1 - this.sel;
      this.app.audio.sfx('tick');
    }
    const tapped = tapList(inp.tap, 2, 735, 410, 36, 140);
    if (tapped >= 0) this.sel = tapped;
    if (inp.ok() || tapped >= 0) {
      this.app.audio.sfx('select');
      if (this.sel === 0) this.app.startRush();
      else this.app.goMenu();
    }
  }

  draw(ctx) {
    const t = this.t;
    const R = this.rush;
    curtainBg(ctx, t);
    drawPanel(ctx, W / 2, H / 2 + 20, 860, 440, 9600);
    decoTitle(ctx, tr('FUNCIÓN DOBLE'), W / 2, 62, 32, { id: 9610, t });
    // parciales
    ctx.font = 'bold 19px Georgia, serif';
    let y = 156;
    R.splits.forEach((sp, i) => {
      const reveal = t > 0.25 + i * 0.25;
      if (!reveal) return;
      ctx.fillStyle = '#2a1d12';
      ctx.textAlign = 'left';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.fillStyle = '#7a5a3a';
      ctx.fillText(tr(ACT(i, R.total)), 110, y - 18);
      ctx.font = 'bold 19px Georgia, serif';
      ctx.fillStyle = '#2a1d12';
      ctx.fillText(tr(contentById(sp.id).name), 110, y);
      ctx.textAlign = 'right';
      ctx.fillText(fmtClock(sp.time), 560, y);
      ctx.fillRect(110, y + 9, 450, 1);
      y += 52;
    });
    if (t > 1) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#c8442e';
      ctx.font = 'bold 22px Georgia, serif';
      ctx.fillText(tr('Tiempo total'), 110, y + 6);
      ctx.textAlign = 'right';
      ctx.fillText(fmtClock(R.time), 560, y + 6);
      ctx.font = 'bold 18px Georgia, serif';
      ctx.fillStyle = '#2a1d12';
      ctx.textAlign = 'left';
      ctx.fillText(tr('Golpes recibidos'), 110, y + 44);
      ctx.fillText(tr('Destellos'), 110, y + 72);
      ctx.textAlign = 'right';
      ctx.fillText(String(R.hits), 560, y + 44);
      ctx.fillText(String(R.flashes), 560, y + 72);
    }
    // rango
    if (t > 1.2) {
      const k = Math.min(1, (t - 1.2) / 0.25);
      const col = { S: '#e3b23c', A: '#e07b39', B: '#4f8a86', C: '#8d8070' }[this.r.rank];
      starburst(ctx, 735, 215, 105 * k, 16, col, 9620, t * 0.4);
      cardText(ctx, this.r.rank, 735, 215, 115 * k, '#fff6c8', INK, 'center', 9630);
      cardText(ctx, tr('RANGO'), 735, 104, 22, '#2a1d12', DECO.cream, 'center', 9640);
      if (this.record) cardText(ctx, tr('¡Nuevo récord!'), 735, 338, 20, '#c8442e', DECO.cream, 'center', 9650);
      const best = save.rush;
      if (best) cardText(ctx, tr('Mejor: {rank} · {time}', { rank: best.rank, time: fmtClock(best.time) }), 735, 362, 15, '#2a1d12', DECO.cream, 'center', 9660);
    }
    if (this.unlocked && t > 1.6) cardText(ctx, tr('¡Desbloqueado en la Galería: Cartel del reparto!'), W / 2, 520, 17, DECO.goldPale, INK, 'center', 9670);
    if (t > 1.4)
      drawMenuList(
        ctx,
        this.opts.map((o) => tr(o)),
        this.sel,
        735,
        410,
        36,
        t
      );
  }
}
