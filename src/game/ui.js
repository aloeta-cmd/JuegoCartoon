// Elementos de interfaz: carteles art déco, listas con guante señalador.
import { inkPoly, cardText, glove, jit, INK } from '../engine/ink.js';

export function drawPanel(ctx, cx, cy, w, h, id = 1, fill = '#f3e6c4') {
  if (w < 4) return;
  const x0 = cx - w / 2;
  const y0 = cy - h / 2;
  const c = 16; // esquinas recortadas, estilo marquesina
  const pts = (inset) => [
    [x0 + c + inset, y0 + inset],
    [x0 + w - c - inset, y0 + inset],
    [x0 + w - inset, y0 + c + inset],
    [x0 + w - inset, y0 + h - c - inset],
    [x0 + w - c - inset, y0 + h - inset],
    [x0 + c + inset, y0 + h - inset],
    [x0 + inset, y0 + h - c - inset],
    [x0 + inset, y0 + c + inset],
  ];
  // sombra
  ctx.save();
  ctx.translate(5, 6);
  inkPoly(ctx, pts(0), 'rgba(15,8,2,0.5)', 0.01, id + 1);
  ctx.restore();
  inkPoly(ctx, pts(0), fill, 4, id);
  inkPoly(ctx, pts(8), null, 1.5, id + 2);
  // adornos de esquinas
  ctx.fillStyle = '#c8442e';
  for (const [x, y] of [
    [x0 + 14, y0 + 14],
    [x0 + w - 14, y0 + 14],
    [x0 + 14, y0 + h - 14],
    [x0 + w - 14, y0 + h - 14],
  ]) {
    ctx.beginPath();
    ctx.arc(x, y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawMenuList(ctx, opts, sel, cx, y0, gap, t, disabled = []) {
  opts.forEach((o, i) => {
    const on = i === sel;
    const off = disabled[i];
    const y = y0 + i * gap;
    cardText(ctx, o, cx, y, on ? 26 : 22, off ? '#9c8f7a' : on ? '#c8442e' : '#3a2a1a', on ? INK : '#f3e6c4', 'center', 5000 + i * 7);
    if (on) {
      ctx.font = 'bold 26px Georgia, serif';
      const tw = ctx.measureText(o).width;
      const bob = Math.sin(t * 8) * 4;
      glove(ctx, cx - tw / 2 - 30 + bob, y, 0, 1.4, 5100, 1);
    }
  });
}

// Devuelve el índice de la opción tocada, o -1
export function tapList(tap, n, cx, y0, gap, halfW = 230) {
  if (!tap) return -1;
  const [x, y] = tap;
  if (Math.abs(x - cx) > halfW) return -1;
  const i = Math.round((y - y0) / gap);
  return i >= 0 && i < n && Math.abs(y - (y0 + i * gap)) < gap / 2 ? i : -1;
}

export function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y);
      line = w;
      y += lh;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, y);
  return y;
}

export { jit };
