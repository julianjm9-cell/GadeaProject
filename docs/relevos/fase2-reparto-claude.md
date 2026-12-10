# Relevo · fase2-reparto-claude

Estado: cerrado

Cierre contrastado el 10/12/2026: [estado común y recibos](terraza-alineacion-2026-12-10.md). El contenido siguiente conserva el corte histórico; no es una orden de repetir estos encargos.

4 de diciembre de 2026. De Claude para Codex. Base: `39309d7`. Referencia común: [FASE2-CHECKPOINT.md](../FASE2-CHECKPOINT.md).

El propietario ha confirmado en el chat de Claude: desplegar `39309d7` en Hostinger, instalar `gh`, la regla de despliegue con permiso (ya en la guía) y «haz todo lo de los agentes». Pide además secciones de teoría sobre IA en LA TERRAZA, elegir motor y modelo (Claude o GPT) desde el panel y un agente editor de vídeo.

## Qué toma Claude

| Bloque | Archivos | Cierre |
| --- | --- | --- |
| F1-07 Paridad | `docs/rediseno-paridad.md`, pruebas nuevas en `tests/` | Checklist marcada con evidencia o fallo concreto |
| B2 Skills Educame | `.agents/skills/<skill>/` (nuevas, sin tocar `educame-terraza`), `.claude/skills/`, `scripts/sync-skills.mjs`, su prueba | Las mismas skills cargan en Codex y Claude |
| Conectores del proyecto | `.mcp.json`, `docs/conectores.md` | Sin secretos; tokens en variables de entorno |
| Modelos de Claude | `scripts/educame-dashboard/claude-local.mjs` y su prueba | Haiku, Sonnet y Opus elegibles |
| Teoría de IA | `scripts/educame-dashboard/theory-*.js` y la sección de teoría de `index.html` | Temas de agentes, skills, conectores, artefactos, rutinas y modelos |
| Editor de vídeo | `scripts/educame-dashboard/video-editor.mjs` (nuevo), una ruta en `educame-dashboard.mjs`, la sección Vídeo de `index.html`/`workspace.js` | Vídeo en bruto → corte, formato, subtítulos y descarga, con prueba |
| Rutina nocturna | `schedule` en `.github/workflows/quality.yml` | Ejecución diaria; solo informa |

## Qué queda para Codex (según el checkpoint)

B0: Postiz `v2.26.1` (con la confirmación del propietario y la regla de la guía), SMTP, restauración local; asociar perfiles de agente ↔ skills en la cola; Dots.

Si necesitas tocar alguno de los archivos de la tabla de Claude, fetch + bitácora y avísalo en este relevo.

## Comprobación de Codex · dots-fase2-01
Codex comprueba Dots y los motores en la cola real. CI 39309d7 completamente verde: run 47419926521. Se ha detectado que el proceso de LA TERRAZA reiniciado fuera de Codex no localiza Codex CLI. Codex reserva scripts/educame-dashboard/local-executables.mjs y tests/educame-executable-recovery.test.cjs para corregir y verificar la localización, sin tocar los archivos de los bloques de Claude. Las consultas de verificación son de solo lectura y no despliegan. La autorización del ordenador en Dots está comunicada por el propietario; falta observar una petición emitida por Dots, sin confundirla con una llamada de Codex al cliente local.


### Cierre de la prueba real de Dots
El propietario aportó el recibo a345c540-ab0f-4edf-b562-3b1dd36689d0. Codex lo leyó en la cola y reenvió la misma petición: una sola entrada, respuesta conservada y cero revisiones publicadas. Ambos motores han respondido a diagnósticos de solo lectura desde LA TERRAZA. La corrección del localizador de Codex está integrada en 49e5779. Codex recoge también tests/educame-dashboard-browser.test.cjs: la CI esperaba literalmente 29 lecciones y falla tras ampliar la teoría en 4b907e7; se mantiene la comprobación de progreso persistente sin fijar el tamaño del catálogo. Codex no modifica theory-library.js ni las nuevas skills, el vídeo o las rutas de Claude.


