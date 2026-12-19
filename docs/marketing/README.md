# Marketing de Educame

Aquí están el plan, las plantillas y el inventario para producir piezas de redes de forma repetible, con la «máquina churrera». Nada de esta carpeta publica ni programa por sí solo. Cada pieza y fecha necesita el sí del propietario.

| Documento | Para qué |
| --- | --- |
| [Plan general](plan-general.md) | Marca, canales, calendario tipo, UTM y métricas, fases y el flujo de la máquina churrera |
| [Catálogo de plantillas de vídeo](plantillas-video.md) | Los seis formatos (función, paso a paso, antes y después, reto, testimonio y carrusel): duración, escenas, subtítulos, cierre y capturas |
| [Inventario audiovisual](inventario-audiovisual.md) | Qué hay, dónde, formato, duplicados, obsoletos, estructura de carpetas y movimientos pendientes de aprobar |
| Fichas por app | [Profesor](apps/profesor.md) · [ESO Adultos](apps/eso.md) · [Inglés](apps/ingles.md) · [Diplomator](apps/diplomator.md) · [Universidad +25](apps/universidad.md) · [Facturas OCR](apps/facturas.md) · [HazloTú](apps/hazlotu.md) · [GADEOS](apps/gadeos.md) |
| Campañas | `docs/marketing/<app>-<aaaa-mm>.md`, con la plantilla del plan general. Todavía no hay ninguna |

**Código y fuentes:** `marketing/plantillas-video/` (generador, formatos, marcas y ejemplos) y `marketing/piezas/<app>/` (capturas, guiones y piezas aprobadas). Los vídeos generados van a `marketing/renders/`, que Git ignora.

**Skills relacionadas:** `campana-app` (campaña y Postiz), `editor-video` (grabaciones), `remotion-educame` (animación), `analytics` (medición) y `contexto-app` (reglas de cada app).

## Estado de las herramientas (19-12-2026)

| Herramienta | Estado |
| --- | --- |
| `generar.cjs` (Playwright y ffmpeg) | Funciona. Probado con los ejemplos en 9:16, 4:5, 1:1 y 16:9 |
| Editor de vídeo de LA TERRAZA | Funciona. Sin subtítulos hasta añadir la clave de OpenAI |
| Runway (Crear vídeo) | Sin configurar |
| Remotion | Sin instalar |
| Postiz | Instalado, sin redes autorizadas y pendiente de su actualización de seguridad |
| Search Console | Adaptador listo y sin conectar |
| Medición de UTM en las landings | No existe. Hay una propuesta en el plan general |
