# ESO Adultos · exámenes y simulacros

## Punto de partida

La teoría de `e1cac7e` se publicó con autorización, copia y verificación. [CI de main](https://github.com/julianjm9-cell/GadeaProject/actions/runs/50503596755), recibo `6ff767c6-7df0-4c74-af95-07858669cb66` y etiqueta `eso-teoria-publicada-2026-12-19-e1cac7e`. La revisión de exámenes parte de `0ae88c8`, que incluye además los cambios de marketing ya integrados.

## Recorrido del alumno

- En `apps/e25/index.html`, Practicar y Simulacro comparten una colección de 65 tareas originales con guía de respuesta. En 20 minutos se proponen dos tareas del ámbito elegido o una de cada ámbito. En 75 minutos se preparan seis tareas. Se alternan materias y se evitan los temas del intento inmediatamente anterior.
- Hay un modelo propio de 120 minutos por ámbito. La [convocatoria andaluza de 2026](https://www.juntadeandalucia.es/boja/2026/19/38) sirve de referencia para bloques, puntos y extensión. Comunicación trabaja inglés. Las guías admiten otras respuestas razonadas. El alumno puede leer por apartados, consultar la solución sin IA o editar el enunciado. Si lo modifica se retiran la guía y la matriz originales.
- Los tests de repaso usan las 520 preguntas de las unidades. Cada fallo se vincula a su materia. Historial permite consultar las respuestas y sus explicaciones tras recargar, con el contenido de ese intento. Los registros antiguos sin copia siguen identificados como tales.
- Una corrección guardada se conserva al editar el texto, también al insertar texto leído desde una foto. El envío de recompensas espera a que el servidor guarde el progreso.

## Evidencia

`npm.cmd test` pasó las 294 pruebas. `tests/eso-exam-practice.test.cjs` comprueba la cobertura, los apartados, el reparto de materias, la corrección y el historial. `node tests/audit-eso-content.cjs` distingue las preguntas de las unidades del banco antiguo.

Se ensayó la ruta /eso-adultos en Chromium a 1366 px y WebKit táctil a 375 px con una cuenta ficticia, API local y SQLite temporal. Se comprobó un simulacro científico, guardado y recarga, corrección simulada, conservación de la versión anterior y revisión de un test de 6 aciertos sobre 12. Tras observar un rechazo 422 de la recompensa, se ajustó el orden de guardado y las repeticiones devolvieron 200 en ambos navegadores. No se usaron créditos ni cuentas reales.

## Pendiente

Publicar solo con CI verde y autorización para la revisión de exámenes. En el piloto, pedir que se explique por qué la bajada de 420 a 240 kWh equivale al 42,9 % y por qué los datos no prueban una causa. Comprobar si la persona localiza la guía y recupera su respuesta al volver. Falta validar la experiencia con alumnado real y la valoración del proveedor externo.
