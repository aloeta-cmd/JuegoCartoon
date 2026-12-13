# Arquitectura de ¡Chispa!

Juego web en Canvas 2D (960×540 lógicos) con Vite, sin motor externo. Todo el arte, la animación y la música se generan por código.

```
src/
  main.js              bucle a 60 Hz fijos, escalado del lienzo, escenas, calidad adaptativa
  engine/              independiente del juego: se puede reutilizar
    ink.js             trazo «rubber hose» con línea que tiembla (boil) y tarjetas de texto
    film.js            grano, rayones, viñeta, parpadeo y vaivén del proyector
    audio.js           jazz sintetizado con WebAudio (canciones, efectos, intensidad)
    input.js           teclado, mandos y táctil; vistas por jugador para el cooperativo
    schema.js          validador de esquemas mínimo
    collide.js         colisiones puras (círculos, rectángulos)
    patterns.js        motor de patrones de disparo (abanico, anillo, parábola, cortina…)
  i18n/                index.js (tr, idioma) y en.js (inglés; clave = texto en español)
  content/             SÓLO DATOS (sin dibujo ni lógica)
    index.js           cartelera en orden del mapa
    schema.js          esquema de una función + reglas de coherencia
    shows/<id>.js      una función: cartelera, textos, vida, fases y ataques, nota, nivel
    rush.js            Función Doble: orden de jefes, bombillas por entreacto y umbrales de rango
  game/
    registry.js        une cada id de contenido con su código, cargado bajo demanda
    boss_base.js       base de todos los jefes (guion, fases, ataques, daño)
    boss_<id>.js       comportamiento y dibujo de cada jefe
    stage_<lugar>.js   escenarios pintados
    level_tejados.js   nivel de correr y disparar (un «jefe» con isLevel)
    fight.js           escena de combate: jugadores, balas, cámara, HUD, victoria/derrota
    player.js          Chispa y Pabilo (física, armas, Destello)
    *_art.js           dibujo de personajes por partes
    iris.js            director de escenas con transición de iris
    deco.js            rótulos art déco comunes
    rush.js            estado de una Función Doble (actos, cronómetro, parciales)
    rush_scenes.js     tarjeta de cada acto y cartelera final con rango
    gallery.js         galería de hojas de modelo (imágenes en public/gallery)
    unlocks.js         qué se desbloquea y cuándo
    menu/map/titlecard/results/ending/loading.js   resto de escenas
    grade.js, save.js, settings.js                  nota, guardado y opciones
tests/unit/            Vitest
tests/e2e/smoke.mjs    prueba de humo con Chrome sin ventana sobre dist/
tools/                 hojas de modelo (abrir con `npm run dev`)
```

## Escenas

`app.scene` es un objeto con `update(dt)` y `draw(ctx)`. Flujo:
Menú → Mapa → Tarjeta de título (empieza a cargar el código de la función) → Carga, si aún no ha llegado → Combate → Gaceta (resultados) → Mapa o Final.

Cada cambio de `app.scene` pasa por el director (`iris.js`): cierra el iris sobre la escena saliente, cambia y lo abre sobre la nueva. Una escena puede declarar `irisIn = false` o `irisOut = false` si abre o cierra su propio iris (la tarjeta de título), e `irisFocus()` para elegir el centro (el combate usa a Chispa).

## Textos e idiomas

Estilo gettext: `tr('¡A ESCENA!')` devuelve el texto en el idioma activo, y `tr('Función {n}', { n })` interpola. La clave es el propio texto en español y `src/i18n/en.js` guarda su traducción. Los textos del contenido se traducen al leerlos (`localized()`), así que cambiar de idioma en Opciones se nota al instante. Los nombres propios no se traducen.

Para añadir un texto, escríbelo con `tr('…')` y añade su línea en `en.js`. `tests/unit/i18n.test.js` falla si falta alguna traducción o si una traducción pierde un hueco `{variable}`. Para añadir un idioma, crea su diccionario, regístralo en `DICTS` y `LANGS`, y añádelo a la opción «Idioma» del menú.

## Animación y sonido

- **Jefes**: `yield* this.windup(seg)` dentro de un ataque hace la anticipación (se encoge) y al terminar la liberación (`snap`): se estira con copias fantasma y líneas de velocidad hacia `smearDir`. `fight.drawBoss` aplica el squash & stretch alrededor de `anchor()`, y `game.impact(x, y)` dibuja un _impact frame_ de 2 fotogramas.
- **Audio** (`engine/audio.js`): buses `music` (con _ducking_ y filtro de radio), `fx`, `ui` y `amb`. `DUCK` define cuánto baja la música con cada efecto. `ARRANGE` define el arreglo de cada fase (modulación, tempo, sordina, charlestón y timbales), que entra en el compás siguiente al llamar a `setIntensity(fase - 1)`.

## Función Doble y galería

`app.startRush()` crea un `Rush` y muestra la tarjeta del primer acto (`RushCard`), que abre el combate normal. Mientras `app.rush` existe, `Fight` arranca con las bombillas guardadas, dibuja el cronómetro y, al ganar, llama a `app.rushActDone()` en vez de mostrar la Gaceta. Después del último acto aparece `RushResults`, que calcula el rango con `rushRank()` (pura, en `grade.js`) y guarda el récord con `save.recordRush()`. Si cambias el orden de los jefes o los umbrales en `content/rush.js`, `checkRush` lo valida.

Para añadir una lámina a la galería, exporta la imagen a `public/gallery/<id>.webp` (1600 px de ancho) y `<id>-mini.webp` (320 px), y añade una entrada a `GALLERY` en `unlocks.js` con su condición. Las pruebas comprueban que existen los dos archivos y `npm run size` vigila su peso. Las hojas se generan con `tools/hoja-jefes.html?who=<id>` (el cartel es `?who=reparto`).

