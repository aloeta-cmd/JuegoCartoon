# JuegoCartoon

Videojuego web **original** con estética de **dibujos animados de los años 30**: estilo "rubber hose" (extremidades de manguera, guantes blancos, ojos de pastel), animación a 24 fps con línea que tiembla, fondos de acuarela, grano de película, viñeta, rayones y jazz/big band. Género: **run and gun / boss rush** 2D (correr, saltar, disparar, esquivar, jefes con fases).

## Originalidad (obligatorio)
El estilo de época y el género son libres, pero **no es una copia de Cuphead**:
- Nada de personajes con cabeza de taza/tazón, ni Diablo/casino/contrato de almas, ni jefes, nombres, frases, menús, tarjetas de título, música o efectos de Cuphead (Studio MDHR).
- Nada de personajes con derechos vigentes de Disney, Fleischer o Warner (Mickey, Betty Boop, Popeye, Bugs, etc.).
- Mundo, protagonistas, historia, jefes y mecánicas propios. Proponer el concepto a "Principal" antes de construir.

## Objetivo técnico
- Canvas/WebGL (por ejemplo PixiJS) con Vite. Arte y animación generados por código (trazo de grosor variable, squash & stretch, boil de línea) y filtros de película.
- Controles: teclado, gamepad y táctil en móvil (horizontal, pantalla completa, safe-area).
- Mapa o menú de selección, 3 jefes con 2-3 fases, un nivel de correr y disparar, disparos alternativos, dash, salto, mecánica de esquiva/contragolpe propia, pantalla de victoria con calificación.
- Sonido y música sintetizados al estilo jazz de los 30 (WebAudio), o recursos CC0/CC-BY con crédito en CREDITOS.md.
- Web instalable (PWA), 60 FPS.

## Despliegue y versiones (cuando haya algo jugable)
- Lo publica la sesión "Principal": repo público aloeta-cmd/JuegoCartoon con GitHub Pages. Esta sesión no crea repos ni hace push.
- Preparar: Vite `base: '/JuegoCartoon/'`; `.github/workflows/deploy.yml` (push a main → checkout con fetch-depth 0, npm ci, build, upload-pages-artifact, deploy-pages); `.github/dependabot.yml` (npm + github-actions, semanal, agrupado).
- Versión visible discreta (`git describe --tags --always` · commit · fecha UTC), `dist/version.json` y PWA con caché versionada y aviso "Nueva versión disponible".

## Reglas
- Nada de secretos. No esquivar bloqueos de permisos. Commit al terminar cada parte.
- El usuario habla español.

## Coordinación
La sesión "Principal" (en ~/Documents) coordina. Al terminar cada bloque, mandar a "Principal" un resumen corto en español y avisar cuando `npm run build` pase, para desplegar.
