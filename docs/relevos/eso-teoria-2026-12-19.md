# ESO Adultos · de la explicación al ejercicio

## Base de trabajo

El propietario autorizó `46c2b90` con copia y verificación. [Pasó la CI de main](https://github.com/julianjm9-cell/GadeaProject/actions/runs/49869389721). Se confirmó la sincronización con Hostinger y la conservación de datos mediante el recibo `1c6713e7-9839-487e-b365-833643e75a5c` y la etiqueta `eso-unidades-publicada-2026-12-16-46c2b90`. El recibo solo cubre la base.

## Revisión de teoría

- En `apps/e25/assets/eso-theory.js` se desarrollan 36 lecciones de Geografía, 40 de Historia y Ciudadanía, 40 de Matemáticas y 44 de Ciencias y Tecnología. Cada una tiene su propio objetivo, explicación, ejemplo en tres pasos, ejercicio, solución y tres errores que conviene evitar. El servidor y la imagen incluyen el recurso.
- En `apps/e25/index.html` se sustituyen los párrafos de relleno de 17 lecciones y se concretan los avisos de error de otras 52 de Lengua e Inglés. El orden de las lecciones conserva las claves de notas y avance. Al mostrar tildes en los títulos se sigue reconstruyendo la redacción anterior para los intentos guardados.
- El documento de Word separa los apuntes propios del contenido didáctico y conserva el ejemplo y la solución. La solicitud de apuntes a la IA incorpora el razonamiento y los errores de la lección. La prueba simula el servicio de IA, sin consumo de créditos.

## Comprobaciones

Ejecutar `node tests/audit-eso-content.cjs` y `node --test tests/eso-theory.test.cjs tests/eso-lessons.test.cjs tests/eso-games-catalog.test.cjs`. Se contrastaron las 520 preguntas, las anteriores vinculadas al progreso y los 65 retos con la base. El catálogo se recorrió en Chromium de escritorio y WebKit móvil con guardado simulado para el barrido. Se comprobó el guardado real en la API local con SQLite temporal, datos ficticios y recarga entre dispositivos. No se escribieron datos de alumnos en producción.

La prueba general de la cola de publicación falló en el primer intento. Pasó aislada y al repetir la suite completa, sin modificar la cola ni sus tiempos de espera.

## Prueba pendiente con una persona

En Matemáticas → Matemáticas financieras → Descuentos, pedir que explique una rebaja del 20 % seguida de otra del 10 %. En el ejemplo de 100 € quedan 72 €. Ocultar la solución y probar con 50 €. La respuesta es 36 € y la clave es que el segundo descuento se aplica a 40 €. Observar si la persona puede explicarlo, localizar su apunte y retomarlo al volver. No se ha realizado una validación pedagógica externa.

La publicación de esta revisión de teoría requiere autorización por revisión y CI verde.
