# ESO Adultos · ejercicios de las 45 unidades

## Publicación comprobada de la base

El propietario autorizó explícitamente desplegar `2cf16f1` con copia y verificación. Se integró la [revisión de los retos rápidos](https://github.com/julianjm9-cell/GadeaProject/pull/5) tras pasar la [CI de la propuesta](https://github.com/julianjm9-cell/GadeaProject/actions/runs/49860801076). También pasó la [CI de main](https://github.com/julianjm9-cell/GadeaProject/actions/runs/49863360032).

- Recibo de LA TERRAZA `5f66f6a9-719e-4b9f-aa2c-930197700c03`. Copia verificada en Hostinger bajo `backups/deploy-20261216T174706Z-vfM4ne`. Etiqueta `eso-practica-publicada-2026-12-16-2cf16f1`.
- Coincidieron main, terraza/rediseno, la imagen en ejecución y la revisión verificada. Se contrastó el archivo de juegos publicado con Git y se abrió el acceso desde Chromium y WebKit. Salud HTTP 200.
- El recuento y la huella de cuentas, licencias, estados, documentos y citas coincidieron antes y después. Los recorridos con escritura usaron datos ficticios en local.

## Cambio posterior para las lecciones

En las 45 unidades que preguntaban por el índice se actualizan las ocho preguntas del test y sus cuatro parejas de «Elige y comprueba». Los 360 enunciados son distintos entre sí. Se aprovechan 179 ejercicios de los juegos y se añaden 181, incluida la pareja de potencias y raíces. Las otras 20 unidades y los 65 retos rápidos conservan sus preguntas. No se han reescrito los textos de teoría.

El contenido se reparte entre `apps/e25/assets/eso-games.js` y `eso-lesson-checks.js`. El servidor, la imagen y la comprobación de despliegue incluyen el nuevo archivo. En `apps/e25/index.html` los ejercicios consultan la respuesta previa con la clave y los enunciados de su versión. Un aprobado conserva el derecho a continuar. El repaso es opcional y no hereda aciertos. Los intentos parciales y errores quedan consultables, sin marcar respuestas del nuevo ejercicio. Se mantiene la respuesta escrita anterior.

## Pruebas y recorrido de comprobación

- `node --test tests/eso-lessons.test.cjs tests/eso-games-catalog.test.cjs` comprueba enunciados, alternativas, explicaciones, soluciones, versiones antiguas y las claves de las 20 unidades conservadas. Las pruebas del servidor comprueban que el nuevo recurso se sirve como JavaScript.
- En Chromium y WebKit se recorrieron los 180 mini retos con fallo, reintento y acierto y los 45 tests completos por navegador con guardado simulado. Se compararon los textos y soluciones de la base publicada. En 320 px no se observó desbordamiento horizontal en las preguntas.
- Con API local, SQLite temporal y cuenta ficticia, abrir Proporcionalidad en la versión anterior. Guardar un apunte, resolver la primera lección y dejar la segunda a medias. Cambiar a la nueva versión en el móvil. Se conservó el aprobado, se pudo avanzar y se consultó la respuesta parcial. Se comprobó un error tras recarga, se reintentó y el acierto se vio en el ordenador. Los dos registros antiguos y el apunte siguieron intactos.

El recibo de la base no incluye estos cambios. Para publicar la revisión de lecciones hace falta su propia CI verde y autorización. Después, pedir a una persona adulta que resuelva la pareja de regla de tres y explique el paso de 40 páginas en 5 minutos a 96 en 12. Registrar dónde se detiene, sin datos personales.
