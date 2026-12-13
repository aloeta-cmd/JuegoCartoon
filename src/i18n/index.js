// Localización estilo gettext: el texto en español es la clave.
//   tr('¡A ESCENA!')                 → «¡A ESCENA!» o «ON STAGE!»
//   tr('Función {n}', { n: 2 })     → interpolación con {nombre}
// Para añadir un idioma: crea su diccionario (como en.js) y regístralo en DICTS.
// tests/unit/i18n.test.js comprueba que cada llamada a tr() del código tiene traducción.
import EN from './en.js';

export const LANGS = ['es', 'en'];
const DICTS = { en: EN };
let lang = 'es';
const missing = new Set();

export function detectLang(nav = globalThis.navigator) {
  const l = (nav?.language || 'es').slice(0, 2).toLowerCase();
  return LANGS.includes(l) ? l : 'en';
}

export function setLang(l) {
  lang = LANGS.includes(l) ? l : 'es';
  if (globalThis.document) document.documentElement.lang = lang;
}

export const getLang = () => lang;

export function tr(s, vars) {
  let out = s;
  if (lang !== 'es') {
    const tr = DICTS[lang]?.[s];
    if (tr != null) out = tr;
    else if (import.meta.env?.DEV && !missing.has(s)) {
      missing.add(s);
      console.warn(`[i18n] falta «${s}» en ${lang}`);
    }
  }
  return vars ? out.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '') : out;
}

// copia de un objeto de contenido cuyos campos de texto se traducen al leerlos
export function localized(obj, fields) {
  const o = Object.create(obj);
  for (const f of fields) Object.defineProperty(o, f, { get: () => (obj[f] == null ? obj[f] : tr(obj[f])), enumerable: true });
  return o;
}
