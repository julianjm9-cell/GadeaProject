# Catálogo de plantillas de vídeo

Seis formatos sirven para cualquier app de Educame. Un séptimo, `marco`, genera un gancho o un cierre suelto para añadirlo a una grabación. Cada pieza parte de un **guion JSON** con las escenas, el texto, las capturas, la duración y la red. `marketing/plantillas-video/generar.cjs` comprueba el guion y lo convierte en vídeo con imágenes y subtítulos. El catálogo que valida el generador está en `marketing/plantillas-video/formatos.json`, y los colores y logotipos por app en `marcas.json`.

```powershell
node marketing/plantillas-video/generar.cjs marketing/plantillas-video/ejemplos/profesor-funcion.json
```

El resultado queda en `marketing/renders/<app>/<campaña>/<id>-<formato>/` (ignorado por Git):

- `escena-NN.png`: un fotograma por escena. También sirve como carrusel.
- `<id>.mp4`: H.264, 30 fps, pista de audio silenciosa o música.
- `<id>.srt`: subtítulos.
- `pieza.json`: enlace con UTM, texto para publicar, qué demuestra y estado `borrador`.

## Reglas comunes

| Tema | Regla |
| --- | --- |
| Contenido | Solo funciones publicadas y comprobadas en la versión que se va a mostrar. Capturas reales con datos ficticios. Nada de «aprueba seguro», «equivale al examen oficial» ni cifras de usuarios sin fuente. |
| Formatos | 9:16 (1080×1920) para Reels, TikTok, Shorts y stories. 4:5 (1080×1350) para el feed de Instagram y Facebook. 1:1 cuando se reutiliza en varias redes. 16:9 (1920×1080) para YouTube y la landing. |
| Márgenes seguros | En 9:16, 210 px arriba y 330 px abajo quedan libres para los botones de la red. El generador ya los respeta. |
| Primer segundo | El gancho va en texto grande y sin logotipo grande. Se tiene que entender sin sonido. |
| Texto en pantalla | Título de 8 palabras como máximo y línea de 14 como máximo. El generador se detiene si el texto no cabe. |
| Subtítulos | Sin voz, el texto en pantalla hace de subtítulo y el `.srt` sale del guion (súbelo en YouTube). Con voz, usa `editor-video` con `subtitulos: true`, que requiere la clave de OpenAI en Conexiones. |
| Cierre de marca | Última escena `cierre`: logotipo de la app, frase de acción, URL corta (`educame.tech/profesor`) y botón con el color de acento. El enlace con UTM va en el texto o en la bio, no en el vídeo. |
| Aviso | Con capturas de ensayo, el pie dice «Ensayo con datos ficticios». Si la pieza usa imagen o voz generada con IA, pon `"hechoConIA": true` y decláralo al publicar. |
| Música | Opcional (`"musica": "ruta.mp3"`, volumen 0,25 por defecto). Solo pistas con licencia de uso comercial. Para TikTok o Reels se puede añadir el sonido de la propia red al publicar. |
| Privacidad | Ni nombres de alumnos, ni menores, ni códigos de sesión activos, ni GADEOS. |

## 1 · Función: gancho, problema, demo, prueba y acción (`funcion`)

El formato principal. Enseña una función concreta resolviendo un problema del público.

| | |
| --- | --- |
| Duración | 20–40 s (recomendado 25 s) |
| Relaciones | 9:16 · 4:5 · 1:1 · 16:9 |
| Escenas | `gancho` 2,5 s (texto) → `problema` 3 s (texto) → `demo` ×1–4, 4 s cada una (captura) → `prueba` 3,5 s (captura del resultado) → `cta` 3,5 s (cierre) |
| Capturas | Una por paso de la función, en móvil (390×844 o 780×1688) para 9:16 y en escritorio (1440×900) para 16:9, más una captura del resultado: nota, progreso o respuesta guardada |
| Ejemplo | `ejemplos/profesor-funcion.json` (24,5 s, comprobado) |

## 2 · Tutorial por pasos (`paso-a-paso`)

Un recorrido completo, numerado. Sirve para YouTube, para la landing y para enseñarlo en un piloto.

