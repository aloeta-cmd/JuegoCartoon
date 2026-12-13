import { describe, it, expect, beforeEach, vi } from 'vitest';

// save.js lee localStorage al importarse: cada prueba lo importa de nuevo
async function fresh(seed = {}) {
  localStorage.clear();
  for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
  vi.resetModules();
  return (await import('../../src/game/save.js')).save;
}

describe('guardado del progreso', () => {
  beforeEach(() => localStorage.clear());

  it('empieza vacío en la Plaza', async () => {
    const save = await fresh();
    expect(save.at).toBe('nubarrona');
    expect(save.clearedCount()).toBe(0);
    expect(save.totalStars()).toBe(0);
  });

  it('guarda la mejor nota y el mejor tiempo', async () => {
    const save = await fresh();
    expect(save.record('nubarrona', { total: 6, stars: 2 }, 140)).toBe(true);
    expect(save.record('nubarrona', { total: 5, stars: 1 }, 120)).toBe(false);
    const s = save.get('nubarrona');
    expect(s).toMatchObject({ cleared: true, total: 6, stars: 2, time: 120 });
    expect(save.totalStars()).toBe(2);
  });

  it('persiste entre sesiones', async () => {
    let save = await fresh();
    save.record('espantajo', { total: 9, stars: 3 }, 100);
    save.at = 'espantajo';
    const raw = localStorage.getItem('chispa.save.v1');
    save = await fresh({ 'chispa.save.v1': raw });
    expect(save.cleared('espantajo')).toBe(true);
    expect(save.at).toBe('espantajo');
  });

  it('migra los récords sueltos de las primeras versiones', async () => {
    const save = await fresh({ 'chispa.best.nubarrona': '8' });
    expect(save.get('nubarrona')).toMatchObject({ cleared: true, total: 8, stars: 3 });
  });

  it('sobrevive a datos corruptos', async () => {
    const save = await fresh({ 'chispa.save.v1': '{roto' });
    expect(save.clearedCount()).toBe(0);
  });

  it('borrar progreso lo deja todo como nuevo', async () => {
    const save = await fresh({ 'chispa.best.espantajo': '6' });
    save.reset();
    expect(save.clearedCount()).toBe(0);
    expect(localStorage.getItem('chispa.best.espantajo')).toBe(null);
  });
});
