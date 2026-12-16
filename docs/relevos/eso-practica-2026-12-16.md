# ESO Adultos · practicar las cuatro lecciones de cada tema

## Punto de partida

El [ensayo de apuntes y juegos](eso-retomar-2026-12-16.md) se publicó en `b1a3f47` con autorización del propietario y [pruebas de GitHub](https://github.com/julianjm9-cell/GadeaProject/actions/runs/49767218998). El recibo de Hostinger es `c1e04816-ec07-4382-bc53-cdbbdc891306`. Ese recibo solo cubre la versión anterior.

## Revisión de contenido

En 44 temas se podía acertar una pregunta sabiendo qué lección iba primero. Se sustituyeron las cuatro rondas de cada uno por ejercicios con una explicación por respuesta. Son 176 preguntas nuevas, repartidas en Lengua (4), Geografía (40), Historia y Ciudadanía (44), Matemáticas (40) y Ciencias y Tecnología (48).

En Juegos → Reto rápido, los 20 temas con preguntas propias de la lección siguen usándolas y Números conserva sus cuatro cálculos. Las lecciones identifican respuestas anteriores por enunciado. Por eso se mantiene su texto, incluidas las preguntas genéricas que siguen allí. Tampoco cambian las marcas previas, las recompensas ni los otros dos juegos.

## Comprobación reproducible

- Ejecutar `node --test tests/eso-games-catalog.test.cjs` para abrir los tres juegos de los 65 temas y contrastar las soluciones por texto después de ordenar las opciones.
- Abrir Matemáticas → Proporcionalidad. Anotar un reparto, jugar en el ordenador y fallar a propósito el cálculo del arroz. Comprobar la explicación de los 75 g. Resolver las otras tres rondas con 40 €, 20 plazas y 36 €.
- En el móvil, abrir la misma cuenta de ensayo, comprobar el apunte y repetir el reto completo. Tras recargar debe quedar el 100 % y una sola recompensa. Si se edita sin conexión en el ordenador mientras se guarda otra versión en el móvil, comprobar que el apunte nuevo se conserva.

Con una cuenta ficticia, la API local y SQLite temporal, Chromium con teclado y WebKit táctil a 375 px completaron este recorrido. En otro ensayo con guardado simulado se jugaron 520 partidas, cuatro por tema y navegador. Por contenido se alcanzó el 100 % en los 65 temas en ambos navegadores. Repitiendo siempre A, B o C se obtuvo como máximo el 50 %.

Pasaron las 284 pruebas de `npm.cmd test` y la selección de 17 pruebas de ESO. En una ventana de 320 px de ancho se comprobaron las 260 rondas en cada navegador tras contestar mal. No hubo desbordamiento horizontal ni solapamiento entre el asistente y el botón de avance.

## Próxima observación

Pedir a una persona adulta que haga un reto de su elección sin explicarle los botones. Tras un error, pedirle que explique la solución con sus palabras. Para Proporcionalidad, cambiar el ejemplo a 600 g para ocho personas y observar si sabe justificar los 75 g. Anotar qué palabra o paso le hizo dudar, sin datos personales. Esta prueba con una persona sigue pendiente.
