# Cambios

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/); versiones [semánticas](https://semver.org/lang/es/).

## [0.9.0] — 2026-12-13 · Escalable
### Añadido
- **Contenido como datos** (`src/content/`): cada función (jefe o nivel) es un archivo de datos con su cartelera, textos, vida, fases, tabla de ataques ponderada, música, umbrales de nota y, en los niveles, la geometría. Se validan con un esquema propio (`src/content/schema.js`) en desarrollo y en las pruebas.
- **Motor de jefes reutilizable**: `BossBase` (guion de corutinas, fases por umbral de vida, elección ponderada sin repetir, daño y dianas) y `src/engine/patterns.js` (abanico, anillo, tiro parabólico, cortina con hueco, secuencia alto/bajo). Los tres jefes heredan de la base.
- **Carga diferida**: el código de cada función se descarga mientras se lee su tarjeta de título; el JS inicial baja de 64 a 54 KB gzip. Pantalla de carga «Enhebrando la película…» y de error «¡Se rompió la película!» con reintento.
- **Pruebas**: Vitest (colisiones, patrones, fases, nota, guardado y esquemas; 40 pruebas) y prueba de humo E2E con Chrome sin ventana (todas las funciones, a dúo, final, guardado y error de carga).
- **CI** en cada PR (`.github/workflows/ci.yml`): lint, formato, pruebas, build, presupuesto de tamaño y humo E2E. El despliegue también pasa lint, pruebas y presupuesto.
- ESLint, Prettier, `docs/ARQUITECTURA.md` y este CHANGELOG.

### Corregido
- Derribar a una sobrina polilla en la función de Madame Polilla podía lanzar un error (contaba bajas de un nivel que no existe).

## [0.8.0] — 2026-12-13 · Accesibilidad
- Menú de Opciones: modo Matiné (fácil), efectos suaves, proyectiles resaltados, disparo automático, volúmenes y calidad.
- Resolución adaptativa en móvil, opción «Instalar el juego» y funcionamiento sin conexión verificado.

## [0.7.0] — 2026-12-13 · Pabilo
- Segundo jugador local, Pabilo el proyeccionista, con la mecánica cooperativa «Relevo de luz».

## [0.6.0] — 2026-12-13 · Gran final
- Jefa final Madame Polilla (3 fases, apagón), final animado y créditos.

## [0.5.0] — 2026-12-13 · Los Tejados
- Nivel de correr y disparar con enemigos, entradas doradas y faroles de control.

## [0.4.0] — 2026-12-13 · Villa Farolillo
- Mapa del pueblo, guardado del progreso, tarjetas de título y estrellas.

## [0.3.0] — 2026-12-13 · Sargento Espantajo
- Segundo jefe con 3 fases y el Maizal; Nubarrona redibujada; hojas de modelo de los jefes.

## [0.2.0] — 2026-12-13 · Chispa rediseñado
- Nuevo diseño por partes de Chispa, animador de poses y hoja de modelo.

## [0.1.0] — 2026-12-13 · Primera función
- Doña Nubarrona jugable con estética de los años 30: tinta temblorosa, película, jazz sintetizado y PWA.

[0.9.0]: https://github.com/aloeta-cmd/JuegoCartoon/releases/tag/v0.9.0
