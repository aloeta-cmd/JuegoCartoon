// Pantalla de carga («Enhebrando la película…») y de error con reintento.
// Sólo aparece si el código de una función tarda en llegar (red lenta) o falla.
import { cardText, INK } from '../engine/ink.js';
import { W, H } from './consts.js';
import { drawPanel, drawMenuList, tapList } from './ui.js';
import { decoTitle } from './deco.js';
import { tr } from '../i18n/index.js';

const SHOW_AFTER = 0.25; // no parpadear si la carga es instantánea

export class Loading {
  constructor(app, load, onReady) {
    this.app = app;
    this.load = load;
    this.onReady = onReady;
    this.t = 0;
    this.sel = 0;
    this.irisIn = false;
    this.irisOut = false;
    this.start();
  }

  start() {
    this.error = null;
    this.t = 0;
    this.load().then(
      (r) => this.app.scene === this && this.onReady(r),
      (e) => {
        this.error = e;
        this.app.audio.sfx('hurt');
      }
    );
  }

  update(dt) {
    this.t += dt;
    if (!this.error) return;
    const inp = this.app.input;
    if (inp.pressed('up') || inp.pressed('down')) this.sel = 1 - this.sel;
    const tapped = tapList(inp.tap, 2, W / 2, 350, 40);
    if (tapped >= 0) this.sel = tapped;
    if (inp.ok() || tapped >= 0) {
      this.app.audio.sfx('select');
      if (this.sel === 0) this.start();
      else this.app.goMap();
    } else if (inp.pressed('back')) this.app.goMap();
  }

  draw(ctx) {
    ctx.fillStyle = '#1b130c';
    ctx.fillRect(0, 0, W, H);
    if (this.error) {
      drawPanel(ctx, W / 2, H / 2, 560, 300, 9100);
      decoTitle(ctx, tr('¡Se rompió la película!'), W / 2, 190, 28, { id: 9110, t: this.t, color: '#f08a5d' });
      ctx.font = 'italic 17px Georgia, serif';
      ctx.fillStyle = '#2a1d12';
      ctx.textAlign = 'center';
      ctx.fillText(tr('No se pudo cargar esta función. Comprueba la conexión.'), W / 2, 250);
      drawMenuList(ctx, [tr('Reintentar'), tr('Volver al mapa')], this.sel, W / 2, 350, 40, this.t);
      return;
    }
    if (this.t < SHOW_AFTER) return;
    // bobina que gira
    const cx = W / 2;
    const cy = H / 2 - 20;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.t * 4);
    ctx.fillStyle = '#e9d9b0';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1b130c';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 26, Math.sin(a) * 26, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    const dots = '.'.repeat(1 + (Math.floor(this.t * 3) % 3));
    cardText(ctx, tr('Enhebrando la película') + dots, W / 2, cy + 90, 22, '#f3e6c4', INK, 'center', 9120);
  }
}
