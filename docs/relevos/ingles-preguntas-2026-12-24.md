# Inglés · revisión de las preguntas B2, C1 y C2

Bloque 3 del [plan de Navidad](../PLAN-NAVIDAD-2026.md). Rama `claude/navidad-2026`, sin desplegar.

## Qué se leyó

Las 30 lecciones, las 68 etapas de los 19 juegos, los tres Listening breves de nivel y las cuatro partes de Listening B2 con sus transcripciones. Lo revisó Claude leyendo cada pregunta. No lo ha revisado un docente de inglés ni se han escuchado los audios.

## Qué cambia

| Problema | Dónde | Cambio |
| --- | --- | --- |
| La explicación decía «la primera opción» o «la opción central», pero las respuestas salen en otro orden en pantalla. | 7 lecciones y 3 juegos | La explicación nombra el contenido de la respuesta. |
| Podía haber otra respuesta válida. | «El texto incompleto» 3 (*open for everyone*). «La máquina de reformular» 2 y 3. | Pregunta nueva en el primero. La máquina admite también *have no need to bring* y *not simple enough*. |
| Preguntas por debajo de B2. | Lección «Reading con pruebas», «El archivo de pistas» (3), «El texto incompleto» (3), «La sala de edición» 2 y 3 | Preguntas nuevas de nivel B2. |
| Alternativas absurdas que delataban la solución. | «Writing con propósito», dos lecciones de C1, dos de C2 y «La mesa redonda» 1 y 5 | Alternativas verosímiles con un fallo concreto. |
| Gramática de B2 en una lección de C1. | «Concession without a grammar trap» | Pregunta por *Short though the trial was*. |
| La solución no respondía bien al encargo. | «La mesa de investigación» 3 y 5. «El mostrador de viajes» 3. | La cautela se refiere a la encuesta, la evaluación compara con las semanas anteriores y se pregunta si la ruta no tiene escalones. |
| Enunciado o parte del examen imprecisos. | «Synthesize competing accounts», «Laboratorio de pruebas» 2, «Writing con propósito» (parte 2), «Precise academic caution» (Writing, parte 1) | Corregidos. |
| Al recuperar un fallo de «El correo que decide», el sobre llevaba el destinatario de otra etapa. | `games.js` | Conserva el suyo. |
| Listening parte 2 no avisaba de que hace falta el detalle completo. | Presentación de la parte 2 | Pone un ejemplo. Los audios y la corrección no cambian. |

## Progreso guardado

No cambian los identificadores, el número de etapas ni la posición de la respuesta correcta, así que se conservan las lecciones, los juegos terminados y las partidas a medias. Si un fallo antiguo pertenece a una pregunta sustituida, el repaso lo indica como «Tu respuesta a una versión anterior de esta pregunta».

La primera etapa de «La sala de edición» y la lección «Collocations» quedan igual porque aparecen en piezas de campaña de febrero. La lección «Open cloze» también, porque es la muestra de la presentación pública.

## Comprobaciones

- `node --test tests/cambridge-content.test.cjs`: solución señalada, opciones distintas, explicación sin posiciones, palabra clave y respuestas de Listening presentes en la transcripción.
- Las cinco pruebas de navegador de Inglés, en Chromium de escritorio y móvil, con datos ficticios.
- `npm test`: 311 correctas y los 12 fallos de LA TERRAZA que ya daba este entorno.

## Siguiente paso

Pasar las pruebas de navegador en WebKit. Conviene que un docente de inglés lea las preguntas nuevas antes de publicarlas.
