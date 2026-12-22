---
name: campana-app
description: Prepara una campaña de redes para una app de Educame (piezas, textos, destinos, calendario y enlaces medibles) a partir de funciones verificadas, para que el propietario la apruebe y Postiz la programe. Úsala cuando pidan marketing, publicaciones, reels o un calendario de contenido para una app.
---

# Campaña de una app

Carga antes el contexto con `contexto-app` y la ficha de la app en `docs/marketing/apps/`. Sigue el plan de `docs/marketing/plan-general.md`. GADEOS es privado: nunca entra en campañas.

1. **Qué enseñar**: solo funciones publicadas y comprobadas (versión en Hostinger según `/api/despliegue/estado`). Nada de promesas sin evidencia (equivalencia a exámenes oficiales, resultados garantizados).
2. **Piezas**: 3–5 por campaña. Parte de las frases, logos, títulos y cierres de `marketing/marca/<app>/` (ver su README): una frase `propuesto` necesita el sí del propietario. Para cada una: red (Instagram, Facebook, TikTok, YouTube), formato (imagen, vídeo vertical 9:16, texto), texto con llamada a la acción, enlace con `utm_source=<red>&utm_campaign=<app>-<aaaa-mm>` y qué demuestra.
3. **Vídeo**: elige un formato del catálogo `docs/marketing/plantillas-video.md`, crea el borrador con `node marketing/marca/marca.cjs guion <app> <formato> <relación> <id> <app>-<aaaa-mm>`, completa los campos `RELLENAR` y genera la pieza con `node marketing/plantillas-video/generar.cjs <guion.json>` (MP4, SRT y `pieza.json` con el enlace UTM en `marketing/renders/`). Para una grabación real usa `editor-video` o el formato `marco`. Declara como generado con IA lo que lo sea.
4. **Calendario**: fechas y horas propuestas por red, sin solapar piezas de la misma app.
5. **Destinos**: perfiles asignados a esa app en Conexiones → Redes sociales. Si no hay perfiles autorizados, entrega borradores y dilo: no anuncies publicaciones inexistentes.
6. Deja la campaña como borrador en **Publicar** o en `docs/marketing/<app>-<aaaa-mm>.md`. **Programar o publicar requiere el sí del propietario para esas piezas y fechas.**

## Entrega

Tabla pieza → red → fecha → texto → enlace → estado (borrador/aprobada/programada con recibo de Postiz). Tras publicar, anota el resultado consultable (alcance, clics) en Estadísticas.
