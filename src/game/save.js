// Guardado del progreso en localStorage: funciones superadas, mejor nota y mejor tiempo.
const KEY = 'chispa.save.v1';

function load() {
  let s;
  try {
    s = JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch {
    s = null;
  }
  if (!s || typeof s !== 'object') s = {};
  s.shows = s.shows || {};
  s.at = s.at || 'nubarrona';
  s.rush = s.rush || null; // { rank, time, plays }
  // migración de los récords sueltos de v0.1–v0.3
  for (const id of ['nubarrona', 'espantajo']) {
    const old = localStorage.getItem('chispa.best.' + id);
    if (old != null && !s.shows[id]) {
      const total = Number(old);
      s.shows[id] = { cleared: true, total, stars: starsOf(total), time: null, plays: 1 };
    }
  }
  return s;
}

export function starsOf(total) {
  return total >= 8 ? 3 : total >= 6 ? 2 : total >= 4 ? 1 : 0;
}

let data = load();

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* almacenamiento lleno o bloqueado: se juega sin guardar */
  }
}

export const save = {
  get(id) {
    return data.shows[id] || null;
  },
  cleared(id) {
    return !!data.shows[id]?.cleared;
  },
  get at() {
    return data.at;
  },
  set at(id) {
    data.at = id;
    persist();
  },
  // registra una función ganada; devuelve true si es nueva mejor nota
  record(id, g, time) {
    const prev = data.shows[id];
    const better = !prev || g.total > prev.total;
    data.shows[id] = {
      cleared: true,
      total: better ? g.total : prev.total,
      stars: better ? g.stars : prev.stars,
      time: prev?.time == null ? time : Math.min(prev.time, time),
      plays: (prev?.plays || 0) + 1,
    };
    persist();
    return better;
  },
  attempt(id) {
    const s = data.shows[id] || (data.shows[id] = { cleared: false, total: -1, stars: 0, time: null, plays: 0 });
    s.plays++;
    persist();
  },
  // Función Doble: guarda el mejor rango y el mejor tiempo; devuelve true si mejora algo
  recordRush(rank, time) {
    const prev = data.rush;
    const order = ['S', 'A', 'B', 'C'];
    const better = !prev || order.indexOf(rank) < order.indexOf(prev.rank) || time < prev.time;
    data.rush = {
      rank: prev && order.indexOf(prev.rank) < order.indexOf(rank) ? prev.rank : rank,
      time: prev ? Math.min(prev.time, time) : time,
      plays: (prev?.plays || 0) + 1,
    };
    persist();
    return better;
  },
  get rush() {
    return data.rush;
  },
  totalStars() {
    return Object.values(data.shows).reduce((a, s) => a + (s.cleared ? s.stars : 0), 0);
  },
  clearedCount() {
    return Object.values(data.shows).filter((s) => s.cleared).length;
  },
  reset() {
    data = { shows: {}, at: 'nubarrona', rush: null };
    for (const id of ['nubarrona', 'espantajo']) localStorage.removeItem('chispa.best.' + id);
    persist();
  },
};
