// Función 1 · Doña Nubarrona. Sólo datos; el comportamiento está en src/game/boss_nubarrona.js.
export default {
  id: 'nubarrona',
  kind: 'boss',
  card: {
    num: 1,
    place: 'Plaza del Reloj',
    title: 'La tormenta de la Plaza del Reloj',
    star: 'Doña Nubarrona',
    blurb: 'Una nube presumida no deja de llover sobre el baile del sábado.',
  },
  name: 'Doña Nubarrona',
  subtitle: 'La tormenta de la Plaza del Reloj',
  quoteWin: '¡Se me ha corrido el rímel de tanto llover!',
  quoteLose: '¡Ja! ¡Vuelve cuando no te dé miedo mojarte, bichito!',
  headline: '¡CHISPA DESPEJA LA TORMENTA!',
  progressLabel: 'Tormenta despejada',
  winCard: '¡SE DESPEJÓ!',
  song: 'boss1',
  hp: 900,
  avoidRepeat: 0.8,
  grading: { time: [110, 150, 200] },
  // `until`: vida a la que termina la fase (la última llega a 0).
  // Cada ataque es un método `atk<Id>` del jefe; `args` se le pasan tal cual.
  phases: [
    {
      name: 'Llovizna',
      until: 600,
      attacks: [
        { id: 'drizzle', weight: 2, args: [3, 300, 5] },
        { id: 'downpour', weight: 1 },
        { id: 'bouncers', weight: 1 },
      ],
    },
    {
      name: 'Tormenta eléctrica',
      until: 300,
      attacks: [
        { id: 'bolts', weight: 2 },
        { id: 'hail', weight: 1 },
        { id: 'drizzle', weight: 1, args: [4, 360, 6] },
      ],
    },
    { name: 'Nubecillas', until: 0, attacks: [{ id: 'minis' }] },
  ],
};
