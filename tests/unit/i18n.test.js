import { describe, it, expect, afterEach } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import EN from '../../src/i18n/en.js';
import { tr, setLang, detectLang, localized } from '../../src/i18n/index.js';
import { CONTENT } from '../../src/content/index.js';
import { TEXT_FIELDS } from '../../src/game/registry.js';
import { OPTS, OPT_HINT, ITEMS } from '../../src/game/menu.js';
import { CREDITS } from '../../src/game/ending.js';
import { WEAPONS } from '../../src/game/player.js';
import { WORDS } from '../../src/game/grade.js';
import { GALLERY } from '../../src/game/unlocks.js';

function files(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : p.endsWith('.js') ? [p] : [];
  });
}

// todas las claves literales tr('…') del código
function literalKeys() {
  const keys = new Set();
  for (const f of files('src')) {
    const src = readFileSync(f, 'utf8');
    for (const m of src.matchAll(/(?<![\w.$])tr\(\s*'((?:[^'\\]|\\.)*)'/g)) keys.add(m[1].replace(/\\'/g, "'"));
  }
  return [...keys];
}

// textos que se traducen dinámicamente (constantes de módulo y contenido)
function dynamicKeys() {
  const k = [];
  for (const [, name, , tags] of OPTS) k.push(name, ...tags.filter((x) => /[a-z]/i.test(x)));
  k.push(...Object.values(OPT_HINT), ...ITEMS.map((i) => i.label), 'Instalar el juego');
  for (const c of CREDITS) k.push(...c.slice(1).filter(Boolean));
  k.push(...WEAPONS.map((w) => w.name), ...WORDS.map((w) => w[2]), 'FLOJITO');
  k.push('¡Ver el final!', 'Otra función', 'Volver al mapa', 'Otra Función Doble', 'Volver al menú', 'PRIMER ACTO', 'SEGUNDO ACTO', 'ACTO FINAL');
  for (const g of GALLERY) k.push(g.title, g.hint);
  for (const c of CONTENT) {
    k.push(c.card.place, c.card.title, c.card.star, c.card.blurb);
    for (const f of TEXT_FIELDS) if (c[f]) k.push(c[f]);
  }
  return k;
}

afterEach(() => setLang('es'));

describe('localización', () => {
  it('hay muchas claves literales (el escáner funciona)', () => {
    expect(literalKeys().length).toBeGreaterThan(100);
  });

  it('cada tr(…) literal tiene traducción al inglés', () => {
    const missing = literalKeys().filter((k) => !(k in EN));
    expect(missing).toEqual([]);
  });

  it('cada texto dinámico y de contenido tiene traducción al inglés', () => {
    const missing = [...new Set(dynamicKeys())].filter((k) => !(k in EN));
    expect(missing).toEqual([]);
  });

  it('las traducciones conservan los huecos {variable}', () => {
    for (const [es, en] of Object.entries(EN)) {
      const vars = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
      expect(vars(en), es).toBe(vars(es));
      expect(en.trim().length, es).toBeGreaterThan(0);
    }
  });

  it('tr() traduce, interpola y cae al español si falta', () => {
    expect(tr('Función {n}', { n: 3 })).toBe('Función 3');
    setLang('en');
    expect(tr('Función {n}', { n: 3 })).toBe('Show 3');
    expect(tr('texto sin traducir')).toBe('texto sin traducir');
    setLang('xx');
    expect(tr('Volver')).toBe('Volver');
  });

  it('localized() traduce al leer, así el cambio de idioma es inmediato', () => {
    const o = localized({ id: 'x', name: 'Doña Nubarrona', headline: '¡CHISPA DESPEJA LA TORMENTA!' }, ['name', 'headline']);
    expect(o.headline).toBe('¡CHISPA DESPEJA LA TORMENTA!');
    setLang('en');
    expect(o.headline).toBe('CHISPA CLEARS THE STORM!');
    expect(o.id).toBe('x');
  });

  it('detecta el idioma del navegador', () => {
    expect(detectLang({ language: 'es-MX' })).toBe('es');
    expect(detectLang({ language: 'en-GB' })).toBe('en');
    expect(detectLang({ language: 'fr-FR' })).toBe('en');
  });
});
