// Utilidades de "tinta": trazo de grosor variable, línea que tiembla (boil),
// extremidades de manguera, guantes y ojos de pastel. Todo por código.

export const INK = '#1b130c';
export const PAPER = '#f3e6c4';

// ---------- Aleatorio determinista ----------
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(n) {
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

// ---------- Boil: la línea cambia 12 veces por segundo (animación "en dos") ----------
export const boil = {
  frame: 0, // fotograma de animación a 24 fps
  seed: 0, // cambia cada 2 fotogramas de animación
  amount: 1,
  update(timeSec) {
    this.frame = Math.floor(timeSec * 24);
    this.seed = Math.floor(timeSec * 12) % 3; // ciclo de 3 dibujos, como en los clásicos
  },
};

// jitter en [-1, 1] estable para un id y un dibujo del ciclo de boil
export function jit(id) {
  return hash((id * 7919 + boil.seed * 104729) | 0) * 2 - 1;
}

// Tiempo "en dos": cuantiza t a 24 fps para que las poses salten como en celuloide.
export function t24(t) {
  return Math.floor(t * 24) / 24;
}

// ---------- Trazo de grosor variable ----------
// pts: [[x,y],...]; w: grosor máximo; taper: 0..1 cuánto afinan las puntas
export function stroke(ctx, pts, w, color = INK, id = 1, taper = 0.75, wob = 0.8) {
  const n = pts.length;
  if (n < 2) return;
  const left = [];
  const right = [];
  for (let i = 0; i < n; i++) {
    const p = pts[Math.max(0, i - 1)];
    const q = pts[Math.min(n - 1, i + 1)];
    let dx = q[0] - p[0];
    let dy = q[1] - p[1];
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    const t = i / (n - 1);
    const prof = 1 - taper * Math.pow(Math.abs(t * 2 - 1), 2);
    const hw = w * 0.5 * prof * (1 + 0.25 * jit(id + i * 13));
    const jx = jit(id + i * 31) * wob * boil.amount;
    const jy = jit(id + i * 37) * wob * boil.amount;
    left.push([pts[i][0] - dy * hw + jx, pts[i][1] + dx * hw + jy]);
    right.push([pts[i][0] + dy * hw + jx, pts[i][1] - dx * hw + jy]);
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(left[0][0], left[0][1]);
  for (let i = 1; i < n; i++) ctx.lineTo(left[i][0], left[i][1]);
  for (let i = n - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
  ctx.closePath();
  ctx.fill();
  // puntas redondeadas
  const e0 = pts[0];
  const e1 = pts[n - 1];
  const r0 = w * 0.5 * (1 - taper);
  if (r0 > 0.4) {
    ctx.beginPath();
    ctx.arc(e0[0], e0[1], r0, 0, Math.PI * 2);
    ctx.arc(e1[0], e1[1], r0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// muestrea una curva cuadrática
export function quad(x1, y1, cx, cy, x2, y2, seg = 10) {
  const out = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    const u = 1 - t;
    out.push([u * u * x1 + 2 * u * t * cx + t * t * x2, u * u * y1 + 2 * u * t * cy + t * t * y2]);
  }
  return out;
}

// ---------- Formas con contorno de tinta ----------
// Path de una elipse temblorosa
export function blobPath(ctx, x, y, rx, ry, id = 1, wob = 1, rot = 0, n = 18) {
  ctx.beginPath();
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  for (let i = 0; i <= n; i++) {
    const a = ((i % n) / n) * Math.PI * 2;
    const k = 1 + jit(id + (i % n) * 17) * 0.025 * wob * boil.amount;
    const px = Math.cos(a) * rx * k;
    const py = Math.sin(a) * ry * k;
    const X = x + px * c - py * s;
    const Y = y + px * s + py * c;
    if (i === 0) ctx.moveTo(X, Y);
    else ctx.lineTo(X, Y);
  }
  ctx.closePath();
}

// Óvalo relleno con contorno de grosor variable (más grueso abajo-derecha, como pincel)
export function inkBlob(ctx, x, y, rx, ry, fill, lw = 3, id = 1, rot = 0) {
  const off = lw * 0.35;
  ctx.fillStyle = INK;
  blobPath(ctx, x + off * 0.6, y + off, rx + lw * 0.8, ry + lw * 0.8, id + 5, 1, rot);
  ctx.fill();
  if (fill) {
    ctx.fillStyle = fill;
    blobPath(ctx, x - off * 0.3, y - off * 0.4, rx, ry, id, 1, rot);
    ctx.fill();
  }
}

// Polígono con contorno de tinta
export function inkPoly(ctx, pts, fill, lw = 3, id = 1) {
  ctx.beginPath();
  pts.forEach((p, i) => {
    const X = p[0] + jit(id + i * 11) * 0.7 * boil.amount;
    const Y = p[1] + jit(id + i * 19) * 0.7 * boil.amount;
    if (i === 0) ctx.moveTo(X, Y);
    else ctx.lineTo(X, Y);
  });
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.lineJoin = 'round';
  ctx.lineWidth = lw;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

// ---------- Extremidad de manguera ----------
export function hose(ctx, x1, y1, x2, y2, bend, w = 5, id = 1, color = INK) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const cx = mx - (dy / len) * bend;
  const cy = my + (dx / len) * bend;
  stroke(ctx, quad(x1, y1, cx, cy, x2, y2, 8), w, color, id, 0.15, 0.5);
}

// ---------- Guante blanco ----------
// ang: dirección hacia donde apunta la mano; open: 0 puño, 1 mano abierta
export function glove(ctx, x, y, ang, s = 1, id = 1, open = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.scale(s, s);
  // puño del guante (cuff)
  inkBlob(ctx, -6, 0, 4, 6.5, '#fffaf0', 2, id + 3);
  // palma
  inkBlob(ctx, 2, 0, 7.5, 7, '#fffaf0', 2.2, id);
  // pulgar
  inkBlob(ctx, 3, -6.5, 3.4, 2.6, '#fffaf0', 1.8, id + 9, -0.5);
  if (open > 0.5) {
    for (let i = 0; i < 3; i++) inkBlob(ctx, 9.5, -3 + i * 3.4, 3.6, 1.7, '#fffaf0', 1.5, id + 20 + i);
  }
  // las tres líneas del dorso
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = -1; i <= 1; i++) {
    ctx.moveTo(-1, i * 2.4);
    ctx.lineTo(4, i * 2.6);
  }
  ctx.stroke();
  ctx.restore();
}

// ---------- Ojo de pastel ----------
export function pieEye(ctx, x, y, w, h, lx = 0, ly = 0, id = 1, blink = 0) {
  if (blink > 0.85) {
    stroke(ctx, quad(x - w, y, x, y + h * 0.4, x + w, y, 6), 2.6, INK, id, 0.6);
    return;
  }
  const hh = h * (1 - blink);
  inkBlob(ctx, x, y, w, hh, '#fffaf0', 2, id);
  // pupila con cuña de pastel
  const px = x + lx * w * 0.35;
  const py = y + ly * hh * 0.3 + hh * 0.12;
  const pw = w * 0.55;
  const ph = Math.min(hh * 0.68, h * 0.68);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(px, py, pw, ph, 0, 0, Math.PI * 2);
  ctx.fill();
  // la cuña
  ctx.fillStyle = '#fffaf0';
  ctx.beginPath();
  ctx.moveTo(px + pw * 0.15, py - ph * 0.15);
  ctx.lineTo(px + pw * 0.95, py - ph * 0.55);
  ctx.lineTo(px + pw * 0.75, py - ph * 0.95);
  ctx.closePath();
  ctx.fill();
}

// ---------- Texto de cartel ----------
export function cardText(ctx, text, x, y, size, fill = '#f6e7bf', outline = INK, align = 'center', id = 1, font = 'Georgia, serif') {
  ctx.save();
  ctx.font = `bold ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  const jx = jit(id) * 0.8 * boil.amount;
  const jy = jit(id + 3) * 0.8 * boil.amount;
  ctx.translate(x + jx, y + jy);
  ctx.rotate(jit(id + 7) * 0.006 * boil.amount);
  ctx.lineWidth = Math.max(3, size * 0.16);
  ctx.strokeStyle = outline;
  ctx.strokeText(text, 0, size * 0.06);
  ctx.fillStyle = fill;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

// Estrellita de impacto (estilo onomatopeya de los 30)
export function starburst(ctx, x, y, r, n, fill, id = 1, rot = 0) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i / (n * 2)) * Math.PI * 2;
    const rr = i % 2 ? r * 0.45 : r * (0.9 + 0.15 * jit(id + i));
    pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
  }
  inkPoly(ctx, pts, fill, 2.5, id);
}

export { hash };
