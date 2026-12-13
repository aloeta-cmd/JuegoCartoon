import { describe, it, expect } from 'vitest';
import { circles, circleRect, rects, circleAny, nearest } from '../../src/engine/collide.js';

describe('colisiones', () => {
  it('círculos: se tocan sólo si la distancia es menor que la suma de radios', () => {
    expect(circles(0, 0, 10, 15, 0, 10)).toBe(true);
    expect(circles(0, 0, 10, 20, 0, 10)).toBe(false); // tangentes no cuentan
    expect(circles(0, 0, 5, 3, 4, 0.1)).toBe(true);
  });

  it('círculo-rectángulo: dentro, en el borde, en la esquina y fuera', () => {
    const box = { x: 0, y: 0, w: 40, h: 60 };
    expect(circleRect(20, 30, 1, box)).toBe(true);
    expect(circleRect(45, 30, 6, box)).toBe(true);
    expect(circleRect(45, 30, 5, box)).toBe(false);
    expect(circleRect(43, 64, 5.1, box)).toBe(true); // esquina: distancia 5
    expect(circleRect(43, 64, 5, box)).toBe(false);
  });

  it('rectángulos que se solapan o sólo se rozan', () => {
    expect(rects({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 })).toBe(true);
    expect(rects({ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 0, w: 10, h: 10 })).toBe(false);
  });

  it('circleAny y nearest sobre listas de dianas [x, y, r]', () => {
    const t = [
      [0, 0, 10],
      [100, 0, 10],
    ];
    expect(circleAny(105, 0, 1, t)).toBe(true);
    expect(circleAny(50, 0, 1, t)).toBe(false);
    expect(nearest(t, 80, 0)).toBe(t[1]);
    expect(nearest([], 0, 0)).toBe(null);
  });
});
