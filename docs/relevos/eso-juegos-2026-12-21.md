# ESO Adultos · juegos y repaso

## Base de esta entrega

La autorización para Hostinger se dio para `de71dda`. Antes de integrar entró en GitHub `ae036ea`, con dos documentos sobre la campaña de Profesor. La [revisión de repaso](https://github.com/julianjm9-cell/GadeaProject/pull/9) conserva ambas ramas en `39beed1`, con [CI verde](https://github.com/julianjm9-cell/GadeaProject/actions/runs/50774994392). Las apps coinciden con `de71dda`. El despliegue tiene su propia confirmación y recibo. Los cambios de juegos parten de `39beed1` y se revisan aparte.

## Qué se podía reproducir

En Juegos → Matemáticas → Matemáticas financieras → Parejas aparecían títulos de gráficas, calculadora y problemas. Solo una pareja trataba el tema elegido. Después de acertar una pareja, recargar y volver al tablero, el contador bajaba de 1 a 0. En Misión, colocar una pieza errónea devolvía «Prueba otra». En el reto, una respuesta incorrecta no entraba en el repaso.

## Qué comprobar

En `apps/e25/assets/eso-games.js` se conservan las tres claves de resultado, la mejor puntuación anterior y la regla de recompensa. Cada partida guarda sus decisiones por tema y modalidad en `gameDrafts`. El catálogo ofrece Retomar. Si cambia el contenido del tablero, los índices anteriores se descartan al iniciar la partida para evitar corregir otra pregunta. Los resultados terminados se conservan.

Hay cuatro asociaciones por tema. Se ven las dos columnas para comparar conceptos y ejemplos. En Matemáticas se explica el cálculo. Si se eligen 60 € como IVA del 10 % de 80 €, la pista pide dividir entre diez. El acierto asistido conserva el fallo para el repaso. En las misiones se explica la respuesta y se puede reintentar. Los enunciados de Lengua, Inglés y Matemáticas incluyen los datos necesarios aunque se lean fuera de la escena. El resultado permite practicar los fallos de esa partida. Los juegos no completan lecciones ni cambian la media de tests.

| Juegos | Entrada | Fallo y reintento o repaso | Acierto y final | Retomar | Teclado y táctil |
| --- | --- | --- | --- | --- | --- |
| Reto rápido | ✔ | ✔ | ✔ | ✔ | ✔ |
| Parejas | ✔ | ✔ | ✔ | ✔ | ✔ |
| Misión | ✔ | ✔ | ✔ | ✔ | ✔ |

- `tests/eso-games-catalog.test.cjs` comprueba las soluciones y las 195 partidas. Se ejercitó el mismo recorrido en Chromium y WebKit a 375 px con guardado simulado. En cada partida se serializó el borrador y se volvió a entrar por el catálogo. Se verifican el fallo, la puntuación y el acceso al repaso.
- `tests/eso-game-save-browser.test.cjs` añade recarga con estado de ensayo y controles táctiles. Las pruebas de escenas de Inglés, Lengua, Matemáticas, Geografía, Historia y Ciencias siguen comprobando las misiones. El arranque nuevo y el acceso Retomar se distinguen expresamente.
- Con una cuenta ficticia, API local y SQLite temporal se hizo una recarga real en cada modalidad de Matemáticas financieras. Chromium a 1366 px con teclado y arrastre y WebKit a 375 px con tacto dieron 75 %, 80 % y 80 %. Se registraron tres recompensas y cero duplicados al repetir. Una segunda pestaña recibió el conflicto 409 esperado y se conservaron el avance de la misión, el repaso y un apunte.
- Las capturas de escritorio y móvil quedan en la carpeta local de evidencias del encargo, con prefijo `juegos-`. No se usaron cuentas reales. Los recursos externos quedan fuera de estas pruebas.

## Siguiente paso

Comprobar con una persona si distingue el importe del IVA del precio final y puede retomar sin ayuda una partida desde Juegos. La publicación de los juegos requiere CI verde y autorización para su revisión.
