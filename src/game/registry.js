// Registro de funciones: une los datos de src/content con su código (jefe/nivel, escenario y foto).
// El código de cada función se carga bajo demanda (import dinámico) mientras se ve su tarjeta de título.
import { CONTENT, contentById } from '../content/index.js';
import { localized } from '../i18n/index.js';

// campos de texto de una función que se muestran traducidos
export const TEXT_FIELDS = ['name', 'subtitle', 'quoteWin', 'quoteLose', 'headline', 'progressLabel', 'winCard'];

const LOADERS = {
  nubarrona: () => Promise.all([import('./boss_nubarrona.js'), import('./stage_plaza.js')]).then(([b, s]) => ({ Boss: b.Nubarrona, Stage: s.PlazaStage, photo: b.photo })),
  espantajo: () => Promise.all([import('./boss_espantajo.js'), import('./stage_maizal.js')]).then(([b, s]) => ({ Boss: b.Espantajo, Stage: s.MaizalStage, photo: b.photo })),
  tejados: () => import('./level_tejados.js').then((m) => ({ Boss: m.TejadosLevel, Stage: m.TejadosStage, photo: m.photo })),
  polilla: () => Promise.all([import('./boss_polilla.js'), import('./stage_cine.js')]).then(([b, s]) => ({ Boss: b.Polilla, Stage: s.CineStage, photo: b.photo })),
};

const loaded = new Map();
const pending = new Map();

export const showIds = () => CONTENT.map((c) => c.id);
export const hasShow = (id) => !!LOADERS[id] && !!contentById(id);
export const isLoaded = (id) => loaded.has(id);

// Promesa con { def, Boss, Stage }; reintentable si falla la red.
export function loadShow(id) {
  if (loaded.has(id)) return Promise.resolve(loaded.get(id));
  if (pending.has(id)) return pending.get(id);
  if (!hasShow(id)) return Promise.reject(new Error(`Función desconocida: ${id}`));
  const p = LOADERS[id]()
    .then((code) => {
      const entry = { def: localized({ ...contentById(id), photo: code.photo }, TEXT_FIELDS), Boss: code.Boss, Stage: code.Stage };
      loaded.set(id, entry);
      return entry;
    })
    .finally(() => pending.delete(id));
  pending.set(id, p);
  return p;
}

// sólo para funciones ya cargadas
export function getShow(id) {
  const e = loaded.get(id);
  if (!e) throw new Error(`La función ${id} aún no está cargada`);
  return e;
}
