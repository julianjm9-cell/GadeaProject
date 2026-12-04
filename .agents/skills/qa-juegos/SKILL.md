---
name: qa-juegos
description: Comprueba un juego o pack de juegos de Educame de principio a fin con datos ficticios (entrada, acierto, error, final, recarga y móvil en Chromium y WebKit) y deja una prueba de regresión. Úsala al crear, cambiar o revisar juegos de Profesor Particular, ESO Adultos o Inglés, o cuando el propietario diga que un juego falla o aburre.
---

# QA de juegos

Carga antes el contexto con la skill `contexto-app`.

## Recorrido obligatorio (por cada juego)

| Paso | Qué comprobar |
| --- | --- |
| Entrada | Se abre desde su ruta real (temario, ruta o biblioteca), con instrucciones claras |
| Acierto | Una respuesta correcta da feedback y suma progreso |
| Error | Una respuesta incorrecta explica por qué, sin bloquear |
| Teclado y táctil | Se puede jugar sin ratón y en 375 px; el arrastre funciona en Chromium y WebKit |
| Final | Resultado, explicación y siguiente paso |
| Recuperación | Al recargar a mitad, el progreso guardado sigue y no se duplica |

Usa cuentas y datos ficticios; nunca alumnos reales ni producción.

## Cómo

1. Busca la prueba existente: `tests/<app>-*-browser*.cjs` (p. ej. `cambridge-missions-browser.test.cjs`, `eso-game-save-browser.test.cjs`, `profesor-pack-*-browser.cjs`). Amplíala antes de crear otra.
2. Ejecuta solo lo relacionado: `node --test tests/<archivo>` y, al final, `npm.cmd test`.
3. Para explorar antes de escribir la prueba, usa Playwright (CLI o el conector `playwright`) y guarda capturas de escritorio y móvil.
4. Revisa también la pedagogía: solución correcta, respuestas alternativas válidas y explicación comprensible para el nivel.

## Entrega

Tabla del recorrido con ✔/✘ por juego, capturas, fallos con pasos para reproducir, prueba de regresión añadida y pruebas ejecutadas. No declares «funciona» sin haber pasado por error, final y recarga.