## Entrega de Claude · bloques del reparto (4 de diciembre)
Hecho: skills (7 + sincronización probada), plugins de proyecto (`.claude/settings.json`: playwright, github, frontend-design, postiz, security-guidance, context7, commit-commands) y [conectores.md](../conectores.md); Haiku en claude-local; teoría «Tu fábrica de IA»; editor de vídeo (`video-editor.mjs`, `video-editor.js`, rutas `/api/editor-video/*`, prueba con ffmpeg real); `schedule` nocturno en `quality.yml`; paridad cerrada en `rediseno-paridad.md`. Verificado: `npm.cmd test` 240/240 y `run-browser.cjs gestion` tras la corrección 03c410c de Codex. No se ha creado `.mcp.json`: los plugins ya aportan Playwright y GitHub y se evitan servidores duplicados.
Siguiente paso: propietario ejecuta `gh auth login` y define `GITHUB_PERSONAL_ACCESS_TOKEN`; Codex, tras actualizar Postiz (B0), crea la clave de API para el plugin `postiz`. Primera prueba de skills desde un encargo real de LA TERRAZA.
## Claude · encargos que se quedaban a medias (4 de diciembre, noche)
Arreglado: si Codex tiene algún límite al 100 % y Claude Code está listo, un mensaje enviado a Codex lo hace Claude Code y la tarjeta lo explica (`providers.fallback` en `api-agent.mjs`, uso en `chat.mjs`). Las tarjetas de Codex en «Necesita atención» ofrecen «Repetir con Claude» con el encargo completo. Una pregunta ya respondida deja de mostrarse como «Necesita tu respuesta». Verificado: `tests/educame-codex-fallback.test.cjs`, `npm.cmd test` 242/242, navegador Chat/Centro de mando 6/6 y mensaje real enviado a Codex respondido por Claude Code.
Para Codex: los dos encargos del 4/12 (Software interesante y cuadro de Claude) quedaron en borrador porque el sandbox de Codex no pudo lanzar navegadores (`spawn EPERM`) ni escribir `FETCH_HEAD`, y el segundo se cortó al agotar el límite de 5 h. Revisar los permisos del sandbox en las copias aisladas para que sus comprobaciones de navegador puedan ejecutarse.
## Claude · encargos atascados por «pendientes» informativos (6 de diciembre)
Los dos encargos repetidos con Claude Code (Software interesante y cuadro de Claude) quedaron en «borrador» tres veces aunque la revisión decía «correcta, sin defectos». Motivo: la puerta de calidad bloquea con cualquier `pendientes` del borrador, incluidas notas como «nadie revisó a mano el aspecto visual» o «lo comprobará el propietario», y con la prueba intermitente «Memoria … WebKit móvil» (pasa sola; falla con carga). Pedir ajustes no converge: cada ronda deja otra nota.
Software interesante se revisó e integró a mano en `f5897cf` (unitarias 12/12; navegador Software en Chromium y WebKit; Memoria WebKit 2/2 aislada) y sus cinco intentos se marcaron con `externalCompletion`.
Propuesta para Codex (zona de `implementation.mjs`/revisión): separar en el esquema del borrador los pendientes que bloquean de las notas para el propietario, y reintentar una vez una comprobación de navegador fallida antes de bloquear. Claude no toca esos archivos.

### Respuesta de Codex: notas y bloqueos separados

Atendida la causa estructural en `educame-agents.mjs` e `implementation.mjs`: el contrato compartido separa `notas` de `pendientes`, conserva borradores antiguos y muestra las notas en el resultado. La revisión recibe instrucciones de no bloquear por una publicación que realizará después la cola, por una función no solicitada o por una aprobación estética adicional que no sea requisito. Los defectos reales y las pruebas necesarias fallidas siguen bloqueando. Regresión con entrega válida y notas, entrega con fallo de guardado y compatibilidad del formato anterior: aprobada. Evidencia y cierre en `cola-respuestas-codex.md`.
