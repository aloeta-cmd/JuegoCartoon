// Prueba de humo de extremo a extremo sobre el build de producción (dist/).
// Arranca `vite preview`, abre Chrome sin ventana y recorre: título → menú → mapa →
// cada función (tarjeta, carga diferida, combate, victoria forzada, Gaceta) → final,
// más la pantalla de error de carga con reintento. Falla si hay cualquier error de página.
//   npm run build && npm run test:e2e
// Variables: PORT (4327 por defecto) y CHROME_PATH (Chrome del sistema; si no, el de Playwright).
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';

const PORT = Number(process.env.PORT || 4327);
const BASE = `http://localhost:${PORT}/JuegoCartoon/`;
const errors = [];
let step = '';
const log = (m) => console.log(`  ✓ ${m}`);
const fail = (m) => {
  throw new Error(`${step}: ${m}`);
};

function startServer() {
  const p = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort'], { stdio: ['ignore', 'pipe', 'pipe'] });
  return new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('vite preview no arrancó')), 15000);
    p.stdout.on('data', (d) => {
      if (String(d).includes(String(PORT))) {
        clearTimeout(t);
        res(p);
      }
    });
    p.on('exit', (c) => rej(new Error(`vite preview salió con código ${c}`)));
  });
}

async function waitFor(page, fn, arg, what, timeout = 8000) {
  try {
    await page.waitForFunction(fn, arg, { timeout, polling: 100 });
  } catch {
    fail(`no llegó a ${what}`);
  }
}

const isFight = () => !!window.__chispa?.scene?.boss;
const isResults = () => !!(window.__chispa?.scene?.g && window.__chispa.scene.r);

async function playShow(page, id) {
  step = `función ${id}`;
  await page.evaluate((id) => window.__chispa.showTitleCard(id), id);
  await waitFor(page, () => !window.__chispa.director.phase, null, 'la tarjeta de título');
  await page.waitForTimeout(800);
  await page.keyboard.press('Enter'); // saltar la tarjeta
  await waitFor(page, isFight, null, 'el combate');
  await waitFor(page, () => window.__chispa.scene.state === 'play', null, 'el «¡ADELANTE!»', 6000);
  // un poco de juego real: correr y disparar
  await page.keyboard.down('KeyF');
  await page.keyboard.down('KeyD');
  await page.waitForTimeout(1200);
  await page.keyboard.up('KeyD');
  await page.keyboard.up('KeyF');
  const info = await page.evaluate(() => {
    const s = window.__chispa.scene;
    return { players: s.players.length, coop: s.coop, alive: !s.player.dead };
  });
  if (!info.alive) fail('Chispa cayó en 1,2 s');
  if (info.players !== (info.coop ? 2 : 1)) fail(`hay ${info.players} jugadores`);
  // victoria forzada
  await page.evaluate(() => {
    const s = window.__chispa.scene;
    if (s.level) {
      const p = s.player;
      p.x = s.def.level.goalX + 10;
      p.y = 300;
      p.vy = 0;
    } else {
      s.boss.invuln = false;
      s.boss.damage(s.boss.hp + 1);
    }
  });
  await waitFor(page, isResults, null, 'la Gaceta', 15000);
  const g = await page.evaluate(() => ({ ...window.__chispa.scene.g, headline: window.__chispa.scene.r.boss.headline }));
  if (!(g.stars >= 0 && g.stars <= 3) || !g.headline) fail('Gaceta incompleta');
  log(`${id}: combate, victoria y Gaceta (${g.word})`);
}

