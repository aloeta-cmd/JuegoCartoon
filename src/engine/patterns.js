// Motor de patrones de disparo reutilizable. Funciones puras: calculan posiciones
// y velocidades y llaman a `make(x, y, vx, vy, i)` para crear cada proyectil, así que
// sirven para cualquier jefe y cualquier aspecto de bala.

// ángulo de (x0, y0) hacia (x1, y1)
export const aim = (x0, y0, x1, y1) => Math.atan2(y1 - y0, x1 - x0);

// abanico de n balas centrado en `angle`, separadas `step` radianes
export function fan(x, y, angle, n, step, speed, make) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = angle + (i - (n - 1) / 2) * step;
    out.push(make(x, y, Math.cos(a) * speed, Math.sin(a) * speed, i));
  }
  return out;
}

// anillo de n balas alrededor de (x, y); `jitter(i)` desvía cada ángulo (opcional)
export function ring(x, y, n, speed, make, jitter) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (jitter ? jitter(i) : 0);
    out.push(make(x, y, Math.cos(a) * speed, Math.sin(a) * speed, i));
  }
  return out;
}

// velocidad para un tiro parabólico de (x0, y0) a (x1, y1) que dura `time` con gravedad `grav`
export function lob(x0, y0, x1, y1, time, grav) {
  return [(x1 - x0) / time, (y1 - y0 - 0.5 * grav * time * time) / time];
}

// cortina de `cols` columnas que deja un hueco de `gapW` columnas a partir de `gap`
export function curtain(width, cols, gap, gapW, make) {
  const step = width / cols;
  const out = [];
  for (let c = 0; c < cols; c++) {
    if (c >= gap && c < gap + gapW) continue;
    out.push(make(step * (c + 0.5), c));
  }
  return out;
}

// secuencia alto/bajo: con probabilidad `pSwitch` cambia respecto al anterior.
// `rnd` permite pruebas deterministas.
export function heights(n, pSwitch = 0.6, rnd = Math.random) {
  const out = [];
  let prev = rnd() < 0.5;
  for (let i = 0; i < n; i++) {
    const high = rnd() < pSwitch ? !prev : prev;
    out.push(high);
    prev = high;
  }
  return out;
}

// elección ponderada en una tabla [{ id, weight }]; evita repetir `last` con probabilidad `avoid`
export function weightedPick(table, last, avoid = 0.8, rnd = Math.random) {
  const total = table.reduce((s, a) => s + (a.weight ?? 1), 0);
  const once = () => {
    let r = rnd() * total;
    for (const a of table) {
      r -= a.weight ?? 1;
      if (r < 0) return a;
    }
    return table[table.length - 1];
  };
  let a = once();
  let guard = 0;
  while (table.length > 1 && a.id === last && rnd() < avoid && guard++ < 20) a = once();
  return a;
}
