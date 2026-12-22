# Plantillas de vídeo

```powershell
node marketing/plantillas-video/generar.cjs <guion.json> [--solo-imagenes] [--salida <carpeta>]
```

- `formatos.json`: los formatos con su duración, relaciones y orden de escenas. Explicación en [docs/marketing/plantillas-video.md](../../docs/marketing/plantillas-video.md).
- `marcas.json`: colores, logotipo, URL corta y destino de cada app.
- [`../marca/`](../marca/README.md): logos, letra, títulos, cierres y frases de cada app. `marca.cjs guion` crea el borrador de una pieza nueva.
- `ejemplos/`: un guion comprobado por formato. La plantilla de testimonio se rechaza a propósito hasta tener una opinión real con permiso.

Necesita Playwright (`tests/browser-runtime.cjs`, con Edge en Windows o `EDUCAME_BROWSER_CHANNEL`) y ffmpeg en el PATH (o `FFMPEG`). Solo genera archivos locales en estado `borrador`: no publica.

**Campos del guion:** `kit` (`true` usa la letra y los logos de `marketing/marca`), `id`, `app`, `formato`, `relacion` (`9:16`, `4:5`, `1:1`, `16:9`), `red`, `campana` (`<app>-<aaaa-mm>`), `destino`, `aviso`, `demuestra`, `texto_publicacion`, `hechoConIA`, `musica` y `escenas[]`.

**Campos de cada escena:**

- `papel`: el que pida el formato.
- `tipo`: `texto`, `captura`, `antes-despues`, `pregunta`, `cita` o `cierre`.
- `titulo` y `texto`.
- `etiqueta`, `captura` y `desplazamiento` (en píxeles de la imagen).
- `antes[]` y `despues[]`.
- `opciones[]`, `correcta` y `explicacion`.
- `fuente` y `permiso`.
- `segundos`.
