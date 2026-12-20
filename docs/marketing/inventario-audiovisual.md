# Inventario audiovisual de Educame

**19-12-2026 · Claude.** Este inventario recoge las imágenes, los vídeos y los audios de `C:\Users\julia\Desktop\BUILD` en la revisión `46c2b90`. Se midieron el tamaño, las dimensiones y la huella SHA-1 de cada archivo para encontrar copias idénticas. Se excluyen las copias de trabajo de los agentes (`.educame-agents/worktrees`, `.claude/worktrees`: 10.700 archivos que repiten el repositorio) y los entornos de Python. Los vídeos de la abuela no están en el repositorio: viven en OneDrive y se tratan al final.

## Resumen

| Dato | Valor |
| --- | --- |
| Archivos de imagen, vídeo y audio analizados | 2.460: 633 en Git (301 MB) y el resto en carpetas ignoradas |
| Piezas de redes terminadas | 11 versiones de un mismo post 4:5 de ESO (obsoletas) y 1 vídeo 9:16 de Profesor (40 s) |
| Stories, reels publicados o plantillas de vídeo previas | Ninguno |
| Capturas reales de app aptas para vídeo | 10 de Profesor en móvil con datos ficticios (copiadas a `marketing/piezas/profesor/capturas/`) y 9 de landing (`assets/landing`) |
| Copias idénticas | 456 grupos con 675 archivos sobrantes, unos 258 MB. Casi todas en `tmp/` |
| Herramientas de vídeo | Editor ffmpeg de LA TERRAZA (funciona, sin subtítulos porque falta la clave de OpenAI), Runway sin configurar, Remotion sin instalar, Postiz sin redes autorizadas |

**Conclusión.** Casi todo el material visual de Educame forma parte de las apps: ilustraciones de juegos, fondos, logotipos y capturas de landing. No existe todavía una biblioteca de piezas para redes. Por eso la nueva estructura empieza casi vacía. El generador de plantillas (`marketing/plantillas-video/`) produce las piezas a partir de las capturas, sin copiar ilustraciones.

## Qué hay y dónde

Formatos: 9:16 (1080×1920), 4:5 (1080×1350), 1:1, 16:9; «móvil» = captura 390×844 o su doble; «ancho» = más de 1,9:1.

### Piezas de marketing y redes

| Qué | Dónde (después de ordenar) | App | Formato | Estado |
| --- | --- | --- | --- | --- |
| 11 versiones del post «Aprueba la ESO para adultos», fondo y dos maquetas | `marketing/piezas/eso/archivo/2026-10-post-4x5/` (antes `marketing/app_landings_demo/assets/promos/`) | ESO | 4:5, 3:2, móvil | **Obsoleto.** Las maquetas no son capturas reales. Prometen «aprueba» y piden acceso por WhatsApp, cuando ahora el registro es gratuito. Incluyen tu teléfono y tu correo personales. La 01 y la 03 tienen el texto cortado. Se conservan como archivo. |
| Vídeo «Profesor Particular · una clase» | `.educame-agents/repair-evidence/reencauzar/output/Profesor-Particular-una-clase.mp4` (fuera de Git) | Profesor | 9:16, 40 s, sin audio | **Vigente** como demo del piloto docente. Se generó con `componer.cjs` (tarjetas HTML y capturas). Ahora `ejemplos/profesor-paso-a-paso.json` lo reproduce con la plantilla común. |
| 10 capturas del recorrido profesor → alumno | Originales en `.educame-agents/repair-evidence/reencauzar/escenas/` (01-juegos… 10-profe, con un duplicado f01…f10). Copia en `marketing/piezas/profesor/capturas/movil-*.png` | Profesor | móvil 780×1688 | **Vigente.** Datos ficticios. La 04 y la 05 muestran el código de sesión del ensayo (`R24E9CGHP9`). Antes de publicarlas, comprueba que ese código está caducado o sustitúyelo. |
| 4 ilustraciones descritas pero inexistentes | `marketing/piezas/ilustraciones-pendientes.md` (antes `marketing/redes/README.md`) | Profesor, ESO | 4:5 | **Pendiente** de producir. |
| Ilustración «profesor diplomático» y `app-preview.svg` | `marketing/piezas/diplomator/ilustraciones/` (antes `marketing/diplomator/assets/`) | Diplomator | 2:3, SVG | Sin uso. Reutilizable como fondo de una pieza. |

