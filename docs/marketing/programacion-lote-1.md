# Programación del primer lote (enero y febrero de 2027)

**21-12-2026 · preparado, sin programar.** El paquete [`lote-2027-01-02.json`](../../marketing/piezas/programacion/lote-2027-01-02.json) convierte las 18 piezas aprobadas en **32 envíos**, uno por red. La story de 5 fotogramas cuenta como 5 envíos. Cada envío lleva su archivo, la fecha en horario de Madrid, el texto aprobado y el enlace con el `utm_source` de su red. Programar sigue necesitando tu sí para cada envío.

Para regenerarlo después de cambiar una campaña:

```
node marketing/plantillas-video/paquete.cjs marketing/piezas/programacion/lote-2027-01-02.json docs/marketing/profesor-2027-01.md docs/marketing/eso-2027-02.md docs/marketing/ingles-2027-02.md docs/marketing/diplomator-2027-02.md
```

Avisa si una pieza no está aprobada, si su texto no coincide con la ficha, si la fecha ya ha pasado, si falta un archivo, si la duración del vídeo no cuadra o si dos piezas de la misma app caen el mismo día. El 21-12-2026 no dio ningún aviso. Los vídeos están en `marketing/renders/`, que Git no guarda.

## Qué falta para programar

| Qué falta | Envíos afectados | Opción barata |
| --- | --- | --- |
| Postiz actualizado y con Instagram, Facebook, YouTube y TikTok autorizados | 30 | Tú, desde LA TERRAZA → Conexiones |
| Una **dirección pública** para cada archivo: el panel sube a Postiz con `upload-from-url` | 30 | Decidir dónde alojar los vídeos. Subirlos a educame.tech sería un despliegue y necesita tu sí. |
| LinkedIn no está en Postiz | 2: `tema-del-dia`, `vocabulario-tema` | Publicarlos a mano |

**Títulos de YouTube.** Julian los aprobó el 22-12-2026. Se guardan en el campo `titulos` del paquete:

| Pieza | Título |
| --- | --- |
| `del-tema-al-juego` 9:16 (Shorts) | Del tema al juego en un minuto · Profesor Particular |
| `una-clase` 16:9 | Una clase de inglés con código de sesión, de principio a fin · Profesor Particular |
| `una-clase` 9:16 (Shorts) | Una clase de inglés en 40 segundos · Profesor Particular |
| `ruta-de-hoy` 9:16 (Shorts) | ¿Qué estudio hoy? Tu ruta de inglés B2 · Educame |
| `tema-del-dia` 16:9 | Cómo preparar un tema del oral en voz alta · Diplomator |

**Carruseles y stories.** Desde el 22-12-2026, LA TERRAZA → Publicar tiene el formato **Carrusel (2 a 10 imágenes)**, que admiten Instagram y Facebook, y en Instagram deja elegir **Publicación o Story**. Los dos van solo por Postiz; Buffer y las conexiones directas los rechazan. Cada envío del paquete indica su `formatoPanel`. La story `tres-frases-story` sale como 5 stories seguidas, con un minuto entre cada una.

**TikTok.** El panel envía los vídeos a la bandeja de TikTok como privados (`SELF_ONLY`) y la publicación se termina en la app. `listening-estacion` va marcado como contenido sintético por su voz sintética.

## Comprobación contra la versión publicada

El 21-12-2026 se publicó el repaso y la recuperación de partidas de ESO en `f4bd311`. Las capturas anteriores de ESO pueden diferir de la pantalla de inicio actual. Antes de programar, compara las piezas con la app que sirve la [revisión verificada](https://educame.tech/api/public/release). El 22-12-2026 se comprobó la generación de los 32 envíos con los 35 archivos locales, sin publicar en redes.
