// Esquema del contenido de cada función (jefe o nivel) y comprobaciones de coherencia.
import { validate, S } from '../engine/schema.js';

export const SONG_IDS = ['boss1', 'boss2', 'run', 'final'];

const point = S.tuple(S.num(), S.num());
const attack = S.obj({
  id: S.str(),
  weight: S.opt(S.num({ min: 0.01 })),
  args: S.opt(S.arr(S.any())),
});
const phase = S.obj({
  name: S.str(),
  until: S.num({ min: 0 }),
  attacks: S.arr(attack, { minItems: 1 }),
});
const level = S.obj({
  width: S.num({ min: 960 }),
  goalX: S.num({ min: 0 }),
  buildings: S.arr(S.tuple(S.num(), S.num({ min: 1 }), S.num(), S.int({ min: 0, max: 4 })), { minItems: 1 }),
  chimneys: S.arr(S.tuple(S.num(), S.num({ min: 1 }), S.num({ min: 1 }))),
  lines: S.arr(S.tuple(S.num(), S.num(), S.num())),
  spawners: S.arr(S.int({ min: 0 })),
  vanes: S.arr(S.num()),
  mothWaves: S.arr(S.tuple(S.num(), S.int({ min: 1 }))),
  tickets: S.arr(point),
  checkpoints: S.arr(S.num()),
});

export const SHOW_SCHEMA = S.obj({
  id: S.str(),
  kind: S.str({ enum: ['boss', 'run'] }),
  final: S.opt(S.bool()),
  needs: S.opt(S.arr(S.str(), { minItems: 1 })),
  card: S.obj({
    num: S.int({ min: 1 }),
    place: S.str(),
    title: S.str(),
    star: S.str(),
    blurb: S.str(),
  }),
  name: S.str(),
  subtitle: S.str(),
  quoteWin: S.str(),
  quoteLose: S.str(),
  headline: S.str(),
  progressLabel: S.str(),
  winCard: S.str(),
  song: S.str({ enum: SONG_IDS }),
  hp: S.opt(S.int({ min: 1 })),
  avoidRepeat: S.opt(S.num({ min: 0, max: 1 })),
  grading: S.obj({ time: S.tuple(S.num({ min: 1 }), S.num({ min: 1 }), S.num({ min: 1 })) }),
  phases: S.opt(S.arr(phase, { minItems: 1, maxItems: 5 })),
  level: S.opt(level),
});

// Errores de esquema + reglas que un esquema no expresa.
export function checkShow(d) {
  const errs = validate(d, SHOW_SCHEMA, d?.id || '$');
  if (errs.length) return errs;
  const id = d.id;
  const [a, b, c] = d.grading.time;
  if (!(a < b && b < c)) errs.push(`${id}.grading.time: los tiempos deben ir de menor a mayor`);
  if (d.kind === 'boss') {
    if (!d.hp) errs.push(`${id}.hp: un jefe necesita vida`);
    if (!d.phases) errs.push(`${id}.phases: un jefe necesita fases`);
    else {
      let prev = d.hp ?? Infinity;
      d.phases.forEach((p, i) => {
        if (p.until >= prev) errs.push(`${id}.phases[${i}].until: debe ser menor que ${prev}`);
        prev = p.until;
      });
      if (d.phases[d.phases.length - 1].until !== 0) errs.push(`${id}.phases: la última fase debe terminar en 0`);
    }
  }
  if (d.kind === 'run') {
    if (!d.level) errs.push(`${id}.level: un nivel necesita geometría`);
    else {
      const L = d.level;
      if (L.goalX >= L.width) errs.push(`${id}.level.goalX: la meta debe estar dentro del nivel`);
      L.spawners.forEach((s, i) => s >= L.chimneys.length && errs.push(`${id}.level.spawners[${i}]: no existe la chimenea ${s}`));
      L.checkpoints.forEach((x, i) => (x <= 0 || x >= L.goalX) && errs.push(`${id}.level.checkpoints[${i}]: fuera del recorrido`));
    }
  }
  return errs;
}

// Comprueba la cartelera completa: ids y números únicos, requisitos existentes.
export function checkAll(list) {
  const errs = list.flatMap(checkShow);
  const ids = new Set();
  const nums = new Set();
  for (const d of list) {
    if (ids.has(d.id)) errs.push(`${d.id}: id repetido`);
    if (nums.has(d.card?.num)) errs.push(`${d.id}.card.num: número de función repetido`);
    ids.add(d.id);
    nums.add(d.card?.num);
  }
  for (const d of list) for (const n of d.needs || []) if (!ids.has(n)) errs.push(`${d.id}.needs: no existe la función «${n}»`);
  return errs;
}

const ascending = S.tuple(S.num({ min: 0 }), S.num({ min: 0 }), S.num({ min: 0 }));
export const RUSH_SCHEMA = S.obj({
  order: S.arr(S.str(), { minItems: 2 }),
  refill: S.int({ min: 0, max: 3 }),
  time: ascending,
  hits: ascending,
  flashes: ascending,
  ranks: S.arr(S.tuple(S.str(), S.int({ min: 0, max: 9 })), { minItems: 2 }),
});

// la Función Doble sólo puede incluir jefes que existan
export function checkRush(r, list) {
  const errs = validate(r, RUSH_SCHEMA, 'rush');
  if (errs.length) return errs;
  for (const id of r.order) {
    const c = list.find((x) => x.id === id);
    if (!c) errs.push(`rush.order: no existe la función «${id}»`);
    else if (c.kind !== 'boss') errs.push(`rush.order: «${id}» no es un jefe`);
  }
  if (!(r.time[0] < r.time[1] && r.time[1] < r.time[2])) errs.push('rush.time: de menor a mayor');
  if (!(r.hits[0] < r.hits[1] && r.hits[1] < r.hits[2])) errs.push('rush.hits: de menor a mayor');
  if (!(r.flashes[0] > r.flashes[1] && r.flashes[1] > r.flashes[2])) errs.push('rush.flashes: de mayor a menor');
  if (r.ranks.at(-1)[1] !== 0) errs.push('rush.ranks: el último rango debe empezar en 0');
  return errs;
}
