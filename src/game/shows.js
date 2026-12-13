// Cartelera de Villa Farolillo: datos de src/content + retrato de cada función para el mapa.
import { drawNubarrona } from './nubarrona_art.js';
import { drawEspantajo } from './espantajo_art.js';
import { drawHollin, drawMoth } from './tejados_art.js';
import { drawPolilla } from './polilla_art.js';
import { CONTENT } from '../content/index.js';
import { localized } from '../i18n/index.js';

const PORTRAITS = {
  nubarrona(ctx, x, y, s, t) {
    drawNubarrona(ctx, x, y + 10 * s, s * 0.85, { t, mood: 'smug', hat: true, look: [0.3, 0.3], id: 8100 });
  },
  espantajo(ctx, x, y, s, t) {
    ctx.save();
    ctx.translate(x - 10 * s, y + 250 * s);
    ctx.scale(-1, 1);
    drawEspantajo(ctx, 0, 0, s * 1.15, { t, pose: 'idle', mood: 'stern', crow: true, look: [0.6, 0.1], id: 8200 });
    ctx.restore();
  },
  tejados(ctx, x, y, s, t) {
    drawHollin(ctx, x - 20 * s, y + 70 * s, s * 2.2, { t, mood: 'mad', look: [1, 0.2], id: 8300 });
    drawMoth(ctx, x + 50 * s, y - 50 * s, s * 1.6, { t, flip: -1, id: 8350 });
  },
  polilla(ctx, x, y, s, t) {
    drawPolilla(ctx, x, y + 40 * s, s * 0.62, { t, mood: 'diva', id: 8400 });
  },
};

// cada función del mapa: { id, num, kind, place, title, star, blurb, ready, final?, needs?, portrait }
// (los textos se traducen al leerlos, así el cambio de idioma es inmediato)
export const SHOWS = CONTENT.map((c) =>
  localized(
    {
      id: c.id,
      kind: c.kind,
      ...c.card,
      ready: true,
      final: !!c.final,
      needs: c.needs,
      portrait: PORTRAITS[c.id] || (() => {}),
    },
    ['place', 'title', 'star', 'blurb']
  )
);

export const showById = (id) => SHOWS.find((s) => s.id === id);
