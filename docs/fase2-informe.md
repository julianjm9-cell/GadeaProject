# LA TERRAZA · Informe de la fase 2

> **Informe inicial conservado.** El estado consolidado vigente está en [FASE2-CHECKPOINT.md](FASE2-CHECKPOINT.md). Después de redactar este texto se cerraron CI y despliegue, se verificaron conexiones y se detectó una actualización de seguridad de Postiz. Los pendientes y recomendaciones de abajo reflejan aquel momento; no se deben relanzar sin contrastarlos con el checkpoint común.

> **Revisión conjunta del 6 de diciembre:** [inventario y herramientas de fase 2](FASE2-INVENTARIO-Y-HERRAMIENTAS-2026-12-06.md). Reúne las notas y enlaces del propietario, contrasta herramientas oficiales y distingue plugins instalados de capacidades realmente disponibles en la cola.

Fecha: 4 de diciembre de 2026. Autor: Claude, revisando el repositorio, el panel local, el trabajo de Codex y fuentes públicas. Complementa el [punto de partida](FASE2-PUNTO-PARTIDA.md): aquel recoge lo comprobado; este, lo que queda y lo que se propone. Las propuestas son para que el propietario las apruebe; nada de lo que sigue está instalado salvo que se diga.

## 1. Resumen

La fábrica está lista para la fase 2. Claude y Codex trabajan sobre la misma base (`origin/main` = `ecdf8be`), comparten reglas (`AGENTS.md`), bitácora (`npm run bitacora`) y relevos (`docs/relevos/`), y la colaboración ya se ha probado de verdad: Codex recogió, revisó y corrigió una entrega de Claude el 3 de diciembre. Las pruebas unitarias están en verde (228/228 en Linux según Codex; 227/227 en Windows antes de su último commit) y el CI de Linux tiene diagnóstico y corrección.

Quedan tres cosas que no dependen de los agentes: **desplegar** la corrección de Inglés, **autorizar las redes** y **decidir** cómo se automatizan los agentes. La propuesta de la fase 2 es aprovechar lo que ya existe (siete perfiles de agente, cola, Postiz, Runway, memoria) y añadir tres capas baratas: **skills compartidas** por Claude y Codex, **rutinas programadas** que solo proponen, y **unos pocos conectores** elegidos.

## 2. Estado verificado

| Área | Estado el 4 de diciembre | Evidencia |
| --- | --- | --- |
| Código común | `main` = `terraza/rediseno` = `ecdf8be` en GitHub | `/api/despliegue/estado`, `git log` |
| Producción (Hostinger) | Funciona `f817327`. **Pendiente de desplegar**: corrección del arrastre en los juegos de misiones de Inglés (`apps/cambridge/assets/studio/games.js`, `index.html`) | Chip de la cabecera «Hostinger · sin verificar» = versión distinta, no error |
| CI en Linux | Corregido y aprobado por partes (estudio, unitarias, backend, gestión 2/2 en Linux y Windows). Falta una ejecución completa en verde en Actions sobre `ecdf8be` | [relevo ci-linux](relevos/ci-linux-cierre.md) |
| Redes | Postiz propio instalado (`srv1966580.hstgr.cloud`), conexiones directas y Buffer para perfiles antiguos. Ninguna red autorizada aún | [redes por app](redes-por-app.md) |
| Agentes | Codex local y Claude Code (suscripción) en Encargos, reparto automático, recibos y recuperación | Encargos, Conexiones |
| Consumo | Cabecera: % de Codex; tokens de hoy/7 días de todas las sesiones de Claude | `claude-logs.mjs`, `codex-usage.mjs` |
| Orden del repo | Limpias 43 copias de trabajo y 24 ramas integradas. Respaldo de parches en `.educame-agents/respaldo-copias-2026-12-03/` | `git worktree list` |

## 3. Pendientes de la fase 1, del traspaso y de Codex