## Datos y esquema

Cada archivo de `src/content/shows/` exporta un objeto que cumple `SHOW_SCHEMA`:

| Campo                                                                               | Para qué                                                         |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `id`, `kind` (`boss`/`run`)                                                         | identificador y tipo                                             |
| `card`                                                                              | número, lugar, título, estrella y sinopsis del mapa y la tarjeta |
| `name`, `subtitle`, `quoteWin`, `quoteLose`, `headline`, `progressLabel`, `winCard` | textos                                                           |
| `song`                                                                              | canción de `audio.js` (`boss1`, `boss2`, `run`, `final`)         |
| `hp`, `phases`, `avoidRepeat`                                                       | vida y fases (sólo jefes)                                        |
| `grading.time`                                                                      | segundos para 3, 2 y 1 puntos de tiempo                          |
| `level`                                                                             | geometría (sólo niveles de correr)                               |
| `final`, `needs`                                                                    | gran final y funciones que lo desbloquean                        |

Una fase es `{ name, until, attacks: [{ id, weight?, args? }] }`: dura hasta que la vida baja a `until` (la última termina en 0). En cada ataque, la base elige uno de la tabla por peso, sin repetir el anterior con probabilidad `avoidRepeat`, y llama a `atk<Id>(...args)`.

En desarrollo, un error de esquema se avisa en la consola al arrancar. En CI, `tests/unit/schema.test.js` lo convierte en un fallo, y `boss_base.test.js` comprueba que cada ataque de los datos existe en el código.

## Cómo añadir un jefe

1. **Datos**: crea `src/content/shows/mi_jefe.js` copiando uno existente. Pon un `id` y un `card.num` nuevos, los textos, `hp` y las fases con sus ataques (por ejemplo `{ id: 'lluvia', weight: 2, args: [3] }`). Añádelo a `CONTENT` en `src/content/index.js`, en el orden en que debe aparecer en el mapa.
2. **Código**: crea `src/game/boss_mi_jefe.js`:
   ```js
   import { BossBase } from './boss_base.js';
   import { fan, aim } from '../engine/patterns.js';
   import DATA from '../content/shows/mi_jefe.js';

   export function photo(ctx, x, y, s, t) {
     /* foto para la Gaceta */
   }

   export class MiJefe extends BossBase {
     constructor(game) {
       super(game, DATA);
       this.x = 720;
       this.y = 200;
     }
     *intro() {
       /* entrada */ yield 1;
       this.invuln = false;
     }
     *transition(to) {
       this.invuln = true;
       /* animación */ yield 0.8;
       this.phase = to;
       this.invuln = false;
     }
     *atkLluvia(n) {
       const g = this.game;
       for (let i = 0; i < n; i++) {
         const [px, py] = g.player.center();
         fan(this.x, this.y, aim(this.x, this.y, px, py), 5, 0.2, 300, (x, y, vx, vy) => g.bullets.push({ x, y, vx, vy, r: 10 }));
         yield 0.6; // segundos hasta el siguiente paso del guion
       }
     }
     update(dt) {
       this.tick(dt);
       if (this.ko) return;
       this.stepScript(dt);
     }
     targets() {
       return [[this.x, this.y, 80]];
     } // círculos donde recibe daño
     draw(ctx) {
       /* dibujo */
     }
     drawHazards() {}
   }
   ```
3. **Escenario**: una clase con `update(dt)` y `drawBack(ctx, t, dark)`, como en `stage_plaza.js`.
4. **Registro**: en `src/game/registry.js`, añade a `LOADERS`:
   ```js
   mi_jefe: () => Promise.all([import('./boss_mi_jefe.js'), import('./stage_mi_lugar.js')])
     .then(([b, s]) => ({ Boss: b.MiJefe, Stage: s.MiLugarStage, photo: b.photo })),
   ```
5. **Retrato del mapa**: añade una entrada en `PORTRAITS` de `src/game/shows.js`.
6. **Comprobar**: `npm test` (esquema y ataques), `npm run dev`, y `npm run build && npm run size && npm run test:e2e`. Añade el id a la lista de la prueba de humo.

Las balas son objetos `{ x, y, vx, vy, r, grav? }` que mueve `fight.js`. Para un comportamiento propio, añade `update(b, dt, game)` (devuelve `true` para eliminarla) y `draw(ctx, b)`. Con `hp` y `onDeath`, la bala se puede derribar a disparos. `persist`, `onAbsorb` y `noHit` controlan el contacto con el jugador y el Destello.

## Calidad

| Orden                                   | Qué hace                                                                                                |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `npm run lint` / `npm run format:check` | ESLint y Prettier                                                                                       |
| `npm test`                              | Vitest: lógica pura y contenido                                                                         |
| `npm run build && npm run size`         | build y presupuesto gzip (entrada ≤ 70 KB, cada función ≤ 12 KB, total ≤ 120 KB)                        |
| `npm run test:e2e`                      | humo E2E sobre `dist/` (puerto `PORT`, 4327 por defecto; `CHROME_PATH` para usar el Chrome del sistema) |
| `npm run check`                         | todo lo anterior salvo el E2E                                                                           |

La CI (`.github/workflows/ci.yml`) lo ejecuta todo en cada PR. El despliegue a Pages (`deploy.yml`) también exige lint, pruebas y presupuesto.

## Rendimiento

- Lógica a 60 Hz fijos (como mucho 5 pasos por fotograma) y dibujo una vez por fotograma.
- Fondos pintados una sola vez en lienzos fuera de pantalla.
- Resolución interna limitada: 1920 px en escritorio y 1280 en táctil, con bajada automática a 960 si el ritmo cae de forma sostenida.
- Sin dependencias en tiempo de ejecución.
