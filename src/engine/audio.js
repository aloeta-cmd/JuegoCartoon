// Banda de jazz de los 30 sintetizada con WebAudio: tuba, piano stride,
// escobillas, clarinete y trompeta con sordina, más efectos de sonido de dibujo animado.
import { mulberry32 } from './ink.js';

const CH = {
  M6: [0, 4, 7, 9],
  7: [0, 4, 7, 10],
  m6: [0, 3, 7, 9],
  m7: [0, 3, 7, 10],
  dim: [0, 3, 6, 9],
};

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

// Arreglo por fase del jefe (intensidad 0, 1, 2): modulación de tonalidad (semitonos),
// tempo relativo y capas de instrumentos que se suman.
export const ARRANGE = [
  { transpose: 0, tempo: 1, growl: false, stabs: false, toms: false },
  { transpose: 2, tempo: 1.05, growl: true, stabs: true, toms: false },
  { transpose: 5, tempo: 1.1, growl: true, stabs: true, toms: true },
];

// efectos de interfaz: van por su propio bus
const UI_SFX = new Set(['tick', 'select', 'fanfare', 'victory', 'lose', 'warn']);
// cuánto y cuánto tiempo baja la música con cada efecto fuerte: [profundidad 0-1, segundos]
const DUCK = { boom: [0.6, 0.7], thunder: [0.45, 0.5], hurt: [0.5, 0.45], super: [0.55, 0.9], flash: [0.25, 0.2], fanfare: [0.65, 0.9], victory: [0.75, 1.6], lose: [0.75, 1.6] };

// Canciones originales (progresiones de estilo ragtime / hot jazz)
export const SONGS = {
  title: {
    tempo: 152,
    key: 53, // Fa
    lead: 'clarinet',
    seed: 11,
    bars: [
      [0, 'M6'],
      [9, '7'],
      [2, '7'],
      [7, '7'],
      [0, 'M6'],
      [9, '7'],
      [
        [2, '7'],
        [7, '7'],
      ],
      [0, 'M6'],
      [4, '7'],
      [4, '7'],
      [9, '7'],
      [9, '7'],
      [2, '7'],
      [2, '7'],
      [7, '7'],
      [7, '7'],
    ],
    form: [0, 0, 1, 2],
  },
  boss1: {
    tempo: 206,
    key: 50, // Re menor
    lead: 'trumpet',
    seed: 23,
    bars: [
      [0, 'm6'],
      [0, 'm6'],
      [7, '7'],
      [7, '7'],
      [7, '7'],
      [7, '7'],
      [0, 'm6'],
      [0, 'm6'],
      [5, 'm6'],
      [5, 'm6'],
      [0, 'm6'],
      [0, 'm6'],
      [10, '7'],
      [7, '7'],
      [0, 'm6'],
      [
        [2, '7'],
        [7, '7'],
      ],
    ],
    form: [0, 1, 0, 2],
  },
  boss2: {
    tempo: 188,
    key: 55, // Sol: marcha de instrucción a dos tiempos
    lead: 'clarinet',
    seed: 41,
    bars: [
      [0, 'M6'],
      [0, 'M6'],
      [7, '7'],
      [7, '7'],
      [7, '7'],
      [7, '7'],
      [0, 'M6'],
      [
        [0, 'M6'],
        [7, '7'],
      ],
      [5, 'M6'],
      [6, 'dim'],
      [0, 'M6'],
      [9, '7'],
      [2, '7'],
      [7, '7'],
      [0, 'M6'],
      [7, '7'],
    ],
    form: [0, 0, 1, 2],
  },
  run: {
    tempo: 208,
    key: 50, // Re: galope de stride para correr por los tejados
    lead: 'trumpet',
    seed: 63,
    bars: [
      [0, 'M6'],
      [9, '7'],
      [2, '7'],
      [7, '7'],
      [0, 'M6'],
      [9, '7'],
      [2, '7'],
      [7, '7'],
      [5, 'M6'],
      [5, 'dim'],
      [0, 'M6'],
      [9, '7'],
      [2, '7'],
      [7, '7'],
      [0, 'M6'],
      [
        [2, '7'],
        [7, '7'],
      ],
    ],
    form: [0, 1, 0, 2],
  },
  final: {
    tempo: 176,
    key: 53, // Fa menor-ish: tango de diva que acaba en hot jazz
    lead: 'clarinet',
    seed: 88,
    bars: [
      [0, 'm6'],
      [0, 'm6'],
      [7, '7'],
      [7, '7'],
      [5, 'm6'],
      [5, 'm6'],
      [0, 'm6'],
      [7, '7'],
      [8, '7'],
      [7, '7'],
      [0, 'm6'],
      [2, 'dim'],
      [5, 'm6'],
      [7, '7'],
      [0, 'm6'],
      [
        [7, '7'],
        [0, 'm6'],
      ],
    ],
    form: [0, 1, 0, 2],
  },
  menu: {
    tempo: 128,
    key: 58, // Si bemol
    lead: 'clarinet',
    seed: 5,
    bars: [
      [0, 'M6'],
      [1, 'dim'],
      [2, 'm7'],
      [7, '7'],
      [0, 'M6'],
      [7, '7'],
      [2, 'm7'],
      [7, '7'],
      [5, 'M6'],
      [6, 'dim'],
      [0, 'M6'],
      [9, '7'],
      [2, 'm7'],
      [7, '7'],
      [0, 'M6'],
      [7, '7'],
    ],
    form: [0, 1, 0, 2],
  },
};

