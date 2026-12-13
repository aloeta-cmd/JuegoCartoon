// Cartelera completa, en el orden del mapa. Para añadir una función: crea su archivo de datos
// en ./shows/, impórtalo aquí y regístrale el código en src/game/registry.js (ver docs/ARQUITECTURA.md).
import nubarrona from './shows/nubarrona.js';
import espantajo from './shows/espantajo.js';
import tejados from './shows/tejados.js';
import polilla from './shows/polilla.js';
import rush from './rush.js';
import { checkAll, checkRush } from './schema.js';

export const CONTENT = [nubarrona, espantajo, tejados, polilla];
export const RUSH = rush;
export const contentById = (id) => CONTENT.find((c) => c.id === id);

// En desarrollo, el contenido mal formado se avisa en la consola nada más arrancar.
if (import.meta.env?.DEV) {
  const errs = [...checkAll(CONTENT), ...checkRush(RUSH, CONTENT)];
  if (errs.length) console.error('[contenido] errores de esquema:\n' + errs.join('\n'));
}