const server = await startServer();
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined });
try {
  const context = await browser.newContext({ viewport: { width: 960, height: 540 }, serviceWorkers: 'block' });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(`[${step}] ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errors.push(`[${step}] consola: ${m.text()}`));

  step = 'arranque';
  await page.goto(BASE + '?debug');
  await page.evaluate(() => localStorage.clear());
  await page.goto(BASE + '?debug');
  await waitFor(page, () => window.__chispa?.scene?.mode === 'title', null, 'el título');
  await page.keyboard.press('Enter');
  await waitFor(page, () => window.__chispa.scene.mode === 'menu', null, 'el menú');
  log('título y menú');

  step = 'mapa';
  await page.keyboard.press('Enter');
  await waitFor(page, () => !!window.__chispa.scene.constructor && 'sel' in window.__chispa.scene && !window.__chispa.scene.mode, null, 'el mapa');
  log('mapa de Villa Farolillo');

  // error de carga: se corta la red del código de una función y luego se reintenta
  step = 'error de carga';
  await page.route(/boss_espantajo-.*\.js$/, (r) => r.abort());
  await page.evaluate(() => window.__chispa.startFight('espantajo'));
  await waitFor(page, () => !!window.__chispa.scene.error && !window.__chispa.director.phase, null, 'la pantalla «¡Se rompió la película!»');
  await page.unroute(/boss_espantajo-.*\.js$/);
  await page.keyboard.press('Enter'); // Reintentar
  await waitFor(page, isFight, null, 'el combate tras reintentar');
  log('error de carga con reintento');

  for (const id of ['nubarrona', 'espantajo', 'tejados', 'polilla']) await playShow(page, id);

  step = 'a dúo';
  await page.evaluate(() => (window.__chispa.coop = true));
  await playShow(page, 'nubarrona');
  await page.evaluate(() => (window.__chispa.coop = false));
  log('a dúo con Pabilo');

  step = 'final';
  await page.evaluate(() => window.__chispa.showEnding());
  await waitFor(page, () => !window.__chispa.scene.load && !window.__chispa.scene.g, null, 'el final');
  await page.waitForTimeout(1500);
  log('final y créditos');

  step = 'guardado';
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('chispa.save.v1')));
  if (Object.values(saved.shows).filter((s) => s.cleared).length !== 4) fail('no se guardaron las 4 funciones');
  log('progreso guardado');

  step = 'Función Doble';
  await page.evaluate(() => window.__chispa.startRush());
  for (let i = 0; i < 3; i++) {
    await waitFor(page, () => window.__chispa.scene.kind === 'rush-card' && !window.__chispa.director.phase, null, `el acto ${i + 1}`);
    await page.waitForTimeout(900);
    await page.keyboard.press('Enter');
    await waitFor(page, () => window.__chispa.scene.state === 'play', null, 'el combate del acto', 15000);
    await page.waitForTimeout(500);
    await page.evaluate(() => {
      const s = window.__chispa.scene;
      if (!s.rush) throw new Error('el combate no sabe que es Función Doble');
      s.boss.invuln = false;
      s.boss.damage(s.boss.hp + 1);
    });
  }
  await waitFor(page, () => window.__chispa.scene.kind === 'rush-results', null, 'la cartelera de la Función Doble', 20000);
  const rr = await page.evaluate(() => ({
    rank: window.__chispa.scene.r.rank,
    splits: window.__chispa.scene.rush.splits.length,
    saved: JSON.parse(localStorage.getItem('chispa.save.v1') || '{}').rush,
  }));
  if (rr.splits !== 3 || !rr.saved?.rank) fail(`Función Doble incompleta: ${JSON.stringify(rr)}`);
  log(`Función Doble: 3 actos, rango ${rr.rank} guardado`);

  step = 'galería';
  await page.evaluate(() => window.__chispa.showGallery());
  await waitFor(page, () => window.__chispa.scene.kind === 'gallery' && !window.__chispa.director.phase, null, 'la galería');
  await page.keyboard.press('Enter');
  const img = await page.evaluate(async () => {
    const r = await fetch('gallery/chispa.webp');
    return r.ok && r.headers.get('content-type');
  });
  if (!img || !img.includes('image')) fail(`la lámina no carga: ${img}`);
  await page.waitForTimeout(300);
  if ((await page.evaluate(() => window.__chispa.scene.view)) !== 0) fail('no se abrió la lámina');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  await page.keyboard.press('Escape');
  await waitFor(page, () => !!window.__chispa.scene.mode, null, 'volver al menú');
  log('galería: abre lámina y vuelve');

  step = 'en inglés';
  await page.evaluate(() => localStorage.setItem('chispa.opts.v1', JSON.stringify({ lang: 'en' })));
  await page.goto(BASE + '?debug');
  await waitFor(page, () => window.__chispa?.scene?.mode === 'title', null, 'el título');
  if ((await page.evaluate(() => document.documentElement.lang)) !== 'en') fail('el documento no está en inglés');
  await playShow(page, 'espantajo');
  const headline = await page.evaluate(() => window.__chispa.scene.r.boss.headline);
  if (headline !== 'CHISPA ROUTS THE SERGEANT!') fail(`titular sin traducir: ${headline}`);
  log('partida completa en inglés');

  if (errors.length) throw new Error('errores en la página:\n' + errors.join('\n'));
  console.log('Prueba de humo superada.');
} finally {
  await browser.close();
  server.kill();
}
