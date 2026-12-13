// Pantalla de victoria: la edición extra de "La Gaceta de Villa Farolillo".
import { cardText, inkPoly, starburst, inkBlob, INK } from '../engine/ink.js';
import { W, H } from './consts.js';
import { drawMenuList, wrapText, tapList } from './ui.js';
import { save } from './save.js';
import { grade } from './grade.js';
import { tr } from '../i18n/index.js';

export { grade };

export class Results {
  constructor(app, r) {
    this.app = app;
    this.r = r;
    this.g = grade(r, r.boss.grading?.time);
    this.t = 0;
    this.sel = 0;
    this.newBest = save.record(r.boss.id, this.g, r.time);
    this.opts = r.boss.final ? ['¡Ver el final!', 'Otra función', 'Volver al mapa'] : ['Otra función', 'Volver al mapa'];
    app.audio.play('title');
    document.body.classList.remove('playing');
  }

  update(dt) {
    const inp = this.app.input;
    this.t += dt;
    if (this.t < 1.2) return;
    const n = this.opts.length;
    if (inp.pressed('up')) {
      this.sel = (this.sel + n - 1) % n;
      this.app.audio.sfx('tick');
    }
    if (inp.pressed('down')) {
      this.sel = (this.sel + 1) % n;
      this.app.audio.sfx('tick');
    }
    const tapped = tapList(inp.tap, n, W / 2 + 250, this.listY(), 38, 140);
    if (tapped >= 0) this.sel = tapped;
    if (inp.ok() || tapped >= 0) {
      this.app.audio.sfx('select');
      const o = this.opts[this.sel];
      if (o === '¡Ver el final!') this.app.showEnding();
      else if (o === 'Otra función') this.app.startFight(this.r.boss.id);
      else this.app.goMap();
    }
  }

  draw(ctx) {
    const t = this.t;
    // fondo: mesa de madera
    ctx.fillStyle = '#4a2c18';
    ctx.fillRect(0, 0, W, H);
    // el periódico entra girando
    const k = Math.min(1, t / 0.7);
    const spin = (1 - k) * Math.PI * 4;
    const sc = 0.2 + 0.8 * k;
    ctx.save();
    ctx.translate(W / 2, H / 2 - 10);
    ctx.rotate(spin - 0.03);
    ctx.scale(sc, sc);
    ctx.translate(-W / 2, -H / 2);
    this.drawPaper(ctx);
    ctx.restore();
    if (t > 1.2) {
      drawMenuList(
        ctx,
        this.opts.map((o) => tr(o)),
        this.sel,
        W / 2 + 250,
        this.listY(),
        38,
        t
      );
    }
  }

  listY() {
    return this.opts.length > 2 ? 446 : 468;
  }