### Material de las landings (lo sirve el backend: no mover)

| Qué | Dónde | Formato | Notas |
| --- | --- | --- | --- |
| Capturas de escritorio y móvil por app | `marketing/app_landings_demo/assets/landing/` (`*-dashboard.png`, `*-mobile.png`) | 1,6:1 y móvil | Profesor, Diplomator y Facturas tienen versión móvil útil (390×844). `eso-mobile.png` mide 178×400 y no sirve para vídeo. Fechas de octubre de 2026: **comprueba que coinciden con la versión publicada** antes de usarlas en una pieza. |
| Imágenes principales | `profesor-hero-app-v3/v4`, `cambridge-hero-v1`, `eso-study-desk`, `profesor-clases-apoyo`, `profesor-materiales` | 4:3, 1,6:1, 16:9, 3:2 | Ilustraciones. Hay versiones `-optimized.webp` junto a sus PNG. El backend (`raster_response` en `app_routes.py`) sirve automáticamente el WebP en lugar del PNG cuando el navegador lo admite: **se usan aunque ningún archivo los nombre**. |
| Diagramas de la suite | `flujo-pantallas-suite.png`, `roadmap-suite-terraza*.png`, `simple-flow.svg` | 3:2, 16:9 | Servidos por `/marketing-assets/`. Son internos y no se usan en redes. |
| Logotipos | `assets/brand/` | 1:1, ancho | Ver duplicados. |

### Ilustraciones dentro de las apps (no mover)

| Qué | Dónde | Cantidad | Uso en marketing |
| --- | --- | --- | --- |
| Portadas de juegos de Profesor | `apps/profesor/assets/games/` | 251 · 64,5 MB · 16:9 | Fondo o recurso visual para piezas de reto. La función se demuestra con capturas. |
| Inglés: juegos, estudio y audios de Listening | `apps/cambridge/assets/{games,studio,listening}` | 10 + 23 imágenes, 18 WAV (36 MB) | Los WAV sirven de audio real para un reto de Listening. |
| ESO: escritorio y objetos | `apps/e25/assets/desk/` | 23 · 19 MB · 1:1 | Recompensas del escritorio: buen material para un «antes y después» de Progreso. |
| Fondos de estudio | `backend/app/static/assets/{study-appearance,lighthouse}` | 5 · 16:9 | Fondos de Inglés y ESO. |
| GADEOS | `apps/gadeos/` | 14 | **Privado**: nunca en piezas públicas. |
| LA TERRAZA | `scripts/educame-dashboard/*.webp` | 6 | Interno. |

### Referencias de diseño (no son piezas)

| Qué | Dónde | Estado |
| --- | --- | --- |
| 66 imágenes generadas con IA en octubre de 2026 para interfaces de juegos | `juegos/` (`Interfaces de juegos`, `adultos`, `basicos`, `juegos`, `interfaz final`), 96 MB en Git | Sin referencias en el código, las pruebas ni los documentos. Son bocetos. Propuesta 3. |
| 3 variantes × 21 pantallas de Inglés | `design-previews/ingles-ux/` | Prototipos. No muestran la app actual y no se usan en redes. |
| Diagramas de hoja de ruta y propuestas | `design-previews/*.png`, `docs/prototypes/` | Internos. |

### Material temporal y de pruebas (fuera de Git)

