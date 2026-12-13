// Animador de Chispa: estados, poses clave, transiciones suaves y movimiento secundario.
// Las poses se muestrean a 24 fps (como el celuloide); la posición en pantalla va a 60.

const TAU = Math.PI * 2;
const NUM_KEYS = [
  'hipX',
  'hipY',
  'lean',
  'sx',
  'sy',
  'headX',
  'headY',
  'headTilt',
  'headSx',
  'headSy',
  'fArmX',
  'fArmY',
  'fArmBend',
  'fGloveAng',
  'bArmX',
  'bArmY',
  'bArmBend',
  'bGloveAng',
  'fLegX',
  'fLegY',
  'fLegBend',
  'fFootAng',
  'bLegX',
  'bLegY',
  'bLegBend',
  'bFootAng',
  'wing',
  'glow',
  'hatLift',
  'hatTilt',
  'lanternRot',
  'muzzle',
  'fSmear',
  'bSmear',
];

export function basePose() {
  return {
    hipX: 0,
    hipY: 0,
    lean: 0.03,
    sx: 1,
    sy: 1,
    headX: 0,
    headY: 0,
    headTilt: 0,
    headSx: 1,
    headSy: 1,
    fArmX: 12,
    fArmY: -7,
    fArmBend: -7,
    fGloveAng: 2.35,
    fGlove: 'fist',
    fGloveFlip: 1,
    bArmX: -13,
    bArmY: -8,
    bArmBend: 7,
    bGloveAng: 0.9,
    bGlove: 'fist',
    bGloveFlip: -1,
    fLegX: 7,
    fLegY: 0,
    fLegBend: 3,
    fFootAng: 0,
    bLegX: -6,
    bLegY: 0,
    bLegBend: -3,
    bFootAng: 0,
    wing: 0.2,
    glow: 0.5,
    hatLift: 0,
    hatTilt: 0,
    lanternRot: 0,
    muzzle: 0,
    fSmear: 0,
    bSmear: 0,
    face: { eyes: 'open', brows: 'neutral', mouth: 'smile', look: [0.4, 0] },
    antX: 0,
    antY: 0,
  };
}

const ease = (k) => k * k * (3 - 2 * k);
const lerp = (a, b, k) => a + (b - a) * k;

export class ChispaAnim {
  constructor() {
    this.state = 'idle';
    this.stateT = 0;
    this.t = 0;
    this.from = basePose();
    this.out = basePose();
    this.shown = basePose();
    this.blendT = 1;
    this.blendDur = 0.1;
    this.ev = {}; // temporizadores de eventos (aterrizaje, despegue, disparo…)
    this.blinkT = 2.5;
    this.blinkHold = 0;
    this.ant = { x: 0, y: 0, vx: 0, vy: 0 };
    this.hat = { a: 0, v: 0 };
    this.lastFrame = -1;
    this.runPhase = 0;
  }

  // Eventos puntuales: 'jump','land','shot','hurt','flash','flashHit','super','dashEnd','turn'
  fire(name, dur) {
    const D = { jump: 0.12, land: 0.16, shot: 0.09, hurt: 0.45, flashHit: 0.4, super: 0.85, dashEnd: 0.16, turn: 0.1 };
    this.ev[name] = dur ?? D[name] ?? 0.2;
    this.ev[name + 'Max'] = this.ev[name];
  }

  evK(name) {
    // 0 → recién empezó, 1 → terminó
    const v = this.ev[name];
    if (!(v > 0)) return 1;
    return 1 - v / this.ev[name + 'Max'];
  }

  setState(s) {
    if (s === this.state) return;
    this.from = { ...this.out, face: this.out.face };
    this.state = s;
    this.stateT = 0;
    this.blendT = 0;
    this.blendDur = s === 'dash' || s === 'hurt' ? 0.04 : s === 'run' ? 0.08 : 0.11;
  }

