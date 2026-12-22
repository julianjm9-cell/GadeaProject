# Marketing de Educame

Aquí están el plan, las plantillas y el inventario para producir piezas de redes de forma repetible, con la «máquina churrera». Nada de esta carpeta publica ni programa por sí solo. Cada pieza y fecha necesita el sí del propietario.

| Documento | Para qué |
| --- | --- |
| [Plan general](plan-general.md) | Marca, canales, calendario tipo, UTM y métricas, fases y el flujo de la máquina churrera |
| [Catálogo de plantillas de vídeo](plantillas-video.md) | Los seis formatos (función, paso a paso, antes y después, reto, testimonio y carrusel): duración, escenas, subtítulos, cierre y capturas |
| [Guía para conectar las redes](guia-conectar-redes.md) | Alta en Meta y Google paso a paso, qué puede retrasarla y por qué TikTok conviene a mano |
| [Inventario audiovisual](inventario-audiovisual.md) | Qué hay, dónde, formato, duplicados, obsoletos, estructura de carpetas y movimientos pendientes de aprobar |
| Fichas por app | [Profesor](apps/profesor.md) · [ESO Adultos](apps/eso.md) · [Inglés](apps/ingles.md) · [Diplomator](apps/diplomator.md) · [Universidad +25](apps/universidad.md) · [Facturas OCR](apps/facturas.md) · [HazloTú](apps/hazlotu.md) · [GADEOS](apps/gadeos.md) |
| Campañas (aprobadas el 21-12-2026, sin programar) | [Profesor 2027-01](profesor-2027-01.md) (8 piezas, **aprobada** el 21-12-2026) · [ESO 2027-02](eso-2027-02.md) (4, **aprobada** el 21-12-2026) · [Inglés 2027-02](ingles-2027-02.md) (4, **aprobada** el 21-12-2026) · [Diplomator 2027-02](diplomator-2027-02.md) (2, **aprobada** el 21-12-2026) · [Programación del primer lote](programacion-lote-1.md) (32 envíos preparados, sin programar) |

**Material de marca por app:** [`marketing/marca/`](../../marketing/marca/README.md) reúne logos, letra, títulos, cierres y frases, y crea el borrador de cada pieza nueva.

**Código y fuentes:** `marketing/plantillas-video/` (generador, `capturar.cjs` con sus recetas, formatos, marcas y ejemplos) y `marketing/piezas/<app>/` (capturas, guiones y piezas aprobadas). Los vídeos generados van a `marketing/renders/`, que Git ignora.

**Skills relacionadas:** `campana-app` (campaña y Postiz), `editor-video` (grabaciones), `remotion-educame` (animación), `analytics` (medición) y `contexto-app` (reglas de cada app).

## Estado de las herramientas (19-12-2026)

| Herramienta | Estado |
| --- | --- |
| `generar.cjs` (Playwright y ffmpeg) | Funciona. Probado con los ejemplos en 9:16, 4:5, 1:1 y 16:9 |
| Editor de vídeo de LA TERRAZA | Funciona. Sin subtítulos hasta añadir la clave de OpenAI |
| Runway (Crear vídeo) | Sin configurar |
| Remotion | Sin instalar |
| Postiz | Instalado, sin redes autorizadas (v2.30.1 desde el 22-12-2026) |
| Search Console | Adaptador listo y sin conectar |
| Medición de UTM en las landings | No existe. Hay una propuesta en el plan general |
