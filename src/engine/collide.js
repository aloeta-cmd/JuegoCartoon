// Colisiones básicas (funciones puras, probadas con Vitest).

// ¿se tocan dos círculos?
export function circles(ax, ay, ar, bx, by, br) {
  const dx = ax - bx;
  const dy = ay - by;
  const r = ar + br;
  return dx * dx + dy * dy < r * r;
}

// ¿toca el círculo (cx, cy, r) el rectángulo {x, y, w, h}?
export function circleRect(cx, cy, r, box) {
  const nx = cx < box.x ? box.x : cx > box.x + box.w ? box.x + box.w : cx;
  const ny = cy < box.y ? box.y : cy > box.y + box.h ? box.y + box.h : cy;
  const dx = cx - nx;
  const dy = cy - ny;
  return dx * dx + dy * dy < r * r;
}

// ¿se solapan dos rectángulos?
export function rects(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// ¿toca el círculo alguno de los círculos [x, y, r] de la lista?
export function circleAny(x, y, r, list) {
  for (const c of list) if (circles(x, y, r, c[0], c[1], c[2])) return true;
  return false;
}

// el círculo [x, y, r] de la lista más cercano a (x, y), o null
export function nearest(list, x, y) {
  let best = null;
  let bd = Infinity;
  for (const c of list) {
    const d = (c[0] - x) ** 2 + (c[1] - y) ** 2;
    if (d < bd) {
      bd = d;
      best = c;
    }
  }
  return best;
}
