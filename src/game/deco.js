// Rótulos art déco comunes a todas las pantallas: placa escalonada («zigurat») con doble filete
// dorado, abanico de rayos y letras con contorno de tinta. Un único estilo para títulos de
// menús, pausa, derrota, carga y errores.
import { cardText, inkPoly, jit, INK } from '../engine/ink.js';

export const DECO = {
  plate: '#2c1f3a',
  plateHi: '#3d2b4f',
  gold: '#e3b23c',
  goldPale: '#f2d58a',
  red: '#c8442e',
  cream: '#f3e6c4',
};

// placa escalonada centrada en (cx, cy) de ancho w y alto h
function stepped(cx, cy, w, h, step) {
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const y0 = cy - h / 2;
  const y1 = cy + h / 2;
  const s = step;
  return [
    [x0 + 2 * s, y0 - s],
    [x1 - 2 * s, y0 - s],
    [x1 - 2 * s, y0],
    [x1 - s, y0],
    [x1 - s, y0 + s],
    [x1, y0 + s],
    [x1, y1 - s],
    [x1 - s, y1 - s],
    [x1 - s, y1],
    [x1 - 2 * s, y1],
    [x1 - 2 * s, y1 + s],
    [x0 + 2 * s, y1 + s],
    [x0 + 2 * s, y1],
    [x0 + s, y1],
    [x0 + s, y1 - s],
    [x0, y1 - s],
    [x0, y0 + s],
    [x0 + s, y0 + s],
    [x0 + s, y0],
    [x0 + 2 * s, y0],
  ];
}

// filete: línea dorada con rombo central y galones
export function decoRule(ctx, cx, y, w, color = DECO.gold) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, y);
  ctx.lineTo(cx - 14, y);
  ctx.moveTo(cx + 14, y);
  ctx.lineTo(cx + w / 2, y);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, y - 7);
  ctx.lineTo(cx + 9, y);
  ctx.lineTo(cx, y + 7);
  ctx.lineTo(cx - 9, y);
  ctx.closePath();
  ctx.fill();
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + d * (w / 2 + 2), y - 5);
    ctx.lineTo(cx + d * (w / 2 + 9), y);
    ctx.lineTo(cx + d * (w / 2 + 2), y + 5);
    ctx.stroke();
  }
  ctx.restore();
}

// rótulo completo; opts: { color, plate, rays, minW, id, t (tiempo para el brillo) }
export function decoTitle(ctx, text, cx, cy, size, opts = {}) {
  const { color = DECO.gold, plate = DECO.plate, rays = true, minW = 0, id = 8800, t = 0 } = opts;
  ctx.save();
  ctx.font = `bold ${size}px Georgia, serif`;
  const tw = ctx.measureText(text).width;
  ctx.restore();
  const w = Math.max(minW, tw + size * 1.6);
  const h = size * 1.45;
  const step = Math.max(4, size * 0.16);
  // abanico de rayos detrás
  if (rays) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    for (let i = -6; i <= 6; i++) {
      const a = -Math.PI / 2 + i * 0.2;
      const r0 = h * 0.6;
      const r1 = h * (1.15 + (i % 2 ? 0 : 0.18));
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0 * 1.6, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1 * 1.6, cy + Math.sin(a) * r1);
      ctx.stroke();
    }
    ctx.restore();
  }
  // placa con sombra, doble filete y brillo
  ctx.fillStyle = 'rgba(10,6,4,0.55)';
  ctx.beginPath();
  stepped(cx + 4, cy + 5, w, h, step).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
  inkPoly(ctx, stepped(cx, cy, w, h, step), plate, 3, id + 1);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  const inner = stepped(cx, cy, w - 12, h - 12, step * 0.8);
  inner.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.stroke();
  // destello que recorre la placa
  const sweep = ((t * 0.35) % 1.6) - 0.3;
  if (sweep > 0 && sweep < 1) {
    ctx.clip();
    const sx = cx - w / 2 + sweep * w;
    const g = ctx.createLinearGradient(sx - 30, 0, sx + 30, 0);
    g.addColorStop(0, 'rgba(255,240,200,0)');
    g.addColorStop(0.5, 'rgba(255,240,200,0.18)');
    g.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx - 30, cy - h, 60, h * 2);
  }
  ctx.restore();
  // rombos en los extremos
  for (const d of [-1, 1]) {
    const x = cx + d * (w / 2 - step * 2.2);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, cy - 5 + jit(id + 3 + d) * 0.4);
    ctx.lineTo(x + 5, cy);
    ctx.lineTo(x, cy + 5);
    ctx.lineTo(x - 5, cy);
    ctx.closePath();
    ctx.fill();
  }
  cardText(ctx, text, cx, cy + 1, size, color, INK, 'center', id + 5);
  return w;
}
