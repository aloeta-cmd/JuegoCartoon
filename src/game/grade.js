// Nota de «La crítica» (0-3 estrellas). Pura: se prueba con Vitest.
// r: { time, hits, flashes, tickets?, ticketsMax?, coop?, easy? }
// time: umbrales [3★, 2★, 1★] en segundos (de los datos de la función, `grading.time`).
export const WORDS = [
  [8, 3, '¡SENSACIONAL!'],
  [6, 2, '¡NOTABLE!'],
  [4, 1, 'APROBADO'],
];

const tier = (v, [a, b, c]) => (v <= a ? 3 : v <= b ? 2 : v <= c ? 1 : 0);

export function grade(r, time = [110, 150, 200]) {
  // a dúo cada golpe cuenta la mitad
  const hits = r.coop ? Math.floor(r.hits / 2) : r.hits;
  const timeP = tier(r.time, time);
  const hitP = hits === 0 ? 3 : hits === 1 ? 2 : hits === 2 ? 1 : 0;
  // en los niveles de correr cuentan las entradas doradas; en los jefes, los Destellos
  const bonusP = r.tickets != null ? (r.tickets >= r.ticketsMax ? 3 : r.tickets >= 3 ? 2 : r.tickets >= 1 ? 1 : 0) : r.flashes >= 8 ? 3 : r.flashes >= 4 ? 2 : r.flashes >= 1 ? 1 : 0;
  const total = timeP + hitP + bonusP;
  for (const [min, stars, word] of WORDS) if (total >= min) return { stars, word, total };
  return { stars: 0, word: 'FLOJITO', total };
}

// Rango de la Función Doble. r: { time, hits, flashes, coop? }; cfg: datos de content/rush.js
export function rushRank(r, cfg) {
  const hits = r.coop ? Math.floor(r.hits / 2) : r.hits;
  const timeP = tier(r.time, cfg.time);
  const hitP = tier(hits, cfg.hits);
  const [f3, f2, f1] = cfg.flashes;
  const flashP = r.flashes >= f3 ? 3 : r.flashes >= f2 ? 2 : r.flashes >= f1 ? 1 : 0;
  const total = timeP + hitP + flashP;
  const rank = cfg.ranks.find(([, min]) => total >= min)[0];
  return { rank, total, timeP, hitP, flashP };
}

const RANK_ORDER = ['S', 'A', 'B', 'C'];
export const betterRank = (a, b) => (b == null ? a : RANK_ORDER.indexOf(a) <= RANK_ORDER.indexOf(b) ? a : b);
