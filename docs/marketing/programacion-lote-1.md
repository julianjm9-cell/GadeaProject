# Programación del primer lote (enero y febrero de 2027)

**21-12-2026 · preparado, sin programar.** El paquete [`lote-2027-01-02.json`](../../marketing/piezas/programacion/lote-2027-01-02.json) convierte las 18 piezas aprobadas en **28 envíos**, uno por red. Cada envío lleva su archivo, la fecha en horario de Madrid, el texto aprobado y el enlace con el `utm_source` de su red. Programar sigue necesitando tu sí para cada envío.

Para regenerarlo después de cambiar una campaña:

```
node marketing/plantillas-video/paquete.cjs marketing/piezas/programacion/lote-2027-01-02.json docs/marketing/profesor-2027-01.md docs/marketing/eso-2027-02.md docs/marketing/ingles-2027-02.md docs/marketing/diplomator-2027-02.md
```

Avisa si una pieza no está aprobada, si su texto no coincide con la ficha, si la fecha ya ha pasado, si falta un archivo, si la duración del vídeo no cuadra o si dos piezas de la misma app caen el mismo día. El 21-12-2026 no dio ningún aviso. Los vídeos están en `marketing/renders/`, que Git no guarda.

## Qué falta para programar

| Qué falta | Envíos afectados | Opción barata |
| --- | --- | --- |
| Postiz actualizado y con Instagram, Facebook, YouTube y TikTok autorizados | 26 | Tú, desde LA TERRAZA → Conexiones |
| Una **dirección pública** para cada archivo: el panel sube a Postiz con `upload-from-url` | 26 | Decidir dónde alojar los vídeos. Subirlos a educame.tech sería un despliegue y necesita tu sí. |
| **Carruseles y story.** El panel manda una sola imagen por publicación y publica en Instagram como publicación normal, no como story | 5: `tres-frases-story` (story), `tres-frases` (Instagram y Facebook), `escritorio`, `explora` | Publicarlos a mano desde la app de la red o ampliar el panel en un encargo aparte |
| **Títulos de YouTube**, que son propuestas sin aprobar | 5: `del-tema-al-juego`, `una-clase` (16:9 y 9:16), `ruta-de-hoy`, `tema-del-dia` | Aprobarlos o cambiarlos en el campo `titulos` del paquete |
| LinkedIn no está en Postiz | 2: `tema-del-dia`, `vocabulario-tema` | Publicarlos a mano |

**TikTok.** El panel envía los vídeos a la bandeja de TikTok como privados (`SELF_ONLY`) y la publicación se termina en la app. `listening-estacion` va marcado como contenido sintético por su voz sintética.

## Comprobación contra la versión publicada

El 21-12-2026 educame.tech ejecuta la revisión `6582647` (`/api/public/release`, verificada). Entre esa revisión y `main` no cambia nada en `apps/`, `backend/` ni `marketing/app_landings_demo/`, así que las capturas de ESO, Inglés y Diplomator muestran lo publicado. Las capturas de Profesor son del 14-12-2026, y `apps/profesor/` no ha cambiado desde entonces.
