---
name: editor-video
description: Edita un vídeo en bruto del propietario (quitar silencios, formato vertical o cuadrado, duración máxima, volumen, velocidad y subtítulos) con el editor local de LA TERRAZA y ffmpeg. Úsala cuando pidan montar un reel, short o clip a partir de una grabación, o preparar el vídeo de una campaña.
---

# Editor de vídeo

El editor vive en **LA TERRAZA → Vídeo → Editor de vídeo · agente** y trabaja solo en este PC (`.educame-agents/video-editor/`). Si el propietario está en el panel, que suba allí el vídeo y escriba la petición: el plan lo prepara Claude Code (Haiku) o Codex y ffmpeg lo monta.

## Desde una sesión de agente

Con LA TERRAZA abierta en `http://127.0.0.1:4317`:

```powershell
$h = @{ Origin = 'http://127.0.0.1:4317' }
$up = Invoke-RestMethod -Method Post -Headers $h -ContentType 'video/mp4' -InFile '<ruta\video.mp4>' `
  -Uri 'http://127.0.0.1:4317/api/editor-video/subir?nombre=video.mp4'
Invoke-RestMethod -Method Post -Headers $h -ContentType 'application/json' -Uri 'http://127.0.0.1:4317/api/editor-video/editar' `
  -Body (@{ id = $up.id; instruction = '<petición del propietario>' } | ConvertTo-Json)
# Consulta hasta state = listo o error:
(Invoke-RestMethod 'http://127.0.0.1:4317/api/editor-video').jobs | Where-Object id -eq $up.id
# Descarga: http://127.0.0.1:4317/api/editor-video/descargar?id=<id>
```

Sin `instruction`, envía `options` con: `quitarSilencios`, `formato` (`original`, `vertical`, `vertical-fondo`, `cuadrado`, `horizontal`), `duracionMaxima`, `inicio`, `fin`, `velocidad` (0,5–2), `normalizarAudio`, `subtitulos`.

## Criterios

- Reels, TikTok y Shorts: `vertical` si el sujeto está centrado; `vertical-fondo` si hay que ver toda la pantalla (grabaciones de la app).
- Los subtítulos necesitan la clave de OpenAI API en Conexiones (el audio se envía a OpenAI para transcribir). Sin clave, el editor entrega el vídeo sin subtítulos y lo avisa.
- Título y cierre de la marca: usa los PNG de `marketing/marca/<app>/titulos/` y `cierres/`, o crea un título con `node marketing/marca/marca.cjs titulo <app> "<texto>" <png>`. Para mostrarlo los tres primeros segundos: `ffmpeg -i video.mp4 -i titulo.png -filter_complex "overlay=60:260:enable='lt(t,3)'" -c:a copy salida.mp4`.
- Revisa el resultado antes de proponerlo para redes; publicar sigue la skill `campana-app` y requiere el sí del propietario.
- No subas vídeos con datos de alumnos o menores sin permiso.