export class Audio {
  constructor() {
    this.ctx = null;
    this.musicOn = true;
    this.sfxOn = true;
    this.song = null;
    this.intensity = 0;
    this.pendingIntensity = null;
    this.arr = ARRANGE[0];
    this.lastHit = 0;
  }

  // volúmenes 0..3 para música y efectos
  setVolumes(music, sfx) {
    this.vols = [music, sfx];
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.music.gain.setTargetAtTime(0.55 * (music / 3), t, 0.05);
    this.amb.gain.setTargetAtTime(0.35 * (music / 3), t, 0.05);
    this.fx.gain.setTargetAtTime(0.7 * (sfx / 3), t, 0.05);
    this.ui.gain.setTargetAtTime(0.6 * (sfx / 3), t, 0.05);
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (this.ctx = new AC());
    this.master = ctx.createGain();
    this.master.gain.value = 0.8;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 4;
    this.master.connect(comp).connect(ctx.destination);

    // "Radio de válvulas": banda limitada + saturación suave para la música
    this.music = ctx.createGain();
    this.music.gain.value = 0.55;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 110;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 5200;
    const sh = ctx.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) {
      const x = (i / 1023) * 2 - 1;
      curve[i] = Math.tanh(x * 1.6) / Math.tanh(1.6);
    }
    sh.curve = curve;
    // bus de música: volumen → «ducking» → radio de válvulas
    this.duckGain = ctx.createGain();
    this.music.connect(this.duckGain).connect(hp).connect(lp).connect(sh).connect(this.master);

    // buses de efectos, interfaz y ambiente
    this.fx = ctx.createGain();
    this.fx.gain.value = 0.7;
    this.fx.connect(this.master);
    this.ui = ctx.createGain();
    this.ui.gain.value = 0.6;
    this.ui.connect(this.master);
    this.amb = ctx.createGain();
    this.amb.gain.value = 0.35;
    this.amb.connect(this.master);
    this.cur = this.fx;
    this.setVolumes(this.vols?.[0] ?? 3, this.vols?.[1] ?? 3);

    // ruido blanco reutilizable
    const len = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    // crepitar de disco
    const cr = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const cd = cr.getChannelData(0);
    for (let i = 0; i < cd.length; i++) cd[i] = Math.random() < 0.0009 ? (Math.random() * 2 - 1) * 0.9 : (Math.random() * 2 - 1) * 0.012;
    const src = ctx.createBufferSource();
    src.buffer = cr;
    src.loop = true;
    const cf = ctx.createBiquadFilter();
    cf.type = 'highpass';
    cf.frequency.value = 900;
    src.connect(cf).connect(this.amb);
    src.start();