| | |
| --- | --- |
| Duración | 25–60 s |
| Relaciones | 9:16 · 16:9 |
| Escenas | `gancho` opcional → `paso` ×N, 4 s cada uno (captura con «Profesor / 01» en la etiqueta) → `cta` |
| Capturas | Todas las pantallas del recorrido, con el mismo tamaño y los mismos datos ficticios |
| Ejemplo | `ejemplos/profesor-paso-a-paso.json`: reproduce el vídeo del piloto de diciembre (39,5 s, comprobado) |

## 3 · Antes y después (`antes-despues`)

Compara la forma habitual de hacer una tarea con la app.

| | |
| --- | --- |
| Duración | 12–25 s |
| Relaciones | 9:16 · 4:5 · 1:1 |
| Escenas | `gancho` 2,5 s → `comparacion` ×1–3, 5 s (a la izquierda, lista «Antes» de 2 a 4 puntos; a la derecha, captura o lista «Con <app>») → `cta` |
| Capturas | Una por comparación, con el resultado ya hecho |
| Ejemplo | `ejemplos/profesor-antes-despues.json` (12 s, 4:5, comprobado) |

## 4 · Reto o quiz (`reto`)

Una pregunta real del contenido de la app. Invita a comentar y demuestra la corrección.

| | |
| --- | --- |
| Duración | 12–35 s |
| Relaciones | 9:16 · 4:5 · 1:1 |
| Escenas | `gancho` 2 s → `pregunta` ×1–3, 6 s (el generador la divide: 60 % con las opciones y 40 % con la solución marcada y su explicación) → `demo` opcional (captura de la app) → `cta` |
| Capturas | Ninguna obligatoria. Las preguntas salen del contenido publicado: ESO (retos de unidad), Inglés (B2/C1/C2), Profesor (juegos públicos) o Diplomator (temas) |
| Ejemplo | `ejemplos/eso-reto.json` (12,5 s, 1:1, comprobado) |

La pregunta, las opciones y la explicación se copian del contenido de la app. No se inventan. Anota en `demuestra` de qué tema sale.

## 5 · Testimonio (`testimonio`)

La opinión de una persona real. Es el formato que más convence y el más delicado.

| | |
| --- | --- |
| Duración | 15–40 s |
| Relaciones | 9:16 · 4:5 · 1:1 |
| Escenas | `cita` 6 s (frase literal, fuente) → `demo` ×0–2 (la función que menciona) → `cta` |
| Requisitos | `"fuente"` y `"permiso": true`. Sin ellos, el generador no genera la pieza. El permiso por escrito se guarda fuera de Git. |
| Con vídeo de la persona | Graba en vertical y pásalo por `editor-video` (`formato: vertical`, `quitarSilencios`, `subtitulos`). Añade al final la tarjeta de cierre (ver «Unir con una grabación») |
| Plantilla | `ejemplos/_plantilla-testimonio.json`. Se rechaza a propósito hasta tener una opinión real |

Las primeras fuentes posibles son el piloto docente de Profesor (`docs/PILOTO-PROFESOR.md`) y la sesión pendiente con una persona adulta en ESO.

## 6 · Carrusel o story de imágenes (`carrusel`)

Las mismas tarjetas, sin vídeo. Sirve para un carrusel 4:5 o 1:1, o para 3–5 stories 9:16.

| | |
| --- | --- |
| Escenas | `gancho` → `demo` ×1–8 → `cta` |
| Salida | Solo `escena-NN.png` y `pieza.json` (`--solo-imagenes` aplicado a cualquier guion hace lo mismo) |

## Cómo se genera con las herramientas existentes

| Necesidad | Herramienta | Estado hoy |
| --- | --- | --- |
| Pieza a partir de capturas (todos los formatos) | `generar.cjs`: tarjetas HTML con Playwright y montaje con ffmpeg | **Funciona**: probado en esta entrega con 9:16, 4:5, 1:1 y 16:9 |
| Recortar una grabación de pantalla o de cámara (silencios, vertical, duración, subtítulos) | Skill `editor-video`: LA TERRAZA → Vídeo → Editor de vídeo, o `/api/editor-video` | **Funciona** sin subtítulos: falta la clave de OpenAI en Conexiones |
| Clips generados por IA (fondos, escenas sin captura) | LA TERRAZA → Vídeo → Crear vídeo (Runway) | Sin configurar. Cada clip gasta créditos. Decláralo como IA |
| Animación más rica: transiciones, zoom sobre la captura, texto animado | Skill `remotion-educame` | **Remotion no está instalado.** El guion JSON ya tiene la forma de las *props* de una composición, así que se puede pasar a Remotion sin reescribir guiones. Antes, revisa su licencia para empresas |
| Programar y publicar | Skill `campana-app`: LA TERRAZA → Publicar → Postiz | Postiz instalado **sin redes autorizadas** (v2.26.1 desde el 22-12-2026; hay versiones de seguridad posteriores (v2.30.1)) |

