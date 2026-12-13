// Gran final · Madame Polilla. Sólo datos; el comportamiento está en src/game/boss_polilla.js.
export default {
  id: 'polilla',
  kind: 'boss',
  final: true,
  needs: ['nubarrona', 'espantajo', 'tejados'],
  card: {
    num: 4,
    place: 'Cine Gran Farolillo',
    title: 'La Función de Medianoche',
    star: 'Madame Polilla',
    blurb: 'Alguien se está comiendo la luz del proyector... y canta fatal.',
  },
  name: 'Madame Polilla',
  subtitle: 'La diva que se comía la luz',
  quoteWin: '¡Bravo... bravísimo! Que me traigan flores... y una bombilla.',
  quoteLose: '¡Ni una luz queda en este cine, querida!',
  headline: '¡VUELVE LA LUZ AL CINE!',
  progressLabel: 'Luz recuperada',
  winCard: '¡BRAVÍSIMO!',
  song: 'final',
  hp: 1200,
  avoidRepeat: 0.8,
  grading: { time: [110, 150, 200] },
  phases: [
    {
      name: 'Obertura',
      until: 800,
      attacks: [
        { id: 'dust', weight: 2, args: [3] },
        { id: 'beams', weight: 2, args: [3, 0.85] },
        { id: 'nieces', weight: 1, args: [3] },
      ],
    },
    {
      name: 'Apagón',
      until: 400,
      attacks: [
        { id: 'swoop', weight: 2 },
        { id: 'dust', weight: 1, args: [4] },
        { id: 'nieces', weight: 1, args: [4] },
        { id: 'beams', weight: 1, args: [4, 0.85] },
      ],
    },
    {
      name: 'Gran aria',
      until: 0,
      attacks: [
        { id: 'notes', weight: 2 },
        { id: 'film', weight: 2 },
        { id: 'beams', weight: 1, args: [4, 0.7] },
      ],
    },
  ],
};
