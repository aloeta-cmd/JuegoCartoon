import { describe, it, expect } from 'vitest';
import { validate, S } from '../../src/engine/schema.js';
import { checkShow, checkAll } from '../../src/content/schema.js';
import { CONTENT } from '../../src/content/index.js';

const clone = (o) => structuredClone(o);
const boss = () => clone(CONTENT.find((c) => c.kind === 'boss'));
const run = () => clone(CONTENT.find((c) => c.kind === 'run'));

describe('validador de esquemas', () => {
  it('tipos básicos, opcionales y claves desconocidas', () => {
    const sch = S.obj({ a: S.int({ min: 1 }), b: S.opt(S.str()), c: S.arr(S.bool()) });
    expect(validate({ a: 2, c: [true] }, sch)).toEqual([]);
    expect(validate({ a: 1.5, c: [] }, sch)).toEqual(['$.a: debe ser entero']);
    expect(validate({ c: [] }, sch)).toEqual(['$.a: falta']);
    expect(validate({ a: 1, c: ['no'], z: 1 }, sch)).toEqual(['$.c[0]: se esperaba sí/no (boolean) y hay string', '$.z: clave desconocida']);
  });

  it('tuplas y enumeraciones', () => {
    expect(validate([1, 'x'], S.tuple(S.num(), S.str()))).toEqual([]);
    expect(validate([1], S.tuple(S.num(), S.str()))).toHaveLength(1);
    expect(validate('jazz', S.str({ enum: ['boss1'] }))[0]).toMatch(/no es uno de/);
  });
});

describe('contenido del juego', () => {
  it('toda la cartelera cumple el esquema', () => {
    expect(checkAll(CONTENT)).toEqual([]);
  });

  it('cada jefe tiene 2-3 fases que bajan hasta 0', () => {
    for (const c of CONTENT.filter((c) => c.kind === 'boss')) {
      expect(c.phases.length).toBeGreaterThanOrEqual(2);
      expect(c.phases.at(-1).until).toBe(0);
    }
  });

  it('detecta fases desordenadas o sin final', () => {
    const b = boss();
    b.phases[1].until = b.phases[0].until + 10;
    expect(checkShow(b).join()).toMatch(/debe ser menor/);
    const b2 = boss();
    b2.phases.at(-1).until = 5;
    expect(checkShow(b2).join()).toMatch(/terminar en 0/);
  });

  it('detecta ataques mal escritos, canciones inexistentes y tiempos al revés', () => {
    const b = boss();
    b.phases[0].attacks[0].weight = 0;
    b.song = 'polka';
    expect(checkShow(b)).toHaveLength(2);
    const b2 = boss();
    b2.grading.time = [200, 150, 110];
    expect(checkShow(b2).join()).toMatch(/de menor a mayor/);
  });

  it('detecta geometría de nivel imposible', () => {
    const r = run();
    r.level.goalX = r.level.width + 1;
    r.level.spawners.push(99);
    expect(checkShow(r)).toHaveLength(2);
  });

  it('detecta ids repetidos y requisitos inexistentes', () => {
    const list = clone(CONTENT);
    list.push(clone(list[0]));
    list.at(-1).card.num = 99;
    list[3].needs = ['fantasma'];
    const errs = checkAll(list).join('\n');
    expect(errs).toMatch(/id repetido/);
    expect(errs).toMatch(/fantasma/);
  });
});