    this.timer = setInterval(() => this.schedule(), 25);
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) this.ctx.suspend();
      else this.ctx.resume();
    });
  }

  // ---------- Música ----------
  play(name) {
    if (!this.ctx || (this.song && this.song.name === name)) return;
    const def = SONGS[name];
    if (!def) return;
    this.song = { name, def, step: 0, next: this.ctx.currentTime + 0.1, melody: this.compose(def) };
    // una canción nueva empieza con el arreglo pedido, sin esperar al compás
    if (this.pendingIntensity != null) this.intensity = this.pendingIntensity;
    this.pendingIntensity = null;
    this.arr = ARRANGE[this.intensity];
  }

  stop() {
    this.song = null;
  }

  // la fase nueva entra al empezar el compás siguiente, con un redoble
  setIntensity(n) {
    n = Math.max(0, Math.min(ARRANGE.length - 1, n | 0));
    if (!this.song || !this.ctx) {
      this.intensity = n;
      this.arr = ARRANGE[n];
      this.pendingIntensity = null;
      return;
    }
    if (n !== this.intensity) this.pendingIntensity = n;
  }

  // baja la música un momento para que se oiga un efecto importante
  duck(depth, hold) {
    if (!this.ctx) return;
    const g = this.duckGain.gain;
    const t = this.ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(1 - depth, t, 0.015);
    g.setTargetAtTime(1, t + hold, 0.3);
  }

  // Compone la melodía de forma determinista: frases de 4 compases con forma AABA.
  compose(def) {
    const bars = def.bars;
    const phrases = [];
    const RHY = [
      [1, 0, 1, 1, 0, 1, 1, 0],
      [1, 1, 1, 0, 1, 0, 0, 0],
      [0, 1, 1, 1, 1, 0, 1, 0],
      [1, 0, 0, 1, 1, 1, 1, 0],
      [1, 1, 0, 1, 0, 1, 1, 1],
      [1, 0, 0, 0, 1, 0, 1, 0],
    ];
    const melody = []; // por compás: 8 corcheas con {m, len} o null
    const makePhrase = (seed, startBar) => {
      const rnd = mulberry32(seed);
      let last = def.key + 19;
      const out = [];
      for (let b = 0; b < 4; b++) {
        const barIdx = (startBar + b) % bars.length;
        const rh = RHY[Math.floor(rnd() * RHY.length)];
        const slots = [];
        for (let s = 0; s < 8; s++) {
          if (b === 3 && s >= 4) {
            slots.push(s === 4 ? 'end' : null);
            continue;
          }
          if (!rh[s]) {
            slots.push(null);
            continue;
          }
          const ch = chordAt(bars[barIdx], s);
          const tones = CH[ch[1]].map((iv) => def.key + ch[0] + iv);
          // tono del acorde más cercano en registro de clarinete
          let cands = [];
          for (const t of tones) for (let o = 0; o < 3; o++) cands.push(t + 12 * o);
          cands = cands.filter((m) => m >= def.key + 9 && m <= def.key + 31);
          cands.sort((a, b) => Math.abs(a - last) - Math.abs(b - last));
          let m = cands[Math.min(cands.length - 1, Math.floor(rnd() * rnd() * 3))];
          if (s % 2 === 1 && rnd() < 0.25) m = m - 1; // nota de paso cromática
          last = m;
          slots.push(m);
        }
        out.push(slots);
      }
      return out;
    };
    const nPhr = Math.ceil(bars.length / 4);
    for (let p = 0; p < nPhr; p++) phrases.push(null);
    // forma: índice de frase "temática" para cada bloque de 4 compases
    def.form.forEach((f, blk) => {
      const ph = makePhrase(def.seed * 31 + f * 7, blk * 4);
      // si es repetición de la misma idea, cambia el final un poco
      melody.push(...ph);
    });
    // resolver los finales de frase: nota larga de raíz
    for (let b = 0; b < melody.length; b++) {
      for (let s = 0; s < 8; s++) {
        if (melody[b][s] === 'end') {
          const ch = chordAt(def.bars[b % def.bars.length], s);
          melody[b][s] = def.key + ch[0] + 12 + (CH[ch[1]][1] ?? 0);
        }
      }
    }
    return melody;
  }

  schedule() {
    const s = this.song;
    if (!s || !this.ctx || !this.musicOn) {
      if (s && this.ctx) s.next = this.ctx.currentTime + 0.1;
      return;
    }
    const ctx = this.ctx;
    while (s.next < ctx.currentTime + 0.15) {
      const stepInBar = s.step % 8;
      if (stepInBar === 0 && this.pendingIntensity != null) {
        this.intensity = this.pendingIntensity;
        this.arr = ARRANGE[this.intensity];
        this.pendingIntensity = null;
        this.crash(s.next, 0.3);
        this.tom(s.next, 0.3, 90);
      }
      const A = this.arr;
      const beat = 60 / (s.def.tempo * A.tempo);
      // redoble en el último tiempo antes de cambiar de fase
      if (this.pendingIntensity != null && stepInBar >= 6) this.brush(s.next, 0.2);
      const barN = Math.floor(s.step / 8);
      const bar = s.def.bars[barN % s.def.bars.length];
      const ch = chordAt(bar, stepInBar);
      const root = s.def.key + A.transpose + ch[0];
      const tones = CH[ch[1]];
      // swing: la corchea de "y" cae a 2/3 del tiempo
      const beatIdx = Math.floor(stepInBar / 2);
      const off = stepInBar % 2;
      const t = s.next + (off ? beat * (2 / 3) - beat * 0.5 : 0);
      const loud = 1 + this.intensity * 0.15;

      if (!off) {
        if (beatIdx % 2 === 0) {
          // tuba y bajo del piano
          const bassNote = root - 12 + (beatIdx === 2 ? 7 : 0) - (root - 12 > 45 ? 12 : 0);
          this.tuba(t, bassNote, beat * 0.9, 0.36 * loud);
          this.piano(t, bassNote + 12, 0.16, beat * 0.8);
          this.kick(t, 0.25 * loud);
        } else {
          // acorde del piano + escobilla
          tones.slice(1).forEach((iv) => this.piano(t, root + 12 + iv, 0.09, beat * 0.5));
          this.piano(t, root + 12, 0.08, beat * 0.5);
          this.brush(t, 0.22 * loud);
        }
      }
      // ride de escobillas en corcheas con swing
      this.hat(t, off ? 0.05 : 0.08);
      // fase 2+: golpes de piano «charlestón» en el «y» del 2 y del 4
      if (A.stabs && off && (beatIdx === 1 || beatIdx === 3)) tones.forEach((iv) => this.piano(t, root + 12 + iv, 0.06, beat * 0.25));
      // fase 3: timbales graves en cada tiempo
      if (A.toms && !off) this.tom(t, beatIdx % 2 ? 0.16 : 0.22, beatIdx % 2 ? 140 : 105);
      if (this.intensity >= 2 && off && beatIdx === 3) this.brush(t, 0.12);

      // melodía
      const raw = s.melody[barN % s.melody.length][stepInBar];
      const mel = typeof raw === 'number' ? raw + A.transpose : raw;
      if (typeof mel === 'number') {
        // duración: hasta la siguiente nota
        let len = 1;
        const row = s.melody[barN % s.melody.length];
        while (stepInBar + len < 8 && row[stepInBar + len] == null) len++;
        const dur = Math.min(len, 4) * beat * 0.5 * 0.92;
        const lead = this.intensity >= 2 && s.def.lead === 'clarinet' ? 'trumpet' : s.def.lead;
        if (lead === 'trumpet') this.trumpet(t, mel, dur, 0.15);
        else this.clarinet(t, mel, dur, 0.13);
        if (this.intensity >= 1) this.clarinet(t, mel - 12, dur, 0.05);
      }
      s.step++;
      s.next += beat * 0.5;
    }
  }

  // ---------- Instrumentos ----------
  env(g, t, a, peak, d, sus = 0.0001) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(sus, 0.0001), t + a + d);
  }

  tuba(t, m, dur, vol) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o.type = 'sawtooth';
    o2.type = 'square';
    o.frequency.value = mtof(m);
    o2.frequency.value = mtof(m) * 0.5;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(260, t);
    f.frequency.linearRampToValueAtTime(700, t + 0.04);
    f.frequency.exponentialRampToValueAtTime(300, t + dur);
    const g = ctx.createGain();
    this.env(g, t, 0.025, vol, dur);
    const g2 = ctx.createGain();
    g2.gain.value = 0.35;
    o.connect(f);
    o2.connect(g2).connect(f);
    f.connect(g).connect(this.music);
    o.start(t);
    o2.start(t);
    o.stop(t + dur + 0.05);
    o2.stop(t + dur + 0.05);
  }

  piano(t, m, vol, dur) {
    const ctx = this.ctx;
    const g = ctx.createGain();
    this.env(g, t, 0.004, vol, Math.max(0.25, dur));
    // piano de bar ligeramente desafinado
    [0, 7].forEach((det, i) => {
      const o = ctx.createOscillator();
      o.type = i ? 'sine' : 'triangle';
      o.frequency.value = mtof(m);
      o.detune.value = det;
      o.connect(g);
      o.start(t);
      o.stop(t + Math.max(0.3, dur) + 0.05);
    });
    const o3 = ctx.createOscillator();
    o3.type = 'sine';
    o3.frequency.value = mtof(m) * 2;
    const g3 = ctx.createGain();
    this.env(g3, t, 0.003, vol * 0.3, 0.12);
    o3.connect(g3).connect(this.music);
    o3.start(t);
    o3.stop(t + 0.2);
    g.connect(this.music);
  }

  clarinet(t, m, dur, vol) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.type = 'square';
    o.frequency.setValueAtTime(mtof(m) * 0.985, t);
    o.frequency.exponentialRampToValueAtTime(mtof(m), t + 0.04); // pequeño "scoop"
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 5.6;
    const lg = ctx.createGain();
    lg.gain.setValueAtTime(0, t);
    lg.gain.linearRampToValueAtTime(mtof(m) * 0.012, t + Math.min(0.3, dur));
    lfo.connect(lg).connect(o.frequency);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 1900;
    f.Q.value = 1.5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.03);
    g.gain.setValueAtTime(vol, t + Math.max(0.04, dur - 0.05));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.04);
    o.connect(f).connect(g).connect(this.music);
    o.start(t);
    lfo.start(t);
    o.stop(t + dur + 0.06);
    lfo.stop(t + dur + 0.06);
  }

  trumpet(t, m, dur, vol) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(mtof(m) * 0.97, t);
    o.frequency.exponentialRampToValueAtTime(mtof(m), t + 0.05);
    // sordina "wah": filtro de banda que se abre
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 3;
    f.frequency.setValueAtTime(500, t);
    f.frequency.exponentialRampToValueAtTime(1500, t + Math.min(0.12, dur));
    f.frequency.exponentialRampToValueAtTime(800, t + dur);
    if (this.arr.growl && dur > 0.12) {
      // desatascador «ua-ua»: el filtro se abre y cierra rápido
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 7;
      const lg = ctx.createGain();
      lg.gain.value = 450;
      lfo.connect(lg).connect(f.frequency);
      lfo.start(t);
      lfo.stop(t + dur + 0.05);
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol * 1.6, t + 0.025);
    g.gain.setValueAtTime(vol * 1.6, t + Math.max(0.03, dur - 0.04));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.03);
    o.connect(f).connect(g).connect(this.music);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  noiseHit(t, freq, q, vol, dur, dest, type = 'bandpass') {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    this.env(g, t, 0.005, vol, dur);
    src.connect(f).connect(g).connect(dest);
    src.start(t, Math.random() * 1.5);
    src.stop(t + dur + 0.05);
    return { src, f, g };
  }

  brush(t, vol) {
    this.noiseHit(t, 2600, 0.8, vol, 0.16, this.music);
  }
  hat(t, vol) {
    this.noiseHit(t, 7000, 1.2, vol, 0.05, this.music, 'highpass');
  }
  tom(t, vol, f0 = 110) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f0 * 0.6, t + 0.18);
    const g = ctx.createGain();
    this.env(g, t, 0.004, vol, 0.22);
    o.connect(g).connect(this.music);
    o.start(t);
    o.stop(t + 0.26);
    this.noiseHit(t, 900, 1, vol * 0.3, 0.05, this.music);
  }
  crash(t, vol) {
    this.noiseHit(t, 6000, 0.4, vol, 1.1, this.music, 'highpass');
  }
  kick(t, vol) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(110, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    const g = ctx.createGain();
    this.env(g, t, 0.004, vol, 0.16);
    o.connect(g).connect(this.music);
    o.start(t);
    o.stop(t + 0.2);
  }

  // ---------- Efectos ----------
  tone(type, f1, f2, dur, vol, curve = 'exp', dest, at) {
    const ctx = this.ctx;
    const t = at ?? ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f1, t);
    if (curve === 'exp') o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    else o.frequency.linearRampToValueAtTime(f2, t + dur);
    const g = ctx.createGain();
    this.env(g, t, 0.005, vol, dur);
    o.connect(g).connect(dest || this.cur || this.fx);
    o.start(t);
    o.stop(t + dur + 0.05);
    return o;
  }

  slide(f1, f2, dur, vol) {
    // silbato de émbolo con vibrato
    const o = this.tone('sine', f1, f2, dur, vol, 'lin');
    const ctx = this.ctx;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 9;
    const lg = ctx.createGain();
    lg.gain.value = 18;
    lfo.connect(lg).connect(o.frequency);
    lfo.start();
    lfo.stop(ctx.currentTime + dur + 0.05);
  }

  bell(f, vol, dur = 0.8) {
    [1, 2.76, 5.4].forEach((r, i) => this.tone('sine', f * r, f * r, dur / (i + 1), vol / (i + 1.5)));
  }

  sfx(name) {
    if (!this.ctx || !this.sfxOn) return;
    const t = this.ctx.currentTime;
    const bus = UI_SFX.has(name) ? this.ui : this.fx;
    this.cur = bus;
    if (DUCK[name]) this.duck(...DUCK[name]);
    this.playSfx(name, t, bus);
    this.cur = this.fx;
  }

  playSfx(name, t, bus) {
    switch (name) {
      case 'shot':
        this.tone('square', 1100, 380, 0.05, 0.05);
        break;
      case 'spread':
        this.noiseHit(t, 1800, 1, 0.12, 0.08, bus);
        this.tone('triangle', 600, 300, 0.06, 0.05);
        break;
      case 'rocket':
        this.slide(500, 1300, 0.18, 0.06);
        break;
      case 'beam':
        this.tone('sawtooth', 1600, 200, 0.25, 0.08);
        this.bell(1320, 0.08, 0.4);
        break;
      case 'jump':
        this.slide(380, 820, 0.16, 0.12);
        break;
      case 'land':
        this.noiseHit(t, 300, 1, 0.08, 0.06, bus);
        break;
      case 'dash':
        this.noiseHit(t, 1200, 0.7, 0.18, 0.18, bus).f.frequency.exponentialRampToValueAtTime(4000, t + 0.15);
        break;
      case 'flashTry':
        this.tone('triangle', 1500, 1800, 0.05, 0.05);
        break;
      case 'flash':
        this.bell(1568, 0.22, 1.0);
        this.bell(2093, 0.12, 0.7);
        break;
      case 'hurt':
        this.slide(1000, 180, 0.5, 0.2);
        this.noiseHit(t, 500, 2, 0.25, 0.2, bus);
        break;
      case 'hit':
        if (t - this.lastHit < 0.07) return;
        this.lastHit = t;
        this.tone('sine', 190, 70, 0.07, 0.12);
        break;
      case 'thunder':
        this.noiseHit(t, 180, 0.6, 0.6, 1.2, bus, 'lowpass');
        this.noiseHit(t, 2500, 0.5, 0.25, 0.25, bus);
        break;
      case 'warn':
        this.tone('square', 880, 880, 0.06, 0.04);
        break;
      case 'drop':
        this.tone('sine', 1300, 500, 0.08, 0.04);
        break;
      case 'boom':
        this.noiseHit(t, 120, 0.5, 0.7, 1.4, bus, 'lowpass');
        this.noiseHit(t, 5000, 0.4, 0.25, 1.2, bus, 'highpass');
        break;
      case 'super':
        this.noiseHit(t, 400, 0.5, 0.5, 1.0, bus).f.frequency.exponentialRampToValueAtTime(6000, t + 0.8);
        this.bell(784, 0.3, 1.5);
        break;
      case 'tick':
        this.noiseHit(t, 1600, 6, 0.4, 0.04, bus);
        break;
      case 'select':
        this.bell(1046, 0.18, 0.5);
        break;
      case 'fanfare':
        this.fanfare([0, 4, 7, 12], 0.11);
        break;
      case 'victory':
        this.fanfare([0, 4, 7, 12, 7, 12, 16], 0.14);
        break;
      case 'lose':
        this.fanfare([7, 6, 5, 4], 0.32, 'trombone');
        break;
    }
  }

  fanfare(steps, gap, kind = 'trumpet') {
    const t0 = this.ctx.currentTime + 0.02;
    steps.forEach((s, i) => {
      const last = i === steps.length - 1;
      const dur = last ? 0.7 : gap * 0.9;
      if (kind === 'trombone') {
        this.tone('sawtooth', mtof(55 + s), mtof(55 + s) * (last ? 0.9 : 1), dur * 1.5, 0.08, 'lin', this.cur, t0 + i * gap);
      } else {
        this.trumpetFx(t0 + i * gap, 67 + s, dur);
      }
    });
  }

  trumpetFx(t, m, dur) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = mtof(m);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 2400;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f).connect(g).connect(this.cur);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
}

function chordAt(bar, step) {
  // un compás puede tener uno o dos acordes
  if (Array.isArray(bar[0])) return step < 4 ? bar[0] : bar[1];
  return bar;
}
