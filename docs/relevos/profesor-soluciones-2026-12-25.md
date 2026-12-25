# Profesor · soluciones de los 61 juegos avanzados

Bloque 6 del [plan de Navidad](../PLAN-NAVIDAD-2026.md). Rama `claude/navidad-2026`, sin desplegar.

## Qué se revisó

Las 87 preguntas de los 61 juegos: enunciado, solución, alternativas y explicación. Claude leyó todas y una prueba rehace aparte los cálculos de los 15 juegos numéricos. No lo ha revisado un docente ni se han contrastado los textos con fuentes externas.

## Qué cambia

| Juego | Problema | Cambio |
| --- | --- | --- |
| La central de los registros | Una noticia o un artículo de divulgación también podían ser «Formal». | Ocho mensajes escritos en cada registro y una explicación de cómo distinguirlos. |
| La ciudad de los sectores | La minería figura en el sector primario o en el secundario según la fuente. | «Cría de ovejas». |
| La redacción de las compuestas | «Es caro, pero útil» solo tiene un verbo, no es una oración compuesta. | «Es caro, pero funciona bien». |
| El álbum de los recuerdos | «El lunes compraré un libro» es correcta y se daba por mala. | Las dos frases dicen «El lunes pasado». |
| La redacción de las interpretaciones | «la profesora que llevaba…» daba a entender que había varias profesoras. | Con coma: «la profesora, que llevaba los prismáticos». |
| El estudio de los tiempos | *since morning* suena poco natural. | *since this morning*. |
| La hemeroteca de las fuentes | La explicación decía que la fuente secundaria interpreta «hechos posteriores». | Se elabora después e interpreta la época estudiada. |
| La biblioteca secreta y La agencia de las oraciones | Rechazaban «nombre», y la primera también «determinante». | Valen «sustantivo» y «nombre», y «artículo» y «determinante». |
| Exploradores de los sentidos | Rechazaba «la vista» y pedía «vista». | Se admite con artículo. |
| El observatorio de los decimales | Rechazaba «50%» sin espacio, «0.5» y «0,50». | Se aceptan. El enunciado muestra el formato. |
| El archivo contemporáneo | La ficha prometía una cronología que el juego no tiene. | Describe lo que se hace. |

Aceptar otra forma de escribir el mismo número vale para todas las tablas y mensajes ocultos, también en las sesiones con código. Las soluciones en pantalla y en PDF separan las respuestas equivalentes con «o» en lugar de «~».

## Datos guardados

No cambian los identificadores, el número de preguntas ni su orden. Las copias que un profesor ya guardó en su biblioteca conservan el texto anterior.

## Comprobaciones

- `tests/profesor-advanced-solutions-browser.test.cjs`, en Chromium a 1366 y 390 px con datos ficticios. Las partidas de esta prueba fallan con la versión anterior.
- `backend/tests/test_teacher_challenge_games.py` y las pruebas de sesiones, generador y PDF.
- `npm test`: solo quedan los 12 fallos de LA TERRAZA de este entorno.
- Los guiones `profesor-math-scenes`, `profesor-social-espanol-scenes` y `profesor-puzzles` ya fallaban aquí y dan el mismo error sin estos cambios. No forman parte de la revisión de GitHub.

## Siguiente paso

Pasar la prueba nueva en WebKit. Conviene que un docente de Lengua lea los mensajes de «La central de los registros».
