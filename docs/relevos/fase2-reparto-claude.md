# Relevo · fase2-reparto-claude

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