  // st: { onGround, vx, vy, duck, dashing, shooting, aim:[x,y], face, flashing, meter(0..1), dead, victory, wave }
  update(dt, st) {
    this.t += dt;
    this.stateT += dt;
    this.blendT += dt;
    for (const k in this.ev) if (!k.endsWith('Max') && this.ev[k] > 0) this.ev[k] -= dt;

    // estado
    let s;
    if (st.dead) s = 'defeat';
    else if (st.victory) s = 'victory';
    else if (st.wave) s = 'wave';
    else if (this.ev.hurt > 0) s = 'hurt';
    else if (this.ev.super > 0) s = 'super';
    else if (st.dashing) s = 'dash';
    else if (!st.onGround) s = st.vy < -80 ? 'rise' : 'fall';
    else if (st.duck) s = 'duck';
    else if (Math.abs(st.vx) > 40) s = 'run';
    else s = 'idle';
    this.setState(s);

    if (s === 'run') this.runPhase += dt * (Math.abs(st.vx) / 265) * 2.1;

    // parpadeo
    this.blinkT -= dt;
    if (this.blinkT <= 0) {
      this.blinkHold = 0.09;
      this.blinkT = 2 + Math.random() * 2.5;
    }
    this.blinkHold -= dt;

    // muestreo a 24 fps
    const frame = Math.floor(this.t * 24);
    const target = this.pose(s, st);
    const k = this.blendT >= this.blendDur ? 1 : ease(this.blendT / this.blendDur);
    const out = this.out;
    for (const key of NUM_KEYS) out[key] = lerp(this.from[key], target[key], k);
    for (const key of ['fGlove', 'bGlove', 'fGloveFlip', 'bGloveFlip']) out[key] = k > 0.5 ? target[key] : this.from[key];
    out.face = k > 0.4 ? target.face : this.from.face;

    // movimiento secundario: antenas y gorra con muelle
    const accX = -(st.vx || 0) * 0.012 - out.lean * 18;
    const accY = (st.vy || 0) * 0.01;
    const a = this.ant;
    a.vx += (-(a.x - accX) * 140 - a.vx * 9) * dt;
    a.vy += (-(a.y - accY) * 140 - a.vy * 9) * dt;
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    const h = this.hat;
    const hatTarget = -(st.vx || 0) * 0.0006 + (st.vy || 0) * 0.0002;
    h.v += (-(h.a - hatTarget) * 220 - h.v * 10) * dt;
    h.a += h.v * dt;

    if (frame !== this.lastFrame) {
      this.lastFrame = frame;
      const sh = this.shown;
      for (const key of NUM_KEYS) sh[key] = out[key];
      sh.fGlove = out.fGlove;
      sh.bGlove = out.bGlove;
      sh.fGloveFlip = out.fGloveFlip;
      sh.bGloveFlip = out.bGloveFlip;
      sh.face = out.face;
      sh.antX = a.x;
      sh.antY = a.y;
      sh.hatTilt = out.hatTilt + h.a;
    }
    return this.shown;
  }

