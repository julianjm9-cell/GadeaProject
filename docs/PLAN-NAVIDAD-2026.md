# Plan de Navidad 2026

Preparado el 22/12/2026. Sirve para que las apps mejoren mientras Julian está de vacaciones y para llegar a enero con las campañas listas.

## Lo que decide Julian antes de irse

| # | Decisión | Por qué ahora | Recomendación |
| --- | --- | --- | --- |
| 1 | Sesión diaria · **en la nube desde el 24/12** | [Tarea en la nube](https://claude.ai/code/routines/trig_0184szHM192ZFpLvL4VwZoSk), cada día sobre las 10:00 hasta el 10/01/2027. No necesita el ordenador encendido. La tarea local `educame-plan-navidad` queda en pausa. | Todo va a la rama `claude/navidad-2026`. Julian decide a la vuelta qué pasa a `main`. |
| 2 | ¿Se acepta el aviso de Pillow en la revisión de GitHub? | `GHSA-rr9w-vmjp-9cg9`, publicado el 22/12, no tiene versión corregida y deja en rojo el trabajo `checks`. Con él en rojo no se despliega. | Aceptar solo ese aviso, con fecha de revisión. Afecta a `ImageMath`, que no aparece en nuestro código ni en las bibliotecas revisadas. |
| 3 | ¿Se despliega lo que ya está en `main`? | educame.tech sirve `c7c88f6`. Las imágenes ligeras, el contraste y las tildes de ESO siguen sin publicar. | Sí, con GitHub en verde y él disponible ese día. |
| 4 | ¿Repositorio público o privado? | `GadeaProject` es público: cualquiera puede leer el código y los documentos internos. | Privado. Revisar antes el acceso de Hostinger, porque el servidor descarga de ahí, y los minutos de GitHub Actions. |
| 5 | Alta en Meta | La primera pieza está pensada para el 11/01/2027 y Meta puede pedir verificar el negocio. | Empezarla antes de irse con la [guía de redes](marketing/guia-conectar-redes.md). |

Aplazado por Julian: correo saliente (SMTP). La medición de visitas necesita su decisión de privacidad.

## Reglas para trabajar sin él

- Un bloque por sesión, el primero en estado `pendiente` que no espere una decisión. Al acabar, actualizar su estado y el commit en esta tabla.
- Antes de empezar y de subir: `git fetch origin`, `npm run bitacora` y `git status`. Si Codex está cambiando los mismos archivos, pasar al siguiente bloque.
- No desplegar, publicar ni programar piezas, borrar, crear cuentas, cambiar permisos ni tocar GADEOS. Solo datos ficticios.
- Conservar el progreso guardado. ESO reconoce las respuestas por el texto de la pregunta: probarlo si se cambia un enunciado.
- En la tabla, un bloque está `pendiente`, `a medias` (con lo que falta) o `hecho` (con fecha y commit).
- No subir con pruebas en rojo. Si algo no sale en una sesión, dejarlo sin subir, anotar la causa aquí y seguir con otro bloque.
- Lanzar `npm.cmd test` desde PowerShell. Desde Git Bash falla la prueba del despliegue porque no encuentra `sh.exe`.

## Bloques

| # | Bloque | De dónde sale | Termina cuando | Estado |
| --- | --- | --- | --- | --- |
| 1 | ESO · letra pequeña y botones | 43 textos a 11 px, botón «Biblioteca» de 56×16 px y tarjeta «Empieza por aquí» que pisa las pestañas de Matemáticas en móvil. Revisar también el botón que aparece vacío junto al perfil al abrir la demo sin servidor. | Ningún texto de estudio por debajo de 12 px, botones de 44 px en móvil y sin solapes en Edge y WebKit. | hecho · falta Safari (24/12/2026, commit «Agranda la letra pequeña y los botones de ESO»). Texto de 12 px, controles de 44 px en móvil, «Empieza por aquí» en su sitio en las seis asignaturas y sin botón de avisos vacío. Comprobado en Chromium a 320, 390, 820 y 1280 px con `tests/eso-readability-browser.test.cjs`. Queda pasar esa prueba en WebKit. |
| 2 | Inglés · letra pequeña en juegos | 46 textos a 10–11 px en la ruta de juegos. | Mismo criterio que el bloque 1. | pendiente |
| 3 | Inglés · preguntas B2, C1 y C2 | Falta una revisión de contenido. | Cada pregunta con una sola respuesta válida, explicación y nivel adecuado. Lista de cambios en un relevo. | pendiente |
| 4 | Inglés · volver y seguir | Pendiente en el [plan de Educame](PLAN-EDUCAME.md). | Tras una sesión de audio, al volver propone el siguiente paso. Con prueba de navegador. | pendiente |
| 5 | Profesor · recorrido del piloto en móvil | [Prueba con un docente](PILOTO-PROFESOR.md). La auditoría solo cubrió 4 vistas. | Crear, fallar, corregir, guardar y recuperar una actividad en móvil, en Edge y WebKit. | pendiente |
| 6 | Profesor · soluciones de los juegos avanzados | 61 juegos sin repaso completo de soluciones. | Cada solución comprobada y los errores corregidos con prueba. | pendiente |
| 7 | Diplomator · botones de idioma y tarea completa | Botones EN/FR de 32×30 px y contraste 3,3 en FR. | Botones de 44 px, contraste de 4,5 y una tarea completa con datos ficticios. | pendiente |
| 8 | Páginas públicas · buscadores | `/e25` y `/diplomator` sin dirección canónica, imagen para compartir ni datos estructurados. La portada tiene dos títulos principales. | Etiquetas completas y comprobadas en local. | pendiente |
| 9 | Presentaciones y peso de los juegos | Las páginas de Profesor, ESO e Inglés no se auditaron. Quedan imágenes de juegos de más de 300 KB. | Auditoría en móvil y escritorio sin errores e imágenes aligeradas sin cambio visible. | pendiente |
| 10 | Campañas de marzo en borrador | Enero y febrero ya tienen piezas aprobadas. | Guiones, textos y piezas listos para que Julian los apruebe a la vuelta. Nada programado. | pendiente |

## Hecho antes de las vacaciones

- Imágenes de las apps de 59 MB a 7,3 MB y contraste de ESO corregido (`5e3634a`).
- Tildes y eñes en los temas de ESO, sin perder progreso (`eeadd98`).
- `pypdf` pasa a 7.4.2 por el aviso `GHSA-vxwm-8m4v-3m2w`. Solo lo usan las pruebas.

## A la vuelta

1. Leer la columna de estado y probar en el móvil lo que haya cambiado.
2. Aprobar o corregir los borradores de marzo.
3. Autorizar el despliegue de la revisión elegida, con GitHub en verde.
4. Hacer la prueba de 12 minutos con un docente. Es lo que más ayuda a decidir qué construir en 2027.
