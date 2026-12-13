export const W = 960;
export const H = 540;
export const GROUND = 462;
export const DT = 1 / 60;

// Paleta "Technicolor de dos tiras", desvaída
export const COL = {
  paper: '#f3e6c4',
  cream: '#fffaf0',
  ink: '#1b130c',
  glow: '#ffe27a',
  glowHot: '#fff6c8',
  red: '#c8442e',
  brick: '#b5583a',
  teal: '#4f8a86',
  sky: '#7fa5a0',
  cloud: '#8e9db0',
  cloudDark: '#5d6a80',
  drop: '#5fa8d3',
  gold: '#e3b23c',
  boot: '#5b2a1a',
};

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a, b) => a + Math.random() * (b - a);
export const choice = (arr) => arr[Math.floor(Math.random() * arr.length)];
