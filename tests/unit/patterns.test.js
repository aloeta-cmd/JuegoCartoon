import { describe, it, expect } from 'vitest';
import { fan, ring, lob, curtain, heights, weightedPick, aim } from '../../src/engine/patterns.js';
import { mulberry32 } from '../../src/engine/ink.js';

const mk = (x, y, vx, vy, i) => ({ x, y, vx, vy, i });

describe('motor de patrones', () => {
  it('abanico: n balas simétricas alrededor del ángulo central', () => {
    const b = fan(0, 0, 0, 5, 0.2, 100, mk);
    expect(b).toHaveLength(5);
    expect(b[2].vx).toBeCloseTo(100);
    expect(b[2].vy).toBeCloseTo(0);
    expect(b[0].vy).toBeCloseTo(-b[4].vy);
    for (const s of b) expect(Math.hypot(s.vx, s.vy)).toBeCloseTo(100);
  });

  it('abanico apuntado hacia un objetivo', () => {
    const [c] = fan(0, 0, aim(0, 0, 0, 50), 1, 0.3, 10, mk);
    expect(c.vx).toBeCloseTo(0);
    expect(c.vy).toBeCloseTo(10);
  });

  it('anillo: reparte n balas en 360°', () => {
    const b = ring(0, 0, 8, 50, mk);
    const sx = b.reduce((a, s) => a + s.vx, 0);
    const sy = b.reduce((a, s) => a + s.vy, 0);
    expect(sx).toBeCloseTo(0);
    expect(sy).toBeCloseTo(0);
  });

  it('tiro parabólico: cae justo en el blanco tras `time` segundos', () => {
    const [vx, vy] = lob(100, 50, 400, 450, 0.95, 900);
    const T = 0.95;
    expect(100 + vx * T).toBeCloseTo(400);
    expect(50 + vy * T + 0.5 * 900 * T * T).toBeCloseTo(450);
  });

  it('cortina: deja un hueco del ancho pedido', () => {
    const cols = curtain(960, 14, 4, 3, (x, c) => c);
    expect(cols).toHaveLength(11);
    expect(cols).not.toContain(4);
    expect(cols).not.toContain(6);
    expect(cols).toContain(7);
  });

  it('alturas: deterministas con semilla y sólo alto/bajo', () => {
    const a = heights(10, 0.6, mulberry32(7));
    const b = heights(10, 0.6, mulberry32(7));
    expect(a).toEqual(b);
    expect(a.every((h) => typeof h === 'boolean')).toBe(true);
  });

  it('elección ponderada: respeta los pesos y evita repetir', () => {
    const table = [
      { id: 'a', weight: 3 },
      { id: 'b', weight: 1 },
    ];
    const rnd = mulberry32(42);
    const n = { a: 0, b: 0 };
    for (let i = 0; i < 4000; i++) n[weightedPick(table, '', 0, rnd).id]++;
    expect(n.a / n.b).toBeGreaterThan(2.5);
    expect(n.a / n.b).toBeLessThan(3.5);
    // con avoid = 1 nunca repite (si hay alternativa)
    for (let i = 0; i < 200; i++) expect(weightedPick(table, 'a', 1, rnd).id).toBe('b');
    // con una sola opción no se queda en bucle
    expect(weightedPick([{ id: 'x' }], 'x', 1, rnd).id).toBe('x');
  });
});
