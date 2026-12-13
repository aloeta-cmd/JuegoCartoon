// Qué se desbloquea y cuándo (galería de hojas de modelo y Función Doble).
import { save } from './save.js';

export const rushUnlocked = () => save.cleared('polilla');

// cada lámina de la galería: imagen en public/gallery/<id>.webp (+ -mini.webp)
export const GALLERY = [
  { id: 'chispa', title: 'Chispa', hint: 'Siempre a la vista', unlocked: () => true },
  { id: 'pabilo', title: 'Pabilo', hint: 'Supera cualquier función', unlocked: () => save.clearedCount() >= 1 },
  { id: 'nubarrona', title: 'Doña Nubarrona', hint: 'Supera la función 1', unlocked: () => save.cleared('nubarrona') },
  { id: 'espantajo', title: 'Sargento Espantajo', hint: 'Supera la función 2', unlocked: () => save.cleared('espantajo') },
  { id: 'tejados', title: 'La Pandilla de las Chimeneas', hint: 'Supera la función 3', unlocked: () => save.cleared('tejados') },
  { id: 'polilla', title: 'Madame Polilla', hint: 'Supera el gran final', unlocked: () => save.cleared('polilla') },
  { id: 'reparto', title: 'Cartel del reparto', hint: 'Rango S en la Función Doble', unlocked: () => save.rush?.rank === 'S' },
];

export const galleryUrl = (id, mini = false) => `${import.meta.env?.BASE_URL ?? '/'}gallery/${id}${mini ? '-mini' : ''}.webp`;
