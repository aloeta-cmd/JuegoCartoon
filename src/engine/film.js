// Filtros de película: grano, viñeta, rayones, polvo, parpadeo y vaivén de la ventanilla.
import { mulberry32 } from './ink.js';

export class Film {
  constructor(W, H) {
    this.W = W;
    this.H = H;
    this.grains = [];
    const rnd = mulberry32(1931);
    for (let k = 0; k < 4; k++) {
      const c = document.createElement('canvas');
      c.width = c.height = 192;
      const g = c.getContext('2d');
      const img = g.createImageData(192, 192);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = rnd();
        const on = v < 0.5;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = on ? 255 : 0;
        img.data[i + 3] = Math.floor(Math.abs(v - 0.5) * 2 * 90);
      }
      g.putImageData(img, 0, 0);
      this.grains.push(c);
    }
    this.patterns = null;

    // viñeta + tono cálido
    const v = document.createElement('canvas');
    v.width = W;
    v.height = H;
    const vg = v.getContext('2d');
    const grad = vg.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, H * 0.95);
    grad.addColorStop(0, 'rgba(40,20,5,0)');
    grad.addColorStop(0.7, 'rgba(40,20,5,0.25)');
    grad.addColorStop(1, 'rgba(15,8,2,0.75)');
    vg.fillStyle = grad;
    vg.fillRect(0, 0, W, H);
    this.vignette = v;

    this.rnd = mulberry32(7);
    this.scratches = [];
    this.specks = [];
    this.weave = { x: 0, y: 0 };
    this.flicker = 0;
    this.flash = 0; // destello blanco (rayos, golpes)
    this.shake = 0;
    this.lastFrame = -1;
    this.grainIdx = 0;
    this.grainOff = [0, 0];
  }

  // se llama una vez por fotograma de juego
  step(frame24, dt) {
    this.flash = Math.max(0, this.flash - dt * 3);
    this.shake = Math.max(0, this.shake - dt * 30);
    if (frame24 === this.lastFrame) return;
    this.lastFrame = frame24;
    const r = this.rnd;
    this.grainIdx = Math.floor(r() * 4);
    this.grainOff = [Math.floor(r() * 192), Math.floor(r() * 192)];
    this.weave.x = (r() - 0.5) * 0.9;
    this.weave.y = (r() - 0.5) * 1.3;
    this.flicker = r() * 0.06;
    // rayones verticales que duran unos fotogramas
    this.scratches = this.scratches.filter((s) => --s.life > 0);
    if (r() < 0.22) this.scratches.push({ x: r() * this.W, life: 1 + Math.floor(r() * 5), w: 0.6 + r() * 1.4, a: 0.15 + r() * 0.35, dark: r() < 0.4 });
    // motas de polvo y pelos
    this.specks = [];
    const n = Math.floor(r() * 4);
    for (let i = 0; i < n; i++) {
      this.specks.push({ x: r() * this.W, y: r() * this.H, r: 0.8 + r() * 2.5, hair: r() < 0.2, a: r() * Math.PI, dark: r() < 0.7 });
    }
  }

  // desplazamiento global (vaivén + sacudida)
  offset() {
    if (this.calm) return [0, 0];
    const s = this.shake;
    return [this.weave.x + (s ? (this.rnd() - 0.5) * s : 0), this.weave.y + (s ? (this.rnd() - 0.5) * s : 0)];
  }

  draw(ctx) {
    const { W, H } = this;
    if (!this.patterns) this.patterns = this.grains.map((g) => ctx.createPattern(g, 'repeat'));
    // grano
    ctx.save();
    ctx.globalAlpha = this.lowGrain ? 0.3 : 0.55;
    ctx.translate(-this.grainOff[0], -this.grainOff[1]);
    ctx.fillStyle = this.patterns[this.grainIdx];
    ctx.fillRect(0, 0, W + 192, H + 192);
    ctx.restore();

    // rayones
    if (!this.calm)
      for (const s of this.scratches) {
        ctx.fillStyle = s.dark ? `rgba(20,10,0,${s.a})` : `rgba(255,245,220,${s.a})`;
        ctx.fillRect(s.x, 0, s.w, H);
      }
    // polvo
    for (const p of this.specks) {
      ctx.fillStyle = p.dark ? 'rgba(15,8,0,0.7)' : 'rgba(255,250,235,0.7)';
      ctx.strokeStyle = ctx.fillStyle;
      if (p.hair) {
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.quadraticCurveTo(p.x + Math.cos(p.a) * 14, p.y + 10, p.x + Math.cos(p.a) * 22, p.y + Math.sin(p.a) * 18);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // viñeta
    ctx.drawImage(this.vignette, 0, 0);
    // parpadeo del proyector
    if (this.flicker > 0.005 && !this.calm) {
      ctx.fillStyle = `rgba(20,10,0,${this.flicker})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (this.flash > 0) {
      ctx.fillStyle = `rgba(255,250,230,${Math.min(this.calm ? 0.18 : 0.85, this.flash)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
}
