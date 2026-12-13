// Galería de hojas de modelo: láminas que se desbloquean jugando. Las imágenes (WebP en
// public/gallery) se cargan bajo demanda, con estado de carga y de error.
import { cardText, INK } from '../engine/ink.js';
import { W, H, clamp } from './consts.js';
import { decoTitle, DECO } from './deco.js';
import { GALLERY, galleryUrl } from './unlocks.js';
import { tr } from '../i18n/index.js';

const cache = new Map(); // url → { img, state: 'loading' | 'ok' | 'error' }
function image(url) {
  let e = cache.get(url);
  if (!e || e.state === 'error') {
    const img = new Image();
    e = { img, state: 'loading' };
    img.onload = () => (e.state = 'ok');
    img.onerror = () => (e.state = 'error');
    img.src = url;
    cache.set(url, e);
  }
  return e;
}

const COLS = 4;
const FW = 196;
const FH = 140;

export class Gallery {
  constructor(app) {
    this.kind = 'gallery';
    this.app = app;
    this.t = 0;
    this.sel = 0;
    this.view = null; // índice abierto a pantalla completa
    this.msgT = 0;
    app.audio.play('menu');
  }

  frameXY(i) {
    const row = Math.floor(i / COLS);
    const inRow = row === 0 ? COLS : GALLERY.length - COLS;
    const col = i % COLS;
    const x0 = W / 2 - ((inRow - 1) * (FW + 24)) / 2;
    return [x0 + col * (FW + 24), 190 + row * (FH + 70)];
  }

  update(dt) {
    this.t += dt;
    this.msgT -= dt;
    const inp = this.app.input;
    const a = this.app.audio;
    if (this.view != null) {
      if (inp.ok() || inp.tap || inp.pressed('back') || inp.pressed('pause')) {
        this.view = null;
        a.sfx('tick');
      } else if (inp.pressed('left') || inp.pressed('right')) {
        const d = inp.pressed('left') ? -1 : 1;
        let i = this.view;
        do i = (i + d + GALLERY.length) % GALLERY.length;
        while (!GALLERY[i].unlocked());
        this.view = i;
        a.sfx('tick');
      }
      return;
    }
    if (inp.pressed('back') || inp.pressed('pause')) return this.app.goMenu();
    const n = GALLERY.length;
    if (inp.pressed('left')) this.sel = (this.sel + n - 1) % n;
    if (inp.pressed('right')) this.sel = (this.sel + 1) % n;
    if (inp.pressed('up') || inp.pressed('down')) this.sel = clamp(this.sel + (this.sel < COLS ? COLS : -COLS), 0, n - 1);
    if (['left', 'right', 'up', 'down'].some((k) => inp.pressed(k))) a.sfx('tick');
    let open = inp.ok();
    if (inp.tap) {
      const [tx, ty] = inp.tap;
      if (tx < 140 && ty < 60) return this.app.goMenu();
      GALLERY.forEach((g, i) => {
        const [x, y] = this.frameXY(i);
        if (Math.abs(tx - x) < FW / 2 && Math.abs(ty - y) < FH / 2 + 20) {
          this.sel = i;
          open = true;
        }
      });
    }
    if (open) {
      if (GALLERY[this.sel].unlocked()) {
        this.view = this.sel;
        a.sfx('select');
      } else {
        this.msgT = 1.6;
        a.sfx('warn');
      }
    }
  }

