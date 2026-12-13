// Cartelera de Villa Farolillo: cada función del mapa (sólo datos, sin lógica de juego).
import { drawNubarrona } from './nubarrona_art.js';
import { drawEspantajo } from './espantajo_art.js';
import { drawHollin, drawMoth } from './tejados_art.js';
import { drawPolilla } from './polilla_art.js';

export const SHOWS = [
  {
    id: 'nubarrona',
    num: 1,
    kind: 'boss',
    place: 'Plaza del Reloj',
    title: 'La tormenta de la Plaza del Reloj',
    star: 'Doña Nubarrona',
    blurb: 'Una nube presumida no deja de llover sobre el baile del sábado.',
    ready: true,
    portrait(ctx, x, y, s, t) {
      drawNubarrona(ctx, x, y + 10 * s, s * 0.85, { t, mood: 'smug', hat: true, look: [0.3, 0.3], id: 8100 });
    },
  },
  {
    id: 'espantajo',
    num: 2,
    kind: 'boss',
    place: 'Granja Farolillo',
    title: 'La instrucción del Maizal',
    star: 'Sargento Espantajo',
    blurb: 'Un espantapájaros con galones ha reclutado a todos los cuervos del condado.',
    ready: true,
    portrait(ctx, x, y, s, t) {
      ctx.save();
      ctx.translate(x - 10 * s, y + 250 * s);
      ctx.scale(-1, 1);
      drawEspantajo(ctx, 0, 0, s * 1.15, { t, pose: 'idle', mood: 'stern', crow: true, look: [0.6, 0.1], id: 8200 });
      ctx.restore();
    },
  },
  {
    id: 'tejados',
    num: 3,
    kind: 'run',
    place: 'Los Tejados',
    title: 'Los Tejados de Villa Farolillo',
    star: 'la Pandilla de las Chimeneas',
    blurb: 'Carrera nocturna de chimenea en chimenea: ¡cinco entradas doradas esperan entre el hollín!',
    ready: true,
    portrait(ctx, x, y, s, t) {
      drawHollin(ctx, x - 20 * s, y + 70 * s, s * 2.2, { t, mood: 'mad', look: [1, 0.2], id: 8300 });
      drawMoth(ctx, x + 50 * s, y - 50 * s, s * 1.6, { t, flip: -1, id: 8350 });
    },
  },
  {
    id: 'polilla',
    num: 4,
    kind: 'boss',
    place: 'Cine Gran Farolillo',
    title: 'La Función de Medianoche',
    star: 'Madame Polilla',
    blurb: 'Alguien se está comiendo la luz del proyector... y canta fatal.',
    ready: true,
    final: true,
    needs: ['nubarrona', 'espantajo', 'tejados'],
    portrait(ctx, x, y, s, t) {
      drawPolilla(ctx, x, y + 40 * s, s * 0.62, { t, mood: 'diva', id: 8400 });
    },
  },
];

export const showById = (id) => SHOWS.find((s) => s.id === id);
