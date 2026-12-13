import { defineConfig } from 'vite';
import { execSync } from 'node:child_process';
import { writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { resolve, relative, join } from 'node:path';

function git(cmd, fallback) {
  try {
    return (
      execSync(`git ${cmd}`, { stdio: ['ignore', 'pipe', 'ignore'] })
        .toString()
        .trim() || fallback
    );
  } catch {
    return fallback;
  }
}

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
const describe = git('describe --tags --always', `v${pkg.version}`);
const commit = git('rev-parse --short HEAD', 'local');
const date = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
const VERSION = { version: describe, commit, date, pkg: pkg.version };

// Genera version.json y un service worker con caché versionada.
function pwaVersionPlugin() {
  let outDir = 'dist';
  let base = '/';
  return {
    name: 'pwa-version',
    configResolved(cfg) {
      outDir = resolve(cfg.root, cfg.build.outDir);
      base = cfg.base;
    },
    generateBundle(_, bundle) {
      const pub = readdirSync(resolve('public'), { recursive: true, withFileTypes: true })
        .filter((d) => d.isFile())
        .map((d) => relative(resolve('public'), join(d.parentPath, d.name)).split('\\').join('/'));
      const files = [...Object.keys(bundle), ...pub].filter((f) => !f.endsWith('.map'));
      const precache = [base, ...files.map((f) => base + f)];
      const sw = readFileSync(resolve('src/sw-template.js'), 'utf8')
        .replace('__CACHE__', JSON.stringify(`chispa-${describe}-${commit}-${date}`))
        .replace('__PRECACHE__', JSON.stringify(precache))
        .replace('__BASE__', JSON.stringify(base));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: sw });
    },
    closeBundle() {
      writeFileSync(resolve(outDir, 'version.json'), JSON.stringify(VERSION, null, 2));
    },
  };
}

export default defineConfig({
  base: '/JuegoCartoon/',
  define: {
    __APP_VERSION__: JSON.stringify(VERSION),
  },
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
  },
  plugins: [pwaVersionPlugin()],
});