  drawPaper(ctx) {
    const r = this.r;
    const x0 = 120;
    const y0 = 20;
    const w = 720;
    const h = 420;
    inkPoly(
      ctx,
      [
        [x0, y0],
        [x0 + w, y0 + 4],
        [x0 + w - 4, y0 + h],
        [x0 + 3, y0 + h - 3],
      ],
      '#efe3c6',
      3,
      7000
    );
    ctx.fillStyle = '#2a1d12';
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.fillText(tr('LA GACETA DE VILLA FAROLILLO'), W / 2, y0 + 46);
    ctx.font = '13px Georgia, serif';
    ctx.fillText(tr('EDICIÓN EXTRA  ·  MEDIANOCHE  ·  2 CÉNTIMOS'), W / 2, y0 + 68);
    ctx.fillRect(x0 + 20, y0 + 76, w - 40, 3);
    ctx.fillRect(x0 + 20, y0 + 82, w - 40, 1);
    let fs = 38;
    ctx.font = `bold ${fs}px Georgia, serif`;
    while (ctx.measureText(r.boss.headline).width > w - 50 && fs > 22) ctx.font = `bold ${--fs}px Georgia, serif`;
    ctx.fillText(r.boss.headline, W / 2, y0 + 124);
    if (r.easy || r.coop) {
      ctx.save();
      ctx.translate(x0 + w - 85, y0 + h - 30);
      ctx.rotate(0.18);
      ctx.strokeStyle = '#3f8f86';
      ctx.lineWidth = 3;
      ctx.strokeRect(-60, -16, 120, 32);
      ctx.fillStyle = '#3f8f86';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.fillText(r.easy && r.coop ? tr('MATINÉ A DÚO') : r.easy ? tr('MATINÉ') : tr('A DÚO'), 0, 5);
      ctx.restore();
    }

    // "fotografía"
    const px = x0 + 30;
    const py = y0 + 148;
    ctx.fillStyle = '#8f8a80';
    ctx.fillRect(px, py, 250, 170);
    ctx.save();
    ctx.beginPath();
    ctx.rect(px, py, 250, 170);
    ctx.clip();
    ctx.fillStyle = '#b8b2a5';
    ctx.fillRect(px, py, 250, 170);
    ctx.filter = 'grayscale(1) contrast(1.2)';
    r.boss.photo(ctx, px + 125, py + 95, 0.6, this.t);
    ctx.filter = 'none';
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(px, py, 250, 170);
    ctx.font = 'italic 12px Georgia, serif';
    ctx.fillText(tr('{name}, tras la función:', { name: r.boss.name }), px + 125, py + 186);
    ctx.fillText(`«${this.r.boss.quoteWin}»`, px + 125, py + 202);

    // estadísticas
    const sx = x0 + 310;
    let y = py + 14;
    ctx.textAlign = 'left';
    ctx.font = 'bold 20px Georgia, serif';
    const mm = Math.floor(r.time / 60);
    const ss = Math.floor(r.time % 60)
      .toString()
      .padStart(2, '0');
    const lines = [
      [tr('Tiempo en escena'), `${mm}:${ss}`],
      [tr('Golpes recibidos'), `${r.hits}`],
      ...(r.tickets != null
        ? [
            [tr('Entradas doradas'), `${r.tickets} / ${r.ticketsMax}`],
            [tr('Pandilla espantada'), `${r.kills}`],
          ]
        : [
            [tr('Destellos'), `${r.flashes}`],
            [tr('Fogonazos'), `${r.supers}`],
          ]),
    ];
    for (const [a, b] of lines) {
      ctx.fillStyle = '#2a1d12';
      ctx.fillText(a, sx, y + 10);
      ctx.textAlign = 'right';
      ctx.fillText(b, x0 + w - 40, y + 10);
      ctx.textAlign = 'left';
      ctx.fillRect(sx, y + 18, x0 + w - 40 - sx, 1);
      y += 34;
    }
    // la crítica
    const reveal = this.t > 0.9;
    if (reveal) {
      ctx.font = 'bold 16px Georgia, serif';
      ctx.fillText(tr('LA CRÍTICA DICE:'), sx, y + 16);
      for (let i = 0; i < 3; i++) {
        const on = i < this.g.stars;
        drawStar(ctx, sx + 190 + i * 34, y + 10, 13, on ? '#e3b23c' : '#cbbfa5', 7200 + i);
      }
      const s = Math.min(1, (this.t - 0.9) / 0.2);
      cardText(ctx, tr(this.g.word), sx + 150, y + 56, 34 * s, '#c8442e', INK, 'center', 7300);
      if (this.newBest) {
        starburst(ctx, x0 + 40, y0 + 150, 40, 10, '#e3b23c', 7310, this.t);
        cardText(ctx, tr('¡Récord!'), x0 + 40, y0 + 150, 15, '#2a1d12', '#f3e6c4', 'center', 7320);
      }
    }
    ctx.font = '11px Georgia, serif';
    ctx.fillStyle = '#5a4a38';
    ctx.textAlign = 'left';
    wrapText(
      ctx,
      tr(
        'Los vecinos salieron a la plaza con paraguas al revés para recoger la última gota. El Cine de Villa Farolillo anuncia nuevas funciones: el Sargento Espantajo y la misteriosa Madame Polilla.'
      ),
      x0 + 30,
      y0 + h - 34,
      w - 60,
      13
    );
  }
}

function drawStar(ctx, x, y, r, fill, id) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
    const rr = i % 2 ? r * 0.45 : r;
    pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
  }
  inkPoly(ctx, pts, fill, 2, id);
}

export { inkBlob };
