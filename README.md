# ¡Chispa! La Función de Medianoche

Run and gun / boss rush con estética de dibujos animados de los años 30 (rubber hose, acuarela, grano de película y jazz sintetizado). Todo el arte y el sonido se generan por código.

## Jugar en local

```sh
npm install
npm run dev      # servidor de desarrollo
npm run build    # compila en dist/
npm run preview  # sirve dist/ en /JuegoCartoon/
```

Añade `?debug` a la URL para exponer el estado en `window.__chispa`.

## Controles

| Acción | Teclado | Mando |
| --- | --- | --- |
| Moverse / apuntar | Flechas o WASD | Stick / cruceta |
| Saltar | Z o Espacio | A |
| Disparar (mantener) | X o J | X / RT |
| Dash | C o Mayús | B |
| Destello | V o K | Y / LT |
| Cambiar disparo | Q o Tab | RB |
| Fogonazo | E o L | LB |
| Pausa | Esc o P | Start |

En móvil aparecen controles táctiles (horizontal, pantalla completa).

**Destello**: pulsa justo antes de que te toque un proyectil (¡también los rayos!) para absorberlo; tu cola lo devuelve como rayo al jefe y carga el medidor de luz. Con 5 cargas, lanza el **Fogonazo**.

## Estado (v0.1.0)

- Función 1: **Doña Nubarrona** (3 fases) jugable.
- Próximamente: Sargento Espantajo, Madame Polilla y el nivel «Los Tejados».