  // ---------------------------------------------------------------------
  // Poses por estado
  // ---------------------------------------------------------------------
  pose(s, st) {
    const p = basePose();
    const t = this.stateT;
    const meter = st.meter || 0;
    p.glow = 0.35 + meter * 0.55 + Math.sin(this.t * (meter >= 1 ? 9 : 2.4)) * (0.08 + meter * 0.1);
    const blink = this.blinkHold > 0;

    switch (s) {
      case 'idle': {
        // respiración, rebote suave, manos en la cintura; de vez en cuando golpecito con el pie
        const br = Math.sin((this.t * TAU) / 1.7);
        p.sy = 1 + br * 0.022;
        p.sx = 1 - br * 0.012;
        p.headY = -br * 0.8 + Math.sin((this.t * TAU) / 1.7 - 0.6) * 0.6;
        p.headTilt = Math.sin(this.t * 0.9) * 0.04;
        p.wing = 0.15 + Math.sin(this.t * 3) * 0.08;
        const tap = this.t % 4.2 > 3.4 ? Math.max(0, Math.sin(((this.t % 4.2) - 3.4) * TAU * 2.4)) : 0;
        p.fFootAng = -tap * 0.35;
        p.fLegY = -tap * 1.5;
        p.face = { eyes: blink ? 'closed' : 'open', brows: 'neutral', mouth: 'smile', look: [0.5, -0.05] };
        break;
      }
      case 'run': {
        const ph = this.runPhase;
        const c = Math.sin(ph * TAU);
        const co = Math.cos(ph * TAU);
        const c2 = Math.sin((ph + 0.5) * TAU);
        const co2 = Math.cos((ph + 0.5) * TAU);
        p.lean = 0.2;
        p.fLegX = 4 + c * 17;
        p.fLegY = -Math.max(0, co) * 13;
        p.fLegBend = 4 + Math.max(0, co) * 6;
        p.fFootAng = co > 0 ? -0.35 * co : 0.25 * c;
        p.bLegX = -2 + c2 * 17;
        p.bLegY = -Math.max(0, co2) * 13;
        p.bLegBend = 4 + Math.max(0, co2) * 6;
        p.bFootAng = co2 > 0 ? -0.35 * co2 : 0.25 * c2;
        // smear cuando la pierna pasa rápido hacia delante
        p.fSmear = co > 0.6 ? co : 0;
        p.bSmear = co2 > 0.6 ? co2 : 0;
        const pass = Math.abs(co); // 1 en el paso (cuerpo arriba), 0 en el contacto
        p.hipY = 2 - pass * 5;
        p.sy = 0.95 + pass * 0.08;
        p.sx = 1.03 - pass * 0.05;
        // brazos bombeando, opuestos a las piernas
        p.fArmX = 6 - c * 13;
        p.fArmY = -15 + Math.abs(c) * 3;
        p.fArmBend = -6 - c * 4;
        p.fGloveAng = -0.3 - c * 0.6;
        p.bArmX = -4 + c * 13;
        p.bArmY = -16 + Math.abs(c) * 3;
        p.bArmBend = 6;
        p.bGloveAng = 0.2 + c * 0.6;
        p.bGloveFlip = 1;
        // la cabeza llega un poco tarde (follow-through)
        const lag = Math.abs(Math.cos((ph - 0.08) * TAU));
        p.headY = 1.5 - lag * 2.2;
        p.headTilt = 0.06 + c * 0.03;
        p.wing = 0.5 + Math.sin(this.t * 30) * 0.4;
        p.lanternRot = -c * 0.08;
        p.face = { eyes: blink ? 'closed' : 'open', brows: 'determined', mouth: 'grin', look: [0.9, 0] };
        break;
      }
      case 'rise': {
        const k = Math.min(1, t / 0.25);
        p.sy = 1.14 - k * 0.1;
        p.sx = 0.9 + k * 0.08;
        p.lean = -0.04;
        p.fLegX = 7;
        p.fLegY = -11;
        p.fLegBend = 7;
        p.fFootAng = 0.3;
        p.bLegX = -6;
        p.bLegY = 1;
        p.bFootAng = 0.55;
        p.fArmX = 8;
        p.fArmY = -40;
        p.fArmBend = -5;
        p.fGloveAng = -1.45;
        p.bArmX = -16;
        p.bArmY = -12;
        p.bGloveAng = 1.9;
        p.bGlove = 'open';
        p.wing = Math.sin(this.t * 46) * 0.9;
        p.hatTilt = 0.12;
        p.headY = 2;
        p.face = { eyes: 'open', brows: 'up', mouth: 'open', look: [0.5, -0.7] };
        break;
      }
      case 'fall': {
        const k = Math.min(1, t / 0.3);
        p.sy = 0.98 + k * 0.06;
        p.sx = 1.0 - k * 0.04;
        p.lean = 0.02;
        p.fLegX = 9;
        p.fLegY = -3;
        p.fLegBend = 2;
        p.fFootAng = 0.4;
        p.bLegX = -7;
        p.bLegY = -5;
        p.bLegBend = -4;
        p.bFootAng = 0.5;
        const fl = Math.sin(this.t * 22);
        p.fArmX = 26;
        p.fArmY = -40 + fl * 3;
        p.fArmBend = 8;
        p.fGloveAng = -1.0 + fl * 0.2;
        p.fGlove = 'open';
        p.bArmX = -15;
        p.bArmY = -35 - fl * 3;
        p.bArmBend = 8;
        p.bGloveAng = -2.1 - fl * 0.2;
        p.bGlove = 'open';
        p.wing = Math.sin(this.t * 52) * 1;
        p.hatLift = 2 * k;
        p.hatTilt = -0.1;
        p.headY = -2 * k;
        p.face = { eyes: 'wide', brows: 'up', mouth: 'o', look: [0.3, 0.8] };
        break;
      }
      case 'duck': {
        p.hipY = 11;
        p.sy = 0.86;
        p.sx = 1.12;
        p.lean = 0.32;
        p.fLegX = 13;
        p.fLegY = 0;
        p.fLegBend = -9;
        p.bLegX = -10;
        p.bLegY = 0;
        p.bLegBend = 8;
        p.fArmX = 16;
        p.fArmY = -10;
        p.fGloveAng = 0;
        p.bArmX = 4;
        p.bArmY = -6;
        p.bGloveAng = 0.6;
        p.headY = 4;
        p.headTilt = -0.12;
        p.wing = 0.05;
        p.face = { eyes: blink ? 'closed' : 'half', brows: 'determined', mouth: 'smirk', look: [1, 0.1] };
        break;
      }
      case 'dash': {
        p.lean = 0.5;
        p.sx = 1.3;
        p.sy = 0.84;
        p.hipY = 2;
        p.fLegX = -8;
        p.fLegY = -9;
        p.fLegBend = 6;
        p.fFootAng = 0.9;
        p.bLegX = -20;
        p.bLegY = -4;
        p.bLegBend = 4;
        p.bFootAng = 1.1;
        p.fArmX = -16;
        p.fArmY = -20;
        p.fArmBend = 6;
        p.fGloveAng = 2.6;
        p.fGlove = 'open';
        p.bArmX = -22;
        p.bArmY = -14;
        p.bGloveAng = 2.8;
        p.bGlove = 'open';
        p.wing = 1.2;
        p.hatTilt = 0.45;
        p.hatLift = 2;
        p.headX = 3;
        p.headSx = 1.06;
        p.face = { eyes: 'half', brows: 'angry', mouth: 'grit', look: [1, 0] };
        break;
      }
      case 'hurt': {
        const k = this.evK('hurt');
        const jolt = k < 0.15 ? 1 : 0;
        p.lean = -0.45;
        p.sx = jolt ? 0.82 : 1.05;
        p.sy = jolt ? 1.2 : 0.97;
        p.hipX = -4;
        p.fLegX = 14;
        p.fLegY = -8;
        p.fLegBend = -5;
        p.fFootAng = -0.6;
        p.bLegX = -12;
        p.bLegY = -2;
        p.bFootAng = 0.4;
        p.fArmX = 16;
        p.fArmY = -42;
        p.fArmBend = -8;
        p.fGloveAng = -1.1;
        p.fGlove = 'open';
        p.bArmX = -18;
        p.bArmY = -40;
        p.bGloveAng = -2.2;
        p.bGlove = 'open';
        p.hatLift = 12 * (1 - k);
        p.hatTilt = -0.7 * (1 - k);
        p.headX = -2;
        p.headTilt = -0.25;
        p.wing = 1;
        p.face = { eyes: 'x', brows: 'worried', mouth: 'yell', look: [0, 0] };
        break;
      }
      case 'super': {
        // anticipación (agacharse) → pose de lucimiento con los brazos en V
        const k = this.evK('super');
        if (k < 0.2) {
          const a = k / 0.2;
          p.hipY = 9 * a;
          p.sy = 1 - 0.18 * a;
          p.sx = 1 + 0.12 * a;
          p.lean = 0.15;
          p.fArmX = 6;
          p.fArmY = -8;
          p.fGloveAng = 1.6;
          p.bArmX = -6;
          p.bArmY = -9;
          p.fLegX = 11;
          p.bLegX = -10;
          p.fLegBend = -6;
          p.bLegBend = 6;
          p.face = { eyes: 'closed', brows: 'angry', mouth: 'grit', look: [0, 0] };
        } else {
          const a = Math.min(1, (k - 0.2) / 0.12);
          const settle = Math.max(0, (k - 0.32) / 0.68);
          p.sy = 1 + 0.18 * (1 - settle) * a;
          p.sx = 1 - 0.1 * (1 - settle) * a;
          p.lean = -0.12;
          p.fLegX = 12;
          p.bLegX = -11;
          p.fLegBend = 2;
          p.bLegBend = -2;
          p.fArmX = 16;
          p.fArmY = -48;
          p.fArmBend = -4;
          p.fGloveAng = -1.15;
          p.fGlove = 'open';
          p.bArmX = -15;
          p.bArmY = -47;
          p.bArmBend = 4;
          p.bGloveAng = -2.0;
          p.bGlove = 'open';
          p.glow = 1.6 - settle * 0.6;
          p.wing = Math.sin(this.t * 40);
          p.hatLift = 4;
          p.headY = -3;
          p.headTilt = -0.12;
          p.face = { eyes: 'closed', brows: 'up', mouth: 'yell', look: [0, -1] };
        }
        break;
      }
      case 'victory': {
        // bailecito: saltito en los tiempos fuertes y saludo con la gorra
        const beat = (this.t * 2.2) % 1;
        const hop = Math.sin(beat * Math.PI);
        const side = Math.floor(this.t * 2.2) % 2 ? 1 : -1;
        p.hipY = -hop * 6;
        p.sy = 1 + hop * 0.06 - (beat < 0.1 ? 0.08 : 0);
        p.sx = 1 - hop * 0.03;
        p.lean = side * 0.08;
        p.fLegX = 8 + (side > 0 ? 8 : 0);
        p.fLegY = side > 0 ? -8 * hop : 0;
        p.fFootAng = side > 0 ? -0.4 : 0;
        p.bLegX = -7 - (side < 0 ? 8 : 0);
        p.bLegY = side < 0 ? -8 * hop : 0;
        // saluda con la gorra en alto
        p.fArmX = 3;
        p.fArmY = -84;
        p.fArmBend = -14;
        p.fGloveAng = -1.6;
        p.fGlove = 'grab';
        p.hatLift = 24 + hop * 3;
        p.hatTilt = 0.3 + side * 0.15;
        p.bArmX = -12;
        p.bArmY = -8;
        p.bGloveAng = 0.9;
        p.bGlove = 'thumb';
        p.bGloveFlip = 1;
        p.wing = Math.sin(this.t * 20) * 0.6;
        p.glow = 1;
        p.face = { eyes: 'happy', eyesR: 'happy', brows: 'up', mouth: 'grin', look: [0, 0] };
        if (Math.floor(this.t * 1.1) % 2) p.face = { eyes: 'open', eyesR: 'happy', brows: 'sly', mouth: 'grin', look: [0.4, -0.2] };
        break;
      }
      case 'defeat': {
        // sentado en el suelo, mareado, la gorra torcida
        const sway = Math.sin(this.t * 3);
        p.hipY = 17;
        p.sy = 0.95;
        p.lean = -0.18 + sway * 0.06;
        p.fLegX = 20;
        p.fLegY = -1;
        p.fLegBend = -4;
        p.fFootAng = -0.6;
        p.bLegX = 12;
        p.bLegY = 0;
        p.bFootAng = -0.4;
        p.fArmX = 13;
        p.fArmY = -1;
        p.fArmBend = -10;
        p.fGloveAng = 0.25;
        p.fGlove = 'open';
        p.bArmX = -14;
        p.bArmY = -1;
        p.bGloveAng = 2.9;
        p.bGlove = 'open';
        p.headTilt = 0.18 + sway * 0.12;
        p.headY = 2;
        p.hatTilt = 0.75;
        p.hatLift = -3;
        p.wing = -0.2;
        p.glow = 0.12;
        p.face = { eyes: 'spiral', brows: 'worried', mouth: 'wavy', look: [0, 0] };
        break;
      }
      case 'wave': {
        const w = Math.sin(this.t * 9);
        p.fArmX = 32 + w * 3;
        p.fArmY = -56;
        p.fArmBend = 12;
        p.fGloveAng = -1.2 + w * 0.35;
        p.fGlove = 'wave';
        const br = Math.sin((this.t * TAU) / 1.7);
        p.sy = 1 + br * 0.02;
        p.headTilt = 0.06 + w * 0.03;
        p.face = { eyes: blink ? 'closed' : 'open', brows: 'up', mouth: 'grin', look: [0.8, -0.2] };
        break;
      }
    }

    // ---- capas superpuestas ----
    // despegue: estirón; aterrizaje: aplastamiento con rodillas dobladas
    if (this.ev.jump > 0) {
      const k = 1 - this.evK('jump');
      p.sy *= 1 + 0.18 * k;
      p.sx *= 1 - 0.12 * k;
    }
    if (this.ev.land > 0 && (s === 'idle' || s === 'run' || s === 'duck')) {
      const k = 1 - this.evK('land');
      p.sy *= 1 - 0.22 * k;
      p.sx *= 1 + 0.16 * k;
      p.hipY += 7 * k;
      if (s === 'idle') {
        p.fLegX += 4 * k;
        p.bLegX -= 4 * k;
      }
    }
    if (this.ev.dashEnd > 0 && s !== 'dash') {
      const k = 1 - this.evK('dashEnd');
      p.lean -= 0.22 * k; // follow-through: se echa atrás al frenar
      p.sx *= 1 - 0.06 * k;
    }
    if (this.ev.turn > 0 && s !== 'dash') {
      const k = 1 - this.evK('turn');
      p.sx *= 1 - 0.25 * k;
    }

    // Destello: pecho fuera, brazos abiertos, cola encendida
    if (st.flashing && s !== 'hurt' && s !== 'super' && s !== 'defeat') {
      p.fArmX = 27;
      p.fArmY = -16;
      p.fArmBend = -10;
      p.fGloveAng = -0.35;
      p.fGlove = 'open';
      p.bArmX = -24;
      p.bArmY = -20;
      p.bArmBend = 8;
      p.bGloveAng = -2.4;
      p.bGlove = 'open';
      p.lean -= 0.12;
      p.glow = 1.4;
      p.lanternRot = 0.15;
      p.face = { eyes: 'closed', brows: 'up', mouth: 'o', look: [0, 0] };
    }
    if (this.ev.flashHit > 0 && s !== 'hurt' && s !== 'defeat') {
      const k = this.evK('flashHit');
      p.glow = Math.max(p.glow, 1.6 - k);
      p.face = { eyes: 'open', eyesR: 'happy', brows: 'sly', mouth: 'grin', look: [0.6, -0.2] };
      if (!st.shooting) {
        p.fGlove = 'thumb';
        p.fArmX = 24;
        p.fArmY = -14;
        p.fGloveAng = -0.3;
      }
    }

    // Disparo (capa del brazo delantero): apunta, retroceso y gesto decidido
    if (st.shooting && (s === 'idle' || s === 'run' || s === 'rise' || s === 'fall' || s === 'duck')) {
      const [ax, ay] = st.aim;
      // dirección relativa al cuerpo (el torso está girado `lean`)
      const ang = Math.atan2(ay, ax) - p.lean;
      const rec = this.ev.shot > 0 ? 1 - this.evK('shot') : 0;
      const reach = 21 - rec * 4;
      let hx = 4.5 + Math.cos(ang) * reach;
      let hy = -24 + Math.sin(ang) * reach;
      // la cabeza es grande: si la mano cae delante de la cara, se aparta por fuera
      const dx = hx - 2.5;
      const dy = hy + 45;
      const d = Math.hypot(dx, dy);
      if (d < 30) {
        const k = 30 / (d || 1);
        hx = 2.5 + dx * k;
        hy = -45 + dy * k;
      }
      p.fArmX = hx;
      p.fArmY = hy;
      p.fArmBend = -3 - rec * 2;
      p.fGloveAng = ang;
      p.fGlove = 'point';
      p.fGloveFlip = 1;
      p.muzzle = rec;
      p.lean -= rec * 0.05;
      p.headX -= rec * 0.8;
      if (s !== 'run') {
        p.bArmX = -6;
        p.bArmY = -12;
        p.bGloveAng = 1.2;
      }
      const f = p.face;
      p.face = {
        eyes: blink ? 'closed' : s === 'fall' ? 'wide' : 'half',
        brows: 'determined',
        mouth: s === 'run' ? 'grin' : 'grit',
        look: [Math.cos(ang), Math.sin(ang)],
      };
      if (f.eyes === 'wide' && s === 'fall') p.face.mouth = 'o';
    }
    return p;
  }
}
