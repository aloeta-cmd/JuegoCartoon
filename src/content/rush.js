// «Función Doble»: los jefes seguidos, con cronómetro y rango. Sólo datos.
export default {
  order: ['nubarrona', 'espantajo', 'polilla'],
  refill: 1, // bombillas que se recuperan en cada entreacto
  // umbrales para 3, 2 y 1 puntos (segundos de cronómetro, golpes recibidos, Destellos)
  time: [330, 450, 600],
  hits: [1, 3, 6],
  flashes: [15, 8, 3],
  // puntos (de 9) para cada rango
  ranks: [
    ['S', 8],
    ['A', 6],
    ['B', 4],
    ['C', 0],
  ],
};