| # | Pendiente | Quién | Bloquea la fase 2 |
| --- | --- | --- | --- |
| 1 | Desplegar `ecdf8be` en Hostinger (solo cambia Inglés en producción) | Propietario confirma; agente ejecuta desde Operación → Hostinger | No |
| 2 | Ejecución completa de Actions en verde y cierre del relevo `ci-linux-fase2` | Codex | No |
| 3 | Apps de desarrollador de Meta (Instagram y Facebook), TikTok y YouTube; secretos en Configuración inicial; autorizar cada perfil; una publicación de prueba aprobada por red | Propietario | Solo el bloque de campañas reales |
| 4 | **Checklist de paridad del rediseño** ([rediseno-paridad.md](rediseno-paridad.md)): las 13 pantallas siguen sin marcar. El rediseño está integrado, pero nadie ha dejado constancia de que cada función siga accesible | Claude (Playwright, escritorio y móvil) | No, pero es la deuda de la fase 1 más clara |
| 5 | Regla de despliegue para los dos agentes: Codex desplegó `3331780` y `f817327` e instaló Postiz. Si el propietario quiere confirmar cada despliegue, registrarlo en la [guía](guia-desarrollo-educame.md) para que valga para ambos | Propietario decide; un agente lo registra | No |
| 6 | Instalar `gh` (GitHub CLI) en el PC para que Claude lea Actions y PR sin pasar por el panel: `winget install --id GitHub.cli` y `gh auth login` | Propietario | No |
| 7 | Dos copias de sesiones antiguas de Claude (`worktree-polymorphic-bubbling-cake`, `worktree-vivid-skipping-prism`), limpias e integradas | Borrar al cerrar esas sesiones | No |
| 8 | Commits antiguos «Sin firmar» en la bitácora | Nada que hacer: la firma rige desde el 3 de diciembre | No |

Revisado y **resuelto**: commit `1f8bf51` en GitHub; chip de Claude en la cabecera; restos de bloqueos en `.git`; indicador de uso de Claude (punto 2 del traspaso); Codex CLI instalado y con sesión (la cabecera muestra su %); Postiz frente a Buffer (punto 3: instalado por Codex); las 12 copias con cambios pendientes (todo estaba ya en `main`).

Aplazado por el propietario y recogido aquí como fase 2: skills y agentes, generación de vídeo y «añadir agente».

## 4. Lo que la fábrica ya tiene

Antes de añadir nada, conviene saber qué existe, para no duplicarlo:

- **Siete perfiles de agente** en la terraza (`agent-profiles.mjs`, editables en Agentes): Mantenimiento, Juegos, Marketing, Adaptación, Revisión, Copiador (analiza webs y redes de referencia) y Codex directo. Cada uno tiene instrucciones de borrador, implementación y equipo.
- **Cola de encargos** con copias Git aisladas, revisión, pruebas, publicación en GitHub, recibos, reintento sin duplicar y «Deshacer última subida».
- **Reparto automático** entre Codex y Claude, con el motivo visible.
- **Memoria por app** exportable en Markdown para los agentes (`/api/memoria/exportar`).
- **Publicación**: Postiz (programar con el PC apagado), conexiones directas y Buffer.
- **Vídeo**: generación de clips con Runway desde la pantalla Vídeo.
- **Operación**: estado de GitHub, Hostinger y administración; despliegue con confirmación.

La fase 2 no necesita otra plataforma: necesita que estos agentes trabajen con menos intervención y que Claude y Codex compartan las mismas habilidades.

## 5. Propuesta: agentes

### 5.1 Principios

1. **Un rol = un archivo versionado**, legible por Claude y Codex. El perfil de la terraza y la skill dicen lo mismo.
2. **Cada rol tiene límites**: qué archivos puede tocar, qué pruebas pasa y qué entrega. Nada publica en redes ni despliega sin el sí del propietario.
3. **Proponer antes que actuar** en todo lo que sea recurrente: las rutinas abren encargos o borradores; el propietario aprueba.
4. **Pocos y útiles**. Mejor cinco agentes que se usan cada semana que veinte que nadie mira.

### 5.2 Agentes propuestos

| Agente | Base existente | Misión | Puede tocar | Entrega |
| --- | --- | --- | --- | --- |
| **QA de juegos** | Juegos + Revisión | Recorre un pack: entradas, aciertos, errores, final y recuperación, con datos ficticios, en escritorio y móvil (Chromium y WebKit) | `tests/` y, si hay fallo, el juego afectado | Informe con capturas y prueba de regresión |
| **Auditor de app** | Mantenimiento | Una app por semana: rutas, accesibilidad, rendimiento, textos, progreso guardado | Nada; solo abre encargos en la cola | Lista priorizada de encargos con criterio de aceptación |
| **Campañas** | Marketing + Copiador | Por app: borradores, piezas, destinos y calendario; marca `is_ai_generated` cuando corresponda | `marketing/`, borradores de Postiz | Calendario para aprobar; Postiz programa solo lo aprobado |
| **Revisor de entregas** | Revisión | Revisa la diferencia de cada entrega del otro agente antes de integrar | Comentarios y relevos | Visto bueno o lista de cambios |
| **Guardián de producción** | — (nuevo) | Comprueba salud del VPS, copias, certificados y que Hostinger = `main` verificado | Nada | Aviso en la cabecera y en la bitácora; nunca despliega |
| **Paridad de la terraza** | — (puntual) | Cierra el pendiente 4: recorre las 13 pantallas y marca la checklist | `tests/`, `docs/rediseno-paridad.md` | Checklist marcada con evidencia |

