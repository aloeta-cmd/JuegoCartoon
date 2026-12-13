# ¡Chispa! La Función de Medianoche

Run and gun / boss rush con estética de dibujos animados de los años 30 (rubber hose, acuarela, grano de película y jazz sintetizado). Todo el arte y el sonido se generan por código.

## Jugar en local

```sh
npm install
npm run dev      # servidor de desarrollo
npm run build    # compila en dist/
npm run preview  # sirve dist/ en /JuegoCartoon/
npm test         # pruebas unitarias (Vitest)
npm run check    # lint + formato + pruebas + build + presupuesto de tamaño
npm run test:e2e # prueba de humo en Chrome sin ventana (tras el build)
```

Añade `?debug` a la URL para exponer el estado en `window.__chispa`.

## Controles

| Acción              | Teclado        | Mando           |
| ------------------- | -------------- | --------------- |
| Moverse / apuntar   | Flechas o WASD | Stick / cruceta |
| Saltar              | Z o Espacio    | A               |
| Disparar (mantener) | X o J          | X / RT          |
| Dash                | C o Mayús      | B               |
| Destello            | V o K          | Y / LT          |
| Cambiar disparo     | Q o Tab        | RB              |
| Fogonazo            | E o L          | LB              |
| Pausa               | Esc o P        | Start           |

En móvil aparecen controles táctiles (horizontal, pantalla completa).

**Destello**: pulsa justo antes de que te toque un proyectil (¡también los rayos!) para absorberlo; tu cola lo devuelve como rayo al jefe y carga el medidor de luz. Con 5 cargas, lanza el **Fogonazo**.

## Versión 1.0

Cuatro funciones en el mapa de Villa Farolillo (tres jefes con 3 fases y un nivel de correr y disparar), un gran final con créditos, modo a dúo con Pabilo y, tras el final, la **Función Doble**: los tres jefes seguidos contra el reloj, con rango S/A/B/C. La **Galería** reúne las hojas de modelo del Estudio Farolillo, que se desbloquean jugando. El juego está en español e inglés, se puede instalar como app y funciona sin conexión.

## Estado (v1.0.0)

- **Chispa rediseñado**: luciérnaga acomodadora de cine dibujada por partes (tinta de grosor variable, sombreado plano de 2 tonos, brillos) con animador propio: respiración, carrera con smears, anticipación y follow-through, Destello, Fogonazo, victoria y derrota. Hoja de modelo en `docs/hoja-modelo-chispa.png` (se regenera abriendo `tools/hoja-modelo.html` con `npm run dev`).
- Función 1: **Doña Nubarrona** (3 fases), redibujada al nivel de la hoja de modelo (`docs/hoja-modelo-nubarrona.png`).
- Función 2: **Sargento Espantajo** en el Maizal (3 fases: mazorcas y haces de paja; escuadrón de cuervos cadetes; molinillo saltarín con ondas de tierra). Hoja en `docs/hoja-modelo-espantajo.png`.
- Las hojas de los jefes se regeneran con `tools/hoja-jefes.html?who=nubarrona|espantajo`.
- **Mapa de Villa Farolillo**: plano ilustrado a la acuarela; Chispa camina por el sendero entre la Plaza del Reloj, la Granja, Los Tejados y el Cine. Banderines, estrellas y mejor tiempo por función.
- **Guardado** en el navegador (`chispa.save.v1`): funciones vistas, mejor crítica y mejor tiempo; «Borrar progreso» en el menú.
- **Tarjetas de título**: programa de mano art déco que se abre en iris antes de cada función.
- Función 3: **Los Tejados** (correr y disparar): carrera nocturna por los tejados hasta el Cine con cámara lateral, huecos, tendederos, chimeneas, faroles de control y 5 entradas doradas. Enemigos de la Pandilla de las Chimeneas: hollines saltarines, gallos veleta de hojalata que disparan flechas y polillas en picado.
- Gran final: **Madame Polilla** en la sala del Cine Gran Farolillo (3 fases: obertura con polvo de escamas, rayos de proyector y sobrinas polillas; apagón en el que sólo alumbra Chispa; gran aria con notas y rollos de película). Se desbloquea al superar las tres funciones.
- **Final y créditos**: el reparto saluda en el escenario mientras los créditos pasan por la pantalla del cine.
- Hojas de modelo: `docs/hoja-modelo-polilla.png` y `docs/hoja-modelo-tejados.png`.
- **Pabilo** (2.º jugador local, «Jugadores: 2» en el menú): el proyeccionista del cine, una velita con llama por pelo. Teclado compartido (Chispa: WASD + G/F/H/R/Q/E · Pabilo: flechas + K/J/L/I/U/O) o un mando por jugador. **Relevo de luz**: si uno se apaga, el otro lo reenciende quedándose junto a su lucecita. Hoja en `docs/hoja-modelo-pabilo.png`.
- **Opciones y accesibilidad**: modo Matiné (fácil: 5 bombillas, Destello más amplio y más daño), efectos suaves (sin sacudidas, destellos fuertes ni parpadeo), proyectiles resaltados, disparo automático, volumen de música y efectos, y calidad (automática, alta o baja).
- **Rendimiento en móvil**: resolución interna de 1280 px en táctil, que baja sola a 960 px si el ritmo cae de forma sostenida.
- **Función Doble y Galería** (v1.0.0): boss rush con cronómetro, parciales y rango (récord guardado), y 7 láminas desbloqueables, incluido el Cartel del reparto por conseguir el rango S (`docs/cartel-reparto.png`).
- **Premium** (v0.10.0): iris de época entre todas las pantallas, rótulos art déco, anticipación, estelas e _impact frames_ en los ataques, mezcla de audio con buses y _ducking_, arreglos musicales distintos en cada fase, y el juego completo en inglés (Opciones → Idioma).
- **Escalable** (v0.9.0): jefes, fases, ataques y niveles como datos con esquema validado (`src/content/`), base común de jefes y motor de patrones, carga diferida de cada función, pruebas con Vitest y humo E2E, y CI en cada PR. Ver [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md) («cómo añadir un jefe») y [CHANGELOG.md](CHANGELOG.md).
- **PWA**: funciona sin conexión tras la primera visita y, si el navegador lo permite, el menú ofrece «Instalar el juego».
