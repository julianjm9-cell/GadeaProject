# ESO Adultos · Apuntes y práctica en dos dispositivos

Rama `codex/eso-retomar`, base publicada `14b949f`. Revisar el estado de Operación antes de publicar. No hay migraciones ni cambios de licencia.

## Pérdida de apuntes reproducida y corregida

En un ordenador se modificó sin conexión un apunte de Matemáticas. Al recargar se ofreció recuperar la copia. Antes de aceptarla, se guardó otro texto en el móvil. La comprobación de la copia adoptaba la versión nueva sin cargar sus datos. Pulsar Reintentar sobrescribía la nota del móvil con el texto anterior.

En `2b35468` la consulta mantiene la versión del editor y bloquea escrituras obsoletas. Permite descargar el borrador y recargar la cuenta. Las pruebas de recuperación cubren también ediciones locales mientras se consulta el servidor. Se respeta el botón oculto de edición cuando el apunte está vacío.

## Reto rápido

En `f0de854` se sustituyen cuatro preguntas de reconocimiento del temario por cálculos de temperatura, tiempo, compra y envío. Se conserva el identificador de juego y se mantienen las preguntas de las lecciones vinculadas a evidencias anteriores. En móvil se separó el botón de avance del asistente.

La comprobación posterior de los 65 temas detectó que en los otros 64 retos siempre se acertaba pulsando A. El juego reparte ahora las soluciones entre las tres posiciones y mantiene el vínculo con el texto correcto. La auditoría de las 260 preguntas dio 82 respuestas en A, 90 en B y 88 en C. Coinciden los 256 textos correctos originales y los cuatro cálculos nuevos. El orden se mantiene estable al volver a un tema.

En 44 retos todavía hay una pregunta sobre la primera lección del tema. Es una limitación pedagógica. Antes de rehacer todo el catálogo, observar si el reto de cálculo ayuda a practicar y elegir el siguiente tema según el uso.

| Ensayo | Resultado |
| --- | --- |
| Chromium con teclado, WebKit táctil a 375 px y API local con SQLite | El móvil abrió la nota creada en el ordenador. La edición móvil sobrevivió al conflicto, la recarga y la navegación. |
| Reto con error, aciertos y explicación | 3 de 4 en ordenador y 4 de 4 en móvil. Mejor marca del 100 % y una recompensa. |
| Recarga durante otra partida | Se conservaron la nota y la marca del 75 %. La partida sin terminar empieza de nuevo. |
| Catálogo de retos | En Chromium y WebKit se recorrieron los 65 temas acertando por contenido y repitiendo por separado A, B y C. 520 partidas en conjunto con persistencia simulada. Repetir una letra dio como máximo el 50 %. |
| Pruebas automáticas | Suite general y 12 pruebas específicas de guardado, catálogo, biblioteca y recuperación. Se conserva el orden de las preguntas con claves ya variadas. |

La cuenta y los textos eran ficticios. El ensayo técnico no evalúa el uso real. En la siguiente prueba con una persona adulta, pedirle que anote un ejemplo, juegue y vuelva a buscarlo en otro dispositivo sin indicarle los botones. Anotar dónde pide ayuda. No recoger contraseñas ni datos académicos.
