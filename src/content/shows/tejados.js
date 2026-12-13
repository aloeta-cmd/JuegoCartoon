// Función 3 · Los Tejados de Villa Farolillo (nivel de correr y disparar).
// Sólo datos; el comportamiento está en src/game/level_tejados.js.
export default {
  id: 'tejados',
  kind: 'run',
  card: {
    num: 3,
    place: 'Los Tejados',
    title: 'Los Tejados de Villa Farolillo',
    star: 'la Pandilla de las Chimeneas',
    blurb: 'Carrera nocturna de chimenea en chimenea: ¡cinco entradas doradas esperan entre el hollín!',
  },
  name: 'Los Tejados',
  subtitle: 'Carrera de medianoche hasta el cine',
  quoteWin: '¡Que alguien barra esas chimeneas!',
  quoteLose: '¡Los tejados de noche no son para luciérnagas!',
  headline: '¡CHISPA LLEGA A TIEMPO!',
  progressLabel: 'Camino recorrido',
  winCard: '¡A TIEMPO!',
  song: 'run',
  grading: { time: [55, 80, 120] },
  level: {
    width: 6900,
    goalX: 6640,
    // edificios: [x, ancho, altura del tejado, estilo 0-4]
    buildings: [
      [-40, 940, 420, 0],
      [1020, 520, 380, 1],
      [1780, 580, 440, 2],
      [2360, 250, 340, 3],
      [2770, 700, 410, 0],
      [3560, 470, 450, 1],
      [4110, 200, 400, 2],
      [4420, 190, 360, 3],
      [4710, 230, 320, 0],
      [5030, 690, 420, 1],
      [5960, 940, 400, 4], // azotea del cine
    ],
    // chimeneas sólidas: [x, ancho, alto] (se apoyan en el tejado de debajo)
    chimneys: [
      [620, 46, 70],
      [1250, 50, 80],
      [2440, 48, 90],
      [2980, 50, 74],
      [3260, 50, 84],
      [3780, 46, 60],
      [5200, 50, 76],
      [5450, 50, 70],
    ],
    // tendederos (plataformas de un solo sentido): [x1, x2, y]
    lines: [
      [1540, 1780, 372],
      [3470, 3560, 380],
      [5720, 5960, 384],
    ],
    // chimeneas de las que salen hollines (índice en `chimneys`)
    spawners: [1, 3, 4, 6, 7],
    // gallos veleta: x
    vanes: [2140, 3920, 5600],
    // oleadas de polillas: [x de activación, número]
    mothWaves: [
      [2900, 3],
      [4300, 4],
      [5400, 4],
      [6100, 3],
    ],
    // entradas doradas: [x, y]
    tickets: [
      [968, 300],
      [2466, 210],
      [3515, 330],
      [4368, 270],
      [5840, 320],
    ],
    // faroles de control: x
    checkpoints: [2830, 5090],
  },
};
