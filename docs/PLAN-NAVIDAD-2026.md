# Plan de Navidad 2026

Preparado el 22/12/2026. Sirve para que las apps mejoren mientras Julian está de vacaciones y para llegar a enero con las campañas listas.

## Lo que decide Julian antes de irse

| # | Decisión | Por qué ahora | Recomendación |
| --- | --- | --- | --- |
| 1 | Tres sesiones diarias · **en la nube desde el 24/12** | [Tarea en la nube](https://claude.ai/code/routines/trig_0184szHM192ZFpLvL4VwZoSk), cada día sobre las 10:00, 15:00 y 20:00 hasta el 10/01/2027. No necesita el ordenador encendido. La tarea local `educame-plan-navidad` queda en pausa. | Todo va a la rama `claude/navidad-2026`. Julian decide a la vuelta qué pasa a `main`. |
| 2 | ¿Se acepta el aviso de Pillow en la revisión de GitHub? | `GHSA-rr9w-vmjp-9cg9`, publicado el 22/12, no tiene versión corregida y deja en rojo el trabajo `checks`. Con él en rojo no se despliega. | Aceptar solo ese aviso, con fecha de revisión. Afecta a `ImageMath`, que no aparece en nuestro código ni en las bibliotecas revisadas. |
| 3 | ¿Se despliega lo que ya está en `main`? | educame.tech sirve `c7c88f6`. Las imágenes ligeras, el contraste y las tildes de ESO siguen sin publicar. | Sí, con GitHub en verde y él disponible ese día. |
| 4 | ¿Repositorio público o privado? | `GadeaProject` es público: cualquiera puede leer el código y los documentos internos. | Privado. Revisar antes el acceso de Hostinger, porque el servidor descarga de ahí, y los minutos de GitHub Actions. |
| 5 | Alta en Meta | La primera pieza está pensada para el 11/01/2027 y Meta puede pedir verificar el negocio. | Empezarla antes de irse con la [guía de redes](marketing/guia-conectar-redes.md). |

Aplazado por Julian: correo saliente (SMTP). La medición de visitas necesita su decisión de privacidad.

## Reglas para trabajar sin él

- Hay tres sesiones al día, a las 10:00, 15:00 y 20:00. Antes de subir, traer los cambios de la rama por si otra sesión ha subido algo.
- Un bloque por sesión, el primero en estado `pendiente` que no espere una decisión. Al acabar, actualizar su estado y el commit en esta tabla.
- Antes de empezar y de subir: `git fetch origin`, `npm run bitacora` y `git status`. Si Codex está cambiando los mismos archivos, pasar al siguiente bloque.
- Universidad +25 y Facturas OCR siguen en pausa: no trabajar en ellas.
- No inventar trabajo para llenar sesiones. Si un bloque ya está bien, anotar cómo se comprobó y marcarlo `hecho`.
- No desplegar, publicar ni programar piezas, borrar, crear cuentas, cambiar permisos ni tocar GADEOS. Solo datos ficticios.
- Conservar el progreso guardado. ESO reconoce las respuestas por el texto de la pregunta: probarlo si se cambia un enunciado.
- En la tabla, un bloque está `pendiente`, `a medias` (con lo que falta) o `hecho` (con fecha y commit).
- No subir con pruebas en rojo. Si algo no sale en una sesión, dejarlo sin subir, anotar la causa aquí y seguir con otro bloque.
- Lanzar `npm.cmd test` desde PowerShell. Desde Git Bash falla la prueba del despliegue porque no encuentra `sh.exe`.

## Bloques

| # | Bloque | De dónde sale | Termina cuando | Estado |
| --- | --- | --- | --- | --- |
| 1 | ESO · letra pequeña y botones | 43 textos a 11 px, botón «Biblioteca» de 56×16 px y tarjeta «Empieza por aquí» que pisa las pestañas de Matemáticas en móvil. Revisar también el botón que aparece vacío junto al perfil al abrir la demo sin servidor. | Ningún texto de estudio por debajo de 12 px, botones de 44 px en móvil y sin solapes en Edge y WebKit. | hecho · falta Safari (24/12/2026, commit «Agranda la letra pequeña y los botones de ESO»). Texto de 12 px, controles de 44 px en móvil, «Empieza por aquí» en su sitio en las seis asignaturas y sin botón de avisos vacío. Comprobado en Chromium a 320, 390, 820 y 1280 px con `tests/eso-readability-browser.test.cjs`. Queda pasar esa prueba en WebKit. |
| 2 | Inglés · letra pequeña en juegos | 46 textos a 10–11 px en la ruta de juegos. | Mismo criterio que el bloque 1. | hecho · falta Safari (24/12/2026, commit «Agranda la letra pequeña y los botones de Inglés»). Texto de 12 px en toda la app y controles de 44 px en móvil en las pantallas principales y en todas las misiones de B2, C1 y C2. Corregidos también el menú cortado y el perfil que se salía a 320 px, y las piezas que temblaban con el ratón en su borde. Comprobado en Chromium a 320, 390, 820 y 1280 px con `tests/cambridge-readability-browser.test.cjs`. La prueba no abre las partes largas de Listening ni una sesión en curso. Queda pasarla en WebKit. |
| 3 | Inglés · preguntas B2, C1 y C2 | Falta una revisión de contenido. | Cada pregunta con una sola respuesta válida, explicación y nivel adecuado. Lista de cambios en un relevo. | hecho · falta Safari (24/12/2026, commit «Corrige y ajusta de nivel las preguntas de Inglés»). Leídas las 30 lecciones, los 19 juegos y los Listening. Corregidas las explicaciones que citaban una opción por su posición, las preguntas con más de una respuesta y las de nivel bajo, sin perder progreso. Lista de cambios en el [relevo](relevos/ingles-preguntas-2026-12-24.md). Comprobado en Chromium. Quedan WebKit y la lectura de un docente de inglés. |
| 4 | Inglés · volver y seguir | Pendiente en el [plan de Educame](PLAN-EDUCAME.md). | Tras una sesión de audio, al volver propone el siguiente paso. Con prueba de navegador. | hecho · falta Safari (24/12/2026, commit «Propone el siguiente paso tras un audio de Inglés»). Inicio y las correcciones de Listening ofrecen continuar un intento en curso con su tiempo, ver la corrección si se acabó, pasar a la práctica siguiente o abrir una lección al terminar todas. Cada nivel tiene su propuesta y no cambia lo guardado. Comprobado en Chromium a 390 y 1280 px con `tests/cambridge-listening-next-browser.test.cjs`, con datos ficticios. Queda pasarla en WebKit. |
| 5 | Profesor · recorrido del piloto en móvil | [Prueba con un docente](PILOTO-PROFESOR.md). La auditoría solo cubrió 4 vistas. | Crear, fallar, corregir, guardar y recuperar una actividad en móvil, en Edge y WebKit. | hecho · falta Safari (25/12/2026, commit «Facilita el recorrido del piloto de Profesor en el móvil»). Crear, fallar, corregir, guardar, recuperar y repetir funciona a 320 y 390 px. Si la página se cierra a medias, Juegos ofrece el borrador también en la demo. Texto de 12 px y controles de 44 px en ese recorrido, avisos que la × ya no tapa y vista previa legible. Comprobado en Chromium con `tests/profesor-pilot-mobile-browser.test.cjs` y datos ficticios. Los juegos con escena conservan su tamaño de botones, porque ajustan su altura a la pantalla. Queda pasar la prueba en WebKit. |
| 6 | Profesor · soluciones de los juegos avanzados | 61 juegos sin repaso completo de soluciones. | Cada solución comprobada y los errores corregidos con prueba. | hecho · falta Safari (25/12/2026, commit «Corrige las soluciones dudosas de los juegos avanzados de Profesor»). Leídas las 87 preguntas de los 61 juegos y rehechos aparte los cálculos. Corregidos siete juegos con contenido dudoso o impreciso y una ficha, y cuatro que rechazaban respuestas válidas como «nombre», «la vista» o «50%». Lista de cambios en el [relevo](relevos/profesor-soluciones-2026-12-25.md). Comprobado en Chromium a 390 y 1366 px con `tests/profesor-advanced-solutions-browser.test.cjs` y datos ficticios. Quedan WebKit y la lectura de un docente. |
| 7 | Diplomator · botones de idioma y tarea completa | Botones EN/FR de 32×30 px y contraste 3,3 en FR. | Botones de 44 px, contraste de 4,5 y una tarea completa con datos ficticios. | hecho · falta Safari (25/12/2026, commit «Facilita la lectura y los botones de Diplomator»). EN y FR miden 44 px en todas las pantallas. Contraste mínimo de 4,5, texto de 12 px y controles de 44 px en móvil en Inicio, Temas, Apuntes, Práctica oral, Historial, Perfil y Configuración. El botón de generar ya no vuelve al español al terminar. La tarea completa va del tema al historial: apuntes, punto propio, cierre a medias, corrección oral, guardado, recarga y petición del PDF, en inglés y francés. Comprobado en Chromium a 320, 390, 820 y 1280 px con `tests/diplomator-task-browser.test.cjs`, con IA y datos ficticios. No se grabó audio. Queda pasarla en WebKit. Historial, Perfil y Configuración siguen en español con la app en inglés o francés: Julian decide si se traducen. |
| 8 | Páginas públicas · buscadores | `/e25` y `/diplomator` sin dirección canónica, imagen para compartir ni datos estructurados. La portada tiene dos títulos principales. | Etiquetas completas y comprobadas en local. | hecho (26/12/2026, commit «Completa las etiquetas para buscadores de las páginas públicas»). La portada, `/e25` y `/diplomator` tienen dirección canónica, textos e imagen propia para compartir y datos estructurados. La portada queda con un solo título principal. ESO y Diplomator entran en el mapa del sitio y salen de él si se ponen privadas. Comprobado en local con `backend/tests/test_public_pages_seo.py`. Las tres páginas se ven idénticas en Chromium a 390 y 1280 px. La vista previa en WhatsApp y redes y la indexación en Google solo se pueden comprobar tras desplegar. |
| 9 | Presentaciones y peso de los juegos | Las páginas de Profesor, ESO e Inglés no se auditaron. Quedan imágenes de juegos de más de 300 KB. | Auditoría en móvil y escritorio sin errores e imágenes aligeradas sin cambio visible. | pendiente |
| 10 | Campañas de marzo en borrador | Enero y febrero ya tienen piezas aprobadas. | Guiones, textos y piezas listos para que Julian los apruebe a la vuelta. Nada programado. | pendiente |
| 11 | ESO · contenido de Matemáticas y Ciencias | Las explicaciones se reescribieron el 19/12 y falta una segunda lectura completa. | Cada cálculo rehecho aparte, cada dato contrastado y los errores corregidos sin perder progreso. Lista de cambios en un relevo. | pendiente |
| 12 | ESO · contenido de Historia y Geografía | Igual que el bloque 11. | Fechas, datos y mapas contrastados con fuentes oficiales, que se citan en el relevo. | pendiente |
| 13 | ESO · contenido de Lengua e Inglés | Igual que el bloque 11. Las tildes ya están corregidas en los temas. | Preguntas con una sola respuesta válida. Se mantienen los errores a propósito de los ejercicios de ortografía. | pendiente |
| 14 | Inglés · movimiento reducido, etiquetas y teclado | `apps/cambridge/index.html` no contempla `prefers-reduced-motion` y tiene unos 6 campos sin etiqueta. | Un ejercicio y una misión completos solo con teclado, con foco visible y sin animaciones si la persona lo pide. | pendiente |
| 15 | Diplomator · movimiento reducido, etiquetas y teclado | Tampoco contempla `prefers-reduced-motion`. | Una sesión completa solo con teclado, con foco visible, en español, inglés y francés. | pendiente |
| 16 | Profesor · generador de actividades sin fricción | El [piloto](PILOTO-PROFESOR.md) mide si alguien prepara una actividad en 5 minutos. | Contar pasos y dudas del recorrido en la demo y corregir los tropiezos claros, sin cambiar reglas, planes ni permisos. | pendiente |
| 17 | Profesor · solucionario y PDF | Falta un repaso visual de los PDF de cada tipo de actividad. | Un PDF de cada tipo sin cortes ni solapes, con solución correcta y contenido ficticio. | pendiente |
| 18 | Profesor e Inglés · tildes en textos visibles | Quedan palabras sin tilde, unas 13 en Profesor y 10 en Inglés. Parte pueden ser claves internas. | Textos visibles corregidos sin tocar claves, identificadores ni datos guardados. | pendiente |
| 19 | Mensajes de error y sin conexión | ESO muestra un aviso largo que ocupa la cabecera cuando no carga el progreso. No se ha comparado con las demás apps. | Profesor, ESO, Inglés y Diplomator explican qué pasó y qué hacer en una frase, con reintento, sin perder lo escrito. | pendiente |
| 20 | Arranque de las apps en un móvil lento | ESO pesa 660 KB de página, Inglés 411 KB y Profesor 365 KB, antes de imágenes. No se ha medido el arranque en un móvil lento. | Medida antes y después con red y procesador limitados. Aplicar solo mejoras con una ganancia clara y sin reescribir la app. | pendiente |
| 21 | Páginas públicas · texto honesto y claro | No se ha comprobado que cada promesa de las presentaciones coincida con la app. | Cada función anunciada comprobada en la app. Corregir lo que no se cumpla y anotar lo que deba decidir Julian. Sin cambiar precios ni condiciones. | pendiente |
| 22 | Informe para la vuelta · siempre el último | Julian necesita decidir sin leer código. Elegirlo solo cuando no quede otro bloque «pendiente» o «a medias». | Una página `docs/INFORME-NAVIDAD-2026.md` con lo que cambió por app, qué probar en el móvil en 15 minutos, qué falta probar en Safari y qué debe decidir. | pendiente |

## Hecho antes de las vacaciones

- Imágenes de las apps de 59 MB a 7,3 MB y contraste de ESO corregido (`5e3634a`).
- Tildes y eñes en los temas de ESO, sin perder progreso (`eeadd98`).
- `pypdf` pasa a 7.4.2 por el aviso `GHSA-vxwm-8m4v-3m2w`. Solo lo usan las pruebas.

## A la vuelta

1. Leer la columna de estado y probar en el móvil lo que haya cambiado.
2. Aprobar o corregir los borradores de marzo.
3. Autorizar el despliegue de la revisión elegida, con GitHub en verde.
4. Hacer la prueba de 12 minutos con un docente. Es lo que más ayuda a decidir qué construir en 2027.
