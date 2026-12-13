// Presupuesto de tamaño del build (gzip). Falla si algo se pasa: así el juego sigue
// cargando rápido en móvil a medida que crece el contenido.
//   npm run build && npm run size
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

const KB = 1024;
const BUDGET = {
  entry: 70 * KB, // JS inicial (menú, mapa, arte de los personajes, motor)
  chunk: 12 * KB, // cada función cargada bajo demanda
  totalJs: 120 * KB,
  css: 4 * KB,
  // galería (WebP, ya comprimido: se mide tal cual)
  sheet: 260 * KB,
  thumb: 24 * KB,
  gallery: 1100 * KB,
};

const dir = 'dist/assets';
const files = readdirSync(dir).map((f) => {
  const buf = readFileSync(join(dir, f));
  return { f, raw: buf.length, gz: gzipSync(buf, { level: 9 }).length };
});
const html = readFileSync('dist/index.html', 'utf8');
const entryName = html.match(/assets\/(index-[\w-]+\.js)/)?.[1];
const js = files.filter((x) => x.f.endsWith('.js'));
const css = files.filter((x) => x.f.endsWith('.css'));
const fmt = (n) => (n / KB).toFixed(1).padStart(6) + ' KB';

const problems = [];
const check = (what, size, max) => size > max && problems.push(`${what}: ${fmt(size)} > ${fmt(max)}`);

console.log('Archivo'.padEnd(40), 'bruto'.padStart(9), 'gzip'.padStart(9));
for (const x of [...js, ...css].sort((a, b) => b.gz - a.gz)) {
  console.log(x.f.padEnd(40), fmt(x.raw), fmt(x.gz));
  if (x.f.endsWith('.js')) check(x.f, x.gz, x.f === entryName ? BUDGET.entry : BUDGET.chunk);
}
const total = js.reduce((a, x) => a + x.gz, 0);
console.log('Total JS'.padEnd(40), ''.padStart(9), fmt(total));
check('JS total', total, BUDGET.totalJs);
check(
  'CSS',
  css.reduce((a, x) => a + x.gz, 0),
  BUDGET.css
);
const gal = readdirSync('dist/gallery').map((f) => ({ f, size: readFileSync(join('dist/gallery', f)).length }));
for (const x of gal) check(`gallery/${x.f}`, x.size, x.f.includes('-mini') ? BUDGET.thumb : BUDGET.sheet);
const galTotal = gal.reduce((a, x) => a + x.size, 0);
console.log('Galería'.padEnd(40), ''.padStart(9), fmt(galTotal), `(${gal.length} imágenes)`);
check('galería', galTotal, BUDGET.gallery);
if (!entryName) problems.push('no se encontró el JS de entrada en dist/index.html');

if (problems.length) {
  console.error('\n✗ Presupuesto superado:\n  ' + problems.join('\n  '));
  process.exit(1);
}
console.log(`\n✓ Dentro del presupuesto (entrada ≤ ${fmt(BUDGET.entry)}, cada función ≤ ${fmt(BUDGET.chunk)}, total ≤ ${fmt(BUDGET.totalJs)}).`);
