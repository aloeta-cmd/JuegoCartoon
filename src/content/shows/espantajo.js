// Función 2 · Sargento Espantajo. Sólo datos; el comportamiento está en src/game/boss_espantajo.js.
export default {
  id: 'espantajo',
  kind: 'boss',
  card: {
    num: 2,
    place: 'Granja Farolillo',
    title: 'La instrucción del Maizal',
    star: 'Sargento Espantajo',
    blurb: 'Un espantapájaros con galones ha reclutado a todos los cuervos del condado.',
  },
  name: 'Sargento Espantajo',
  subtitle: 'La instrucción del Maizal',
  quoteWin: '¡Rompan filas! Me retiro a la reserva...',
  quoteLose: '¡Media vuelta, recluta! ¡A pelar mazorcas!',
  headline: '¡CHISPA DESBANDA AL SARGENTO!',
  progressLabel: 'Instrucción superada',
  winCard: '¡ROMPAN FILAS!',
  song: 'boss2',
  hp: 1000,
  avoidRepeat: 0.75,
  grading: { time: [110, 150, 200] },
  phases: [
    {
      name: 'Instrucción',
      until: 666,
      attacks: [
        { id: 'cobs', weight: 2, args: [3, 1.0] },
        { id: 'drill', weight: 1, args: [4] },
      ],
    },
    {
      name: 'Escuadrón',
      until: 333,
      attacks: [
        { id: 'crows', weight: 2 },
        { id: 'cobs', weight: 1, args: [4, 0.85] },
        { id: 'drill', weight: 1, args: [5] },
      ],
    },
    { name: 'Molinillo', until: 0, attacks: [{ id: 'hops' }] },
  ],
};