  draw(ctx) {
    const t = this.t;
    ctx.fillStyle = '#2b1d24';
    ctx.fillRect(0, 0, W, H);
    // papel pintado art déco
    ctx.strokeStyle = 'rgba(227,178,60,0.12)';
    ctx.lineWidth = 2;
    for (let x = -40; x < W + 40; x += 48)
      for (let y = 0; y < H + 40; y += 48) {
        ctx.beginPath();
        ctx.arc(x + ((y / 48) % 2) * 24, y, 18, Math.PI, 0);
        ctx.stroke();
      }
    decoTitle(ctx, tr('GALERÍA'), W / 2, 58, 34, { id: 9800, t });
    cardText(ctx, tr('Hojas de modelo del Estudio Farolillo'), W / 2, 104, 17, DECO.cream, INK, 'center', 9805);
    cardText(ctx, tr('◂ Menú'), 66, 30, 18, DECO.cream, INK, 'center', 9806);
    const unlockedN = GALLERY.filter((g) => g.unlocked()).length;
    cardText(ctx, `${unlockedN} / ${GALLERY.length}`, W - 70, 30, 20, DECO.gold, INK, 'center', 9807);
    GALLERY.forEach((g, i) => this.drawFrame(ctx, g, i));
    const g = GALLERY[this.sel];
    const label = g.unlocked() ? tr(g.title) : `${tr('Bloqueada')} · ${tr(g.hint)}`;
    cardText(ctx, label, W / 2, H - 34, 19, this.msgT > 0 ? '#f08a5d' : DECO.cream, INK, 'center', 9808);
    if (this.view != null) this.drawViewer(ctx);
  }

  drawFrame(ctx, g, i) {
    const [x, y] = this.frameXY(i);
    const on = i === this.sel;
    const lift = on ? -6 + Math.sin(this.t * 4) * 2 : 0;
    ctx.save();
    ctx.translate(x, y + lift);
    // marco dorado
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(-FW / 2 + 6, -FH / 2 + 8, FW, FH);
    ctx.fillStyle = on ? DECO.goldPale : DECO.gold;
    ctx.fillRect(-FW / 2 - 8, -FH / 2 - 8, FW + 16, FH + 16);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(-FW / 2 - 8, -FH / 2 - 8, FW + 16, FH + 16);
    ctx.fillStyle = '#1b130c';
    ctx.fillRect(-FW / 2, -FH / 2, FW, FH);
    if (g.unlocked()) {
      const e = image(galleryUrl(g.id, true));
      if (e.state === 'ok') ctx.drawImage(e.img, -FW / 2, -FH / 2, FW, FH);
      else this.spinnerOrError(ctx, e.state, 0, 0, 0.5);
    } else {
      ctx.fillStyle = '#3a2a33';
      ctx.fillRect(-FW / 2, -FH / 2, FW, FH);
      cardText(ctx, '?', 0, -6, 60, '#5d4752', INK, 'center', 9810 + i);
      cardText(ctx, '🔒', 0, 42, 18, '#8d8070', INK, 'center', 9820 + i);
    }
    ctx.restore();
  }

  spinnerOrError(ctx, state, x, y, s = 1) {
    if (state === 'error') {
      cardText(ctx, tr('No se pudo cargar'), x, y, 16 * s + 4, '#f08a5d', INK, 'center', 9830);
      return;
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(this.t * 5);
    ctx.strokeStyle = DECO.gold;
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.arc(0, 0, 22 * s, 0, Math.PI * 1.4);
    ctx.stroke();
    ctx.restore();
  }

  drawViewer(ctx) {
    const g = GALLERY[this.view];
    ctx.fillStyle = 'rgba(10,6,4,0.92)';
    ctx.fillRect(0, 0, W, H);
    const e = image(galleryUrl(g.id));
    const iw = 720;
    const ih = 510;
    if (e.state === 'ok') {
      const k = Math.min(iw / e.img.width, ih / e.img.height);
      const w = e.img.width * k;
      const h = e.img.height * k;
      ctx.drawImage(e.img, W / 2 - w / 2, 14, w, h);
    } else {
      this.spinnerOrError(ctx, e.state, W / 2, H / 2 - 20);
      if (e.state === 'loading') cardText(ctx, tr('Revelando la lámina...'), W / 2, H / 2 + 30, 18, DECO.cream, INK, 'center', 9840);
    }
    cardText(ctx, `◂  ${tr(g.title)}  ▸`, W / 2, H - 14, 16, DECO.gold, INK, 'center', 9850);
  }
}