El «añadir agente» que quedó aplazado encaja aquí: un botón en Agentes que cree el perfil **y** su skill a partir de una plantilla (misión, archivos, pruebas, entrega).

### 5.3 Skills compartidas por Claude y Codex

Los dos usan el mismo formato: una carpeta con `SKILL.md` y cabecera `name` / `description` («úsala cuando…»). Codex las busca en `.agents/skills/` del repositorio; Claude Code, en `.claude/skills/`. Propuesta de bajo coste:

- Fuente única en `.agents/skills/<nombre>/SKILL.md`.
- Un script `npm run skills` que copie esas carpetas a `.claude/skills/` (y una prueba que falle si difieren).
- Primeras skills: `qa-juegos`, `auditoria-app`, `campana-app`, `relevo` (crear y cerrar `docs/relevos/<id>.md`), `despliegue-hostinger` (preparar, pedir confirmación, comprobar recibo).

Skills externas que merece la pena mirar, **probándolas antes**:

- [anthropics/skills](https://github.com/anthropics/skills): documentos (docx, pdf, pptx, xlsx) y guía de marca. Útiles para materiales de las apps y dossieres.
- Colecciones comunitarias de SEO y marketing ([dev-gtm-claude-skills](https://github.com/infrasity-labs/dev-gtm-claude-skills), [rampstackco/claude-skills](https://raw.githubusercontent.com/rampstackco/claude-skills/main/README.md)): como referencia para escribir las nuestras, no para instalarlas enteras. Varias asumen herramientas de pago (Ahrefs).

## 6. Propuesta: automatizaciones

| Rutina | Frecuencia | Dónde | Qué hace | Qué no hace |
| --- | --- | --- | --- | --- |
| Pruebas nocturnas | Diaria | GitHub Actions (ya existe el workflow) | Ejecuta unitarias, navegador y backend; deja el resultado en la bitácora | No corrige solo |
| Revisión de PR | En cada PR | Rutina de Claude en la nube o `@codex` en GitHub | Revisa la entrega del otro agente | No fusiona |
| Auditoría semanal | Semanal, una app distinta | Rutina de Claude en la nube | Abre encargos priorizados | No implementa sin aprobación |
| Propuesta de campaña | Semanal | Cola de la terraza (Campañas) | Borradores y calendario | No programa nada sin aprobación |
| Guardián de producción | Diaria | Rutina en la nube con el conector de Hostinger | Salud, copias, versión | No despliega |

Opciones para programar:

- **Rutinas de Claude Code** ([routines](https://code.claude.com/docs/en/routines)): corren en la nube de Anthropic con el PC apagado, con un repositorio y conectores; se disparan por horario, API o eventos de GitHub (requiere la app de Claude en GitHub). Entran en el plan de suscripción y están en vista previa.
- **Automatizaciones de Codex** ([automations](https://developers.openai.com/codex/app/automations)): recurrentes y con bandeja de resultados, pero funcionan mejor con el ordenador encendido y Codex abierto; OpenAI recomienda permisos de escritura limitados al espacio de trabajo, no acceso total.
- **La cola de la terraza**: ya existe y conserva recibos, pero depende de que el PC y el panel estén encendidos.

Recomendación: lo que debe ocurrir con el PC apagado (pruebas, guardián, auditoría) va a GitHub Actions o a rutinas en la nube; lo que necesita el contexto local (implementar, campañas con borradores) sigue en la cola.

## 7. Propuesta: conectores (MCP)

Regla: añadir un conector solo cuando resuelva un límite concreto. Cada uno ocupa contexto y es una puerta más.

| Prioridad | Conector | Para qué | Coste y notas |
| --- | --- | --- | --- |
| Alta | **Hostinger** ([api-mcp-server](https://github.com/hostinger/api-mcp-server), remoto en `mcp.hostinger.com`) | Guardián de producción: estado del VPS, copias, DNS | Gratuito con token de hPanel. Ya disponible en la sesión de Claude. Usar token de solo lectura si Hostinger lo permite; puede comprar y borrar recursos |
| Alta | **Postiz** ([MCP](https://docs.postiz.com/mcp/introduction.md)) | Que Campañas cree borradores y programe en el Postiz propio | Gratuito al ser autoalojado: se apunta al backend propio con la clave de Settings → Developers → Public API |
| Alta | **GitHub** (`gh` o el MCP oficial) | Leer Actions, PR y comentarios; revisión cruzada | Gratuito. Limitar permisos del token |
| Media | **Playwright** | QA de juegos y paridad: explorar la app y convertir lo que hace en pruebas | Gratuito; ya se usa Playwright en las pruebas |
| Media | **Sentry** ([sentry-mcp](https://github.com/getsentry/sentry-mcp)) | Ver errores reales de producción (FastAPI y apps) | Servidor gratuito; requiere cuenta de Sentry y su SDK en el backend. Decidir antes si compensa |
| Baja | **Search Console / GA4** (comunitarios, p. ej. [search-console-mcp](https://mcpservers.org/servers/saurabhsharma2u/search-console-mcp)) | SEO de landings | No hay servidor oficial de Google; revisar mantenimiento y empezar en solo lectura |
| Baja | **Context7** o similar | Documentación actualizada de librerías | Útil solo si los agentes fallan con versiones de librerías |

No se recomienda instalar catálogos enteros de plugins: consumen contexto y añaden riesgo sin un uso concreto.

## 8. Vídeo y redes

- **Vídeo**: la terraza ya integra Runway. La API de Sora se retiró en septiembre de 2026, así que no es opción para algo nuevo. Si Runway se queda corto, la alternativa principal es Veo 3.1 de Google (precio por segundo y por intento; compararlo por **clip utilizable**, contando reintentos). Recomendación: mantener Runway y medir coste por clip aprobado antes de añadir otro proveedor.
- **Meta**: publicar en Instagram para cuentas reales exige App Review y verificación del negocio, probar antes cada caso de uso con al menos una llamada correcta, y que el vídeo o la imagen esté en una URL pública en el momento de publicar. Existe el parámetro `is_ai_generated` para declarar contenido generado con IA; conviene que Campañas lo marque siempre que proceda. Meta recomienda poner la interfaz en inglés al grabar el vídeo de revisión.
- **TikTok y YouTube**: mantener el envío a bandeja de TikTok (el propietario termina la publicación) y la visibilidad elegida por formulario en YouTube, como ya está.

## 9. Orden propuesto

1. **Hoy, sin esperar a nadie**: desplegar `ecdf8be` (con confirmación), que Codex cierre el CI, instalar `gh` y empezar el registro de las apps de desarrollador (Meta tarda más).
2. **Semana 1**: skills compartidas (`.agents/skills` + sincronización) y los agentes QA de juegos y Paridad; cerrar la checklist del rediseño.
3. **Semana 2**: Auditor de app y Revisor de entregas; pruebas nocturnas con resultado en la bitácora; conectores de GitHub y Playwright.
4. **Semana 3**: Campañas con el MCP de Postiz en borrador, primera campaña de una app con datos reales cuando haya perfiles autorizados.
5. **Semana 4**: Guardián de producción con el conector de Hostinger; botón «añadir agente»; decidir Sentry y vídeo según lo medido.

Reparto para no pisarse: Claude toma skills, QA, Paridad y Auditor; Codex toma CI, Campañas/Postiz y el botón «añadir agente», que tocan su código. Cada bloque abre su relevo en `docs/relevos/`.

## 10. Decisiones del propietario

1. ¿Despliegue con confirmación también para Codex? (afecta a la regla de la guía)
2. ¿Aprobar los seis agentes de 5.2, o empezar por menos?
3. ¿Rutinas en la nube de Claude (PC apagado) además de la cola local?
4. ¿Qué conectores de prioridad alta activar ya?
5. ¿Qué app va primero para la auditoría y la primera campaña?

## Fuentes

[Claude Code: extensiones](https://code.claude.com/docs/en/features-overview.md) · [Rutinas de Claude Code](https://code.claude.com/docs/en/routines) · [Codex: personalización y skills](https://developers.openai.com/codex/concepts/customization) · [Codex: automatizaciones](https://developers.openai.com/codex/app/automations) · [Postiz MCP](https://docs.postiz.com/mcp/introduction.md) · [Hostinger API MCP](https://www.hostinger.com/support/11079316-hostinger-api-mcp-server/) · [Sentry MCP](https://github.com/getsentry/sentry-mcp) · [Instagram: App Review](https://developers.facebook.com/docs/instagram-platform/app-review) · [Instagram: publicación](https://developers.facebook.com/docs/instagram-platform/content-publishing/) · [anthropics/skills](https://github.com/anthropics/skills) · [Mejores servidores MCP 2026 (Builder.io)](https://www.builder.io/blog/best-mcp-servers-2026) · [Precios de vídeo por IA](https://invideo.io/blog/ai-video-model-pricing)
