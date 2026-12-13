// Opciones de accesibilidad y calidad, guardadas en el navegador.
const KEY = 'chispa.opts.v1';
const DEF = {
  easy: false, // modo Matiné: más bombillas, Destello más amplio y más daño
  calm: false, // efectos suaves: sin sacudidas, sin destellos fuertes ni parpadeo
  contrast: false, // proyectiles enemigos resaltados
  autofire: false, // disparo automático
  sfxVol: 3, // 0..3
  musicVol: 3, // 0..3
  quality: 'auto', // auto | alta | baja
  lang: 'auto', // auto | es | en
};

const data = { ...DEF };
try {
  Object.assign(data, JSON.parse(localStorage.getItem(KEY) || '{}'));
} catch {
  /* opciones por defecto */
}

export const settings = {
  get(k) {
    return data[k];
  },
  set(k, v) {
    data[k] = v;
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      /* sin guardado */
    }
    settings.onChange?.(k, v);
  },
  all() {
    return data;
  },
};
