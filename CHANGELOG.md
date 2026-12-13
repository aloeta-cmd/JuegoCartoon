# Cambios

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/); versiones [semánticas](https://semver.org/lang/es/).

## [1.0.0] — 2026-12-13 · Lanzamiento

### Añadido

- **Función Doble**: se desbloquea al superar el gran final. Doña Nubarrona, el Sargento Espantajo y Madame Polilla seguidos, con un solo cronómetro en pantalla y tarjetas de «Primer acto», «Segundo acto» y «Acto final». Las bombillas pasan de un acto al siguiente (+1 en cada entreacto). Al final, una cartelera con tiempos parciales, tiempo total, golpes, Destellos y rango **S/A/B/C**, que guarda el mejor rango y el mejor tiempo. Los ajustes son datos con esquema (`src/content/rush.js`).
- **Galería de hojas de modelo**: 7 láminas en el menú (Chispa, Pabilo, los tres jefes, la Pandilla de las Chimeneas y el **Cartel del reparto**, que se gana con rango S). Las láminas se desbloquean al superar su función, se cargan bajo demanda (WebP, con estado de carga y error), funcionan sin conexión y se ven a pantalla completa, pasando de una a otra con ◂ ▸.
- Metadatos para compartir (Open Graph) con el cartel del reparto.
- Presupuesto de tamaño también para la galería (cada lámina ≤ 260 KB, total ≤ 1,1 MB).
- Pruebas: datos y rango de la Función Doble, récords y desbloqueos (62 pruebas). El humo E2E juega una Función Doble completa y abre la galería.

### Cambiado

- Si pierdes o reintentas en la Función Doble, vuelves al primer acto.
- La PWA guarda en caché también las subcarpetas de `public/`.

## [0.10.0] — 2026-12-13 · Premium

### Añadido

- **Iris de los años 30 entre todas las pantallas**: se cierra sobre Chispa al terminar un combate y se abre sobre ella al empezar. Lo gestiona un director de escenas único (`src/game/iris.js`).
- **Rótulos art déco comunes** (`src/game/deco.js`): placa escalonada con doble filete dorado, abanico de rayos y destello, en opciones, ayuda, intermedio, derrota y errores.
- **Animación**: anticipación (se encoge antes de atacar) y liberación con estela (copias fantasma y líneas de velocidad) en todos los ataques de los tres jefes, squash & stretch común e _impact frames_ de 2 fotogramas en los cambios de fase y en el KO (desactivados con «Efectos suaves»).
- **Mezcla de audio por buses**: música, efectos, interfaz y ambiente. La música se agacha (_ducking_) con explosiones, truenos, golpes y fanfarrias.
- **Arreglos por fase**: al cambiar de fase la orquesta modula (+2 y +5 semitonos), acelera, añade sordina «ua-ua», golpes de charlestón y timbales, con redoble y platillo en el cambio de compás.
- **Inglés**: toda la interfaz, los jefes, sus frases y los créditos (`src/i18n/`). Idioma en Opciones, automático según el navegador.
- Pruebas: cobertura de traducciones, director de escenas, anticipación y arreglos (52 pruebas) y una partida completa en inglés en el humo E2E.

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

[1.0.0]: https://github.com/aloeta-cmd/JuegoCartoon/releases/tag/v1.0.0
[0.10.0]: https://github.com/aloeta-cmd/JuegoCartoon/releases/tag/v0.10.0
[0.9.0]: https://github.com/aloeta-cmd/JuegoCartoon/releases/tag/v0.9.0