| Qué | Dónde | Tamaño | Estado |
| --- | --- | --- | --- |
| Copia completa del proyecto del 10-11-2026 (código, documentos, pruebas, `apps/` y `marketing/`) | `tmp/hostinger-games-dc68…/` | 1.129 archivos · 207 MB | **Obsoleto.** Sus 1.077 archivos fuera de su `tmp/` están todos en el historial de Git (comparado por huella). Solo sus 52 capturas de pruebas no lo están, y las pruebas las regeneran. No es un repositorio Git ni una copia de trabajo registrada. |
| Capturas de QA de Inglés, misiones, PDF y demás | `tmp/` (resto) | 701 archivos · 355 MB | Salida de unas 30 pruebas de navegador (`tests/*-browser*.cjs` y `tests/check-*.cjs`), que escriben aquí y no leen. El CI sube `tmp/english-missions/` como artefacto. Se regeneran al pasar las pruebas. |
| Capturas de QA antiguas | `tools/*.png` y `tools/ocr-*` | 272 · 54 MB | Salida de pruebas `tests/check-*` de ESO y Diplomator. `tools/` contiene también PortableGit (350 MB) y su instalador (57 MB): no tocar la carpeta entera. |
| 11 carpetas `*-screens` | `.educame-agents/{town-route,section-keys,interactive-route,destination,refugio,companions,chinchon-trip,chinchon-login,chinchon-path,gadeos-v2,chinchon-public}-screens` | 158 capturas · 90 MB | Capturas de pruebas de **GADEOS** y de Gestión (18 y 19-11-2026). Sin referencias en el código, las pruebas ni los documentos. Privadas: no sirven para marketing. |
| Evidencias de reparaciones | `.educame-agents/repair-evidence/` | 90 imágenes · 15 MB | Evidencia de relevos. Conservar. |

## Duplicados

- **Logotipos.** Hay 89 archivos de marca en Git y solo 20 son distintos. `eso-simple.png`, `diplomator-simple.png`, `ingles-simple.png` y `u25-simple.png` aparecen 7 veces cada uno (admin, cuatro apps, backend y landings). Cada copia la sirve una ruta distinta (`/assets/brand/` filtra por nombre en `backend/app/api/app_routes.py`). Esta duplicación es intencionada: **no se mueve**. Unificarla sería un cambio de código independiente.
- **PNG junto a su versión optimizada.** `cambridge-hero-v1.png` y `profesor-hero-app-v4.png` tienen al lado su `-optimized.webp`. No es un duplicado: el backend entrega el WebP a quien lo admite y el PNG al resto. Las pruebas y `deployment_check.py` piden los PNG.
- **Capturas de los ensayos.** `escenas/f01…f10` repiten `01-juegos…10-profe`. Las capturas de GADEOS se repiten entre carpetas `*-screens`.
- **`tmp/hostinger-games`.** Repite el proyecto entero del 10-11-2026 (460 de sus imágenes son idénticas a las actuales).

## Estructura propuesta

```
marketing/
  app_landings_demo/      ← sin cambios: lo copia Docker y lo sirve el backend
  diplomator/, diplomator_public/  ← sin cambios: landing antigua y descargas
  piezas/                 ← NUEVO · fuentes y piezas aprobadas (en Git, ligeras)
    README.md
    ilustraciones-pendientes.md
    <app>/                ← profesor, eso, ingles, diplomator, universidad, facturas, hazlotu
      capturas/           ← capturas reales con datos ficticios: movil-*, escritorio-*
      guiones/            ← guiones JSON de cada campaña (<campaña>/<id>.json)
      post-1x1/  post-4x5/  story-9x16/  ← imágenes aprobadas para publicar
      ilustraciones/      ← arte propio de redes (no de la app)
      archivo/            ← piezas retiradas, con su fecha
  plantillas-video/       ← NUEVO · generar.cjs, formatos.json, marcas.json, ejemplos/
  renders/                ← NUEVO · salida del generador, ignorada por Git (MP4 y PNG pesados)
docs/marketing/           ← plan, catálogo de plantillas, fichas por app y campañas <app>-<aaaa-mm>.md
```

Reglas: en Git van las fuentes (capturas, guiones y piezas fijas aprobadas). Los MP4 se regeneran desde su guion y se guardan en `marketing/renders/`. Para publicarlos se suben a Postiz. Nada de GADEOS entra en `piezas/`.

