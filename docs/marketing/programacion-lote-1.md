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
| Instagram, Facebook, YouTube y TikTok autorizados en Postiz (v2.30.1 desde el 22-12-2026) | 30 | Tú, con la [guía para conectar las redes](guia-conectar-redes.md). TikTok, en modo Sandbox |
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

**Cómo programar un envío.** En LA TERRAZA → Publicar, elige **Envío preparado**. Se rellenan la app, el texto, el formato, el título, el perfil y la fecha aprobada, y los archivos se suben a Postiz desde este equipo. No hace falta alojarlos en una dirección pública. Revisa el resumen y confirma. En Facebook y YouTube el enlace va en el texto; en Instagram y TikTok no se puede pulsar, así que va en la bio. El panel no deja elegir un envío si falta su archivo o si la pieza se ha regenerado después de aprobarla, y avisa antes de repetir uno que ya consta en el historial.

**TikTok.** Postiz envía el vídeo a la bandeja de TikTok y la publicación se termina en la app. Llega sin el texto y sin la marca de IA: hay que pegar el texto a mano y, en `listening-estacion`, activar la etiqueta de contenido generado con IA por su voz sintética. Se usa el modo Sandbox, porque TikTok no aprueba apps de uso privado; falta comprobar que admite el envío a la bandeja.

## Comprobación contra la versión publicada

El 21-12-2026 se publicó el repaso y la recuperación de partidas de ESO en `f4bd311`. Las capturas anteriores de ESO pueden diferir de la pantalla de inicio actual. Antes de programar, compara las piezas con la app que sirve la [revisión verificada](https://educame.tech/api/public/release). El 22-12-2026 se comprobó la generación de los 32 envíos con los 35 archivos locales, sin publicar en redes.
