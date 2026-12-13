import { describe, it, expect, beforeEach } from 'vitest';
import { Rush, fmtClock } from '../../src/game/rush.js';
import { rushRank, betterRank } from '../../src/game/grade.js';
import { checkRush } from '../../src/content/schema.js';
import { CONTENT, RUSH } from '../../src/content/index.js';
import { save } from '../../src/game/save.js';
import { GALLERY, galleryUrl } from '../../src/game/unlocks.js';
import { existsSync } from 'node:fs';

describe('Función Doble: datos', () => {
  it('los datos son válidos y sólo incluyen jefes', () => {
    expect(checkRush(RUSH, CONTENT)).toEqual([]);
  });
  it('detecta un jefe inexistente, un nivel y umbrales desordenados', () => {
    const bad = { ...RUSH, order: ['nubarrona', 'tejados', 'fantasma'], time: [600, 450, 330] };
    const errs = checkRush(bad, CONTENT).join('\n');
    expect(errs).toMatch(/fantasma/);
    expect(errs).toMatch(/tejados.*no es un jefe/);
    expect(errs).toMatch(/rush.time/);
  });
});

describe('Función Doble: recorrido', () => {
  it('acumula tiempos, parciales y recupera una bombilla por entreacto', () => {
    const r = new Rush({ ...RUSH, order: ['a', 'b'] });
    expect(r.current).toBe('a');
    r.finishAct({ time: 100, hits: 2, flashes: 5, hp: [1], maxHp: [3] });
    expect(r.current).toBe('b');
    expect(r.hp).toEqual([2]);
    r.finishAct({ time: 120.5, hits: 1, flashes: 4, hp: [3], maxHp: [3] });
    expect(r.done).toBe(true);
    expect(r.time).toBeCloseTo(220.5);
    expect(r.hits).toBe(3);
    expect(r.splits.map((s) => s.id)).toEqual(['a', 'b']);
    expect(r.hp).toEqual([3]); // nunca más que el máximo
  });
  it('formatea el cronómetro', () => {
    expect(fmtClock(0)).toBe('0:00.0');
    expect(fmtClock(65.37)).toBe('1:05.4');
    expect(fmtClock(600)).toBe('10:00.0');
  });
});

describe('Función Doble: rango', () => {
  it('rápido, limpio y con destellos es S; lento y golpeado es C', () => {
    expect(rushRank({ time: 300, hits: 0, flashes: 20 }, RUSH).rank).toBe('S');
    expect(rushRank({ time: 900, hits: 12, flashes: 0 }, RUSH).rank).toBe('C');
  });
  it('a dúo los golpes cuentan a medias', () => {
    const solo = rushRank({ time: 400, hits: 6, flashes: 10 }, RUSH);
    const duo = rushRank({ time: 400, hits: 6, flashes: 10, coop: true }, RUSH);
    expect(duo.total).toBeGreaterThan(solo.total);
  });
  it('compara rangos', () => {
    expect(betterRank('A', 'S')).toBe('S');
    expect(betterRank('S', 'B')).toBe('S');
    expect(betterRank('B', null)).toBe('B');
  });
});

describe('récord y desbloqueos', () => {
  beforeEach(() => save.reset());
  it('guarda el mejor rango y el mejor tiempo por separado', () => {
    expect(save.recordRush('B', 400)).toBe(true);
    expect(save.recordRush('A', 450)).toBe(true);
    expect(save.rush).toMatchObject({ rank: 'A', time: 400, plays: 2 });
    expect(save.recordRush('C', 500)).toBe(false);
  });
  it('la galería empieza con Chispa y el cartel pide rango S', () => {
    const open = () => GALLERY.filter((g) => g.unlocked()).map((g) => g.id);
    expect(open()).toEqual(['chispa']);
    save.recordRush('S', 300);
    expect(open()).toContain('reparto');
  });
  it('cada lámina tiene su imagen y su miniatura en public/gallery', () => {
    for (const g of GALLERY) for (const mini of [false, true]) expect(existsSync('public' + galleryUrl(g.id, mini).replace(/^.*?\/gallery/, '/gallery'))).toBe(true);
  });
});