## Movimientos

### Hechos en esta entrega (sin referencias en código ni pruebas)

Comprobado con `git grep` del nombre del archivo y de la carpeta, de las rutas del backend (`/assets/brand`, `/assets/landing` y `/marketing-assets` usan listas cerradas) y del `COPY` del `Dockerfile`.

| De | A |
| --- | --- |
| `marketing/app_landings_demo/assets/promos/` (14 archivos) | `marketing/piezas/eso/archivo/2026-10-post-4x5/` |
| `marketing/diplomator/assets/profesor-diplomatico.png`, `app-preview.svg` | `marketing/piezas/diplomator/ilustraciones/` |
| `marketing/redes/README.md` | `marketing/piezas/ilustraciones-pendientes.md` (rutas actualizadas) |
| Copia de `.educame-agents/repair-evidence/reencauzar/escenas/01…10` | `marketing/piezas/profesor/capturas/movil-01…10.png` (el original se conserva) |

### Pendientes de tu aprobación

Revisado de nuevo el 20-12-2026. No se ha movido ni borrado nada de esta lista. **No hay disco D:** y el disco C está al 94 % (33 GB libres). Mover dentro de C ordena, pero no libera espacio. Solo lo liberan borrar o llevar los archivos a otro disco o a OneDrive.

| # | Propuesta | Qué se ha comprobado | Efecto |
| --- | --- | --- | --- |
| 1 | **Borrar** `tmp/hostinger-games-dc68…/` | Copia del proyecto del 10-11. Todo su contenido fuera de su `tmp/` está en el historial de Git. Sus 52 capturas se regeneran con las pruebas. Nada la nombra en el código, las pruebas ni los documentos | Libera 207 MB. Se pierde solo una instantánea que Git ya guarda |
| 2 | **Borrar o llevar a OneDrive** las capturas de pruebas de `tmp/`, `tools/` (`*.png` y `ocr-*`) y las 11 carpetas `.educame-agents/*-screens`, **salvo las 15 capturas que citan los documentos** (`docs/eso-lavado-visual-escritorio.md`, `eso-progreso-integracion.md`, `eso-registro-gratuito.md`, `ingles-renovacion-visual-2026-11-08.md` y `profesor-advanced-games-usability-audit.md`) | Las pruebas escriben en esas carpetas y no leen de ellas. El CI crea las suyas en su máquina. Las `*-screens` no tienen ninguna referencia | Libera unos 480 MB. Las capturas citadas se conservan y las demás se regeneran al pasar las pruebas |
| 3 | **Mover** `juegos/` (65 bocetos en Git) a `design-previews/juegos-conceptos-2026-10/` | Ninguna referencia en el código, las pruebas ni los documentos | Ordena 96 MB, pero no libera espacio. Codex trabaja en juegos: conviene avisarle en la bitácora |
| 4 | Unificar los logotipos en una sola carpeta servida | `app_routes.py`, `apps/*/index.html`, `admin/`, `login.html` y pruebas de acceso | Encargo de código aparte. No compensa ahora |

Retirada: la antigua propuesta de quitar `profesor-hero-app-v4-optimized.webp`. El backend la usa automáticamente en lugar del PNG.

## Vídeos de la abuela

**LA TERRAZA → Vídeos de la abuela** (`scripts/educame-dashboard/abuela.mjs` y `scripts/abuela/abuela.py`) gestiona un archivo familiar que vive en `OneDrive\imagenes_extraidas\4. ABUELAJOSE\VIDEOS ABUELA BRUTO`. Trabaja con temas, clips, transcripciones, cortes, versión «solo la abuela» y resumen. No es material de Educame y no se ha tocado. Para marketing se puede reutilizar su método: transcripción por fragmentos, búsqueda en lo que se dice y cortes por marca de tiempo. Encaja en el formato **testimonio** cuando haya grabaciones reales de usuarios con permiso.