### Unir con una grabación

Si la demo es una grabación de pantalla (`editor-video`), genera el gancho y el cierre como dos guiones de formato `marco` (una escena cada uno). Después únelos con la grabación:

```powershell
node marketing/plantillas-video/generar.cjs gancho.json
node marketing/plantillas-video/generar.cjs cierre.json
ffmpeg -i gancho.mp4 -i grabacion-editada.mp4 -i cierre.mp4 -filter_complex "[0:v][0:a][1:v][1:a][2:v][2:a]concat=n=3:v=1:a=1[v][a]" -map "[v]" -map "[a]" -c:v libx264 -crf 20 -c:a aac final.mp4
```

Las tres partes deben medir lo mismo y llevar pista de audio (el generador añade una silenciosa). Para 9:16, usa `formato: vertical-fondo` en el editor. La receta se probó con un MP4 de 24,5 s y salieron 30,6 s.

### Del render a Postiz

`Publicar` envía a Postiz una **URL pública** del archivo (`upload-from-url`). Un MP4 de `marketing/renders/` todavía no tiene una. Hay dos opciones baratas:

1. Subir el MP4 a la biblioteca de medios de Postiz (`https://srv1966580.hstgr.cloud`) y programarlo allí.
2. Encargar un botón «Subir archivo» en Publicar que lo mande a Postiz por su API. Es un encargo aparte.

Programar o publicar sigue pidiendo tu sí para cada pieza y fecha.

## Capturas: cómo conseguirlas

1. Usa `capturar.cjs`, que abre la app con una cuenta de ensayo y datos ficticios, sin servidor ni cuentas reales:

   ```powershell
   node marketing/plantillas-video/capturar.cjs marketing/plantillas-video/capturas/eso.json
   node marketing/plantillas-video/capturar.cjs marketing/plantillas-video/capturas/ingles.json --solo movil-03-mision-acierto
   ```

   Cada receta (`capturas/<app>.json`) lista tomas con sus pasos (`js`, `clic`, `texto`, `escribir`, `esperar`) y guarda PNG de página completa. `--explorar` lista los botones visibles de cada toma, para escribir recetas nuevas. Hay recetas de ESO, Inglés (B2 First) y Diplomator (escritorio). Las de Profesor salieron del ensayo del piloto. El móvil es 390×844 a escala 2 y el escritorio 1366×768.
2. Guárdalas en `marketing/piezas/<app>/capturas/` con el nombre `movil-NN-que-muestra.png` o `escritorio-NN-....png`.
3. Anota en el guion la versión de la app que muestran. Si la app cambia, repite las capturas antes de reutilizar el guion.
4. `"desplazamiento"` (en píxeles de la imagen original) baja la captura hasta la zona que interesa.
5. `"recorte": [x, y, ancho, alto]` (en píxeles de la imagen original) amplía solo esa zona. Úsalo con capturas de escritorio en 16:9, que a tamaño completo no se leen.

## Paquete de programación

`node marketing/plantillas-video/paquete.cjs <salida.json> docs/marketing/<campaña>.md [...]` convierte las campañas aprobadas en un envío por red: archivo, fecha con el desfase de Madrid, texto y enlace con el `utm_source` de esa red. Indica el `formatoPanel` de cada envío (`video`, `image`, `carousel` o `story`), reparte una story de varios fotogramas en stories seguidas, marca lo que el panel no puede enviar y avisa de fechas pasadas, textos distintos de la ficha o duraciones que no cuadran. Los títulos de YouTube y las marcas de contenido sintético se guardan en el propio paquete (`titulos`, `sinteticos`) y se conservan al regenerarlo. Ejemplo: [programación del primer lote](programacion-lote-1.md).
