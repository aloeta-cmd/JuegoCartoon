// Pintura de acuarela pregenerada en lienzos fuera de pantalla (se pinta una sola vez).
import { mulberry32, INK } from '../engine/ink.js';

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

// mancha irregular de acuarela con borde de pigmento acumulado
export function wash(g, rnd, x, y, rx, ry, color, alpha = 0.25, layers = 4) {
  g.save();
  for (let l = 0; l < layers; l++) {
    g.beginPath();
    const n = 22;
    const ox = (rnd() - 0.5) * rx * 0.2;
    const oy = (rnd() - 0.5) * ry * 0.2;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      const k = 0.82 + rnd() * 0.3;
      const px = x + ox + Math.cos(a) * rx * k;
      const py = y + oy + Math.sin(a) * ry * k;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
    g.globalAlpha = alpha / (l * 0.4 + 1);
    g.fillStyle = color;
    g.fill();
    g.globalAlpha = alpha * 0.5;
    g.lineWidth = 1.5 + rnd() * 1.5;
    g.strokeStyle = color;
    g.stroke();
  }
  g.restore();
}

// textura de papel (fibras y granulado) multiplicada sobre lo pintado
export function paperTexture(g, w, h, seed = 3, strength = 22) {
  const rnd = mulberry32(seed);
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const n = (rnd() - 0.5) * strength + Math.sin(x * 0.9 + y * 0.13) * 2;
      d[i] = clamp(d[i] + n);
      d[i + 1] = clamp(d[i + 1] + n);
      d[i + 2] = clamp(d[i + 2] + n * 0.9);
    }
  }
  g.putImageData(img, 0, 0);
  // fibras
  g.save();
  g.globalAlpha = 0.06;
  g.strokeStyle = '#5a3d1e';
  g.lineWidth = 0.7;
  for (let i = 0; i < w * h * 0.0004; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + rnd() * 10, y + rnd() * 6 - 3, x + rnd() * 20 - 10, y + rnd() * 10 - 5);
    g.stroke();
  }
  g.restore();
}

const clamp = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);

// línea de tinta de pincel (para fondos, sin boil)
export function brushLine(g, rnd, pts, w, color = INK) {
  g.save();
  g.strokeStyle = color;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (let i = 1; i < pts.length; i++) {
    g.lineWidth = w * (0.6 + rnd() * 0.6);
    g.beginPath();
    g.moveTo(pts[i - 1][0] + (rnd() - 0.5), pts[i - 1][1] + (rnd() - 0.5));
    g.lineTo(pts[i][0] + (rnd() - 0.5), pts[i][1] + (rnd() - 0.5));
    g.stroke();
  }
  g.restore();
}

// polígono pintado: relleno de acuarela + contorno de pincel
export function paintedPoly(g, rnd, pts, color, lw = 2.5, alpha = 0.9, ink = INK) {
  g.save();
  g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
  g.closePath();
  g.globalAlpha = alpha;
  g.fillStyle = color;
  g.fill();
  g.restore();
  // sombreado de acuarela interior
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const minx = Math.min(...xs),
    maxx = Math.max(...xs),
    miny = Math.min(...ys),
    maxy = Math.max(...ys);
  g.save();
  g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
  g.closePath();
  g.clip();
  for (let i = 0; i < 3; i++) {
    wash(g, rnd, minx + rnd() * (maxx - minx), miny + rnd() * (maxy - miny), (maxx - minx) * 0.4, (maxy - miny) * 0.4, 'rgba(60,30,10,1)', 0.05, 2);
  }
  g.restore();
  if (lw > 0) brushLine(g, rnd, [...pts, pts[0]], lw, ink);
}
