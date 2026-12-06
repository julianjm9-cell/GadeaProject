# Conectores, plugins y skills de LA TERRAZA

Actualizado el 4 de diciembre de 2026 (Claude). Qué tiene instalado cada agente, para qué sirve y qué falta que haga el propietario.

**Comprobación de Codex, 6 de diciembre:** los siete plugins de proyecto figuran instalados y habilitados en Claude Code. Eso no garantiza acceso desde un trabajador de LA TERRAZA: los adaptadores CLI delimitan configuración y herramientas. Probar cada capacidad desde la cola antes de darla por disponible. La [selección de herramientas y plan actualizado](FASE2-INVENTARIO-Y-HERRAMIENTAS-2026-12-06.md) recoge esta diferencia y el ensayo propuesto.

## Vocabulario en una línea

- **Skill**: receta escrita (`SKILL.md`) que el agente lee cuando la tarea encaja. No da acceso a nada nuevo.
- **Conector (MCP)**: puerta a un servicio externo (GitHub, Hostinger, Drive…). Da acceso real y suele pedir una clave.
- **Plugin**: paquete que instala de golpe skills, conectores, comandos y avisos.

## Skills (compartidas por Codex y Claude)

La fuente es `.agents/skills/` (Codex). `npm run skills` las copia a `.claude/skills/` (Claude); la prueba `tests/educame-skills.test.cjs` falla si difieren.

| Skill | Para qué |
| --- | --- |
| `educame-terraza` | Coordinar cola y estado desde Dots (Codex) |
| `contexto-app` | Cargar la memoria de una app antes de tocarla |
| `adaptar-app` | Llevar una mejora de una app a otra |
| `qa-juegos` | Probar entradas, aciertos, errores, final y recuperación |
| `ux-paridad` | Comprobar que un rediseño no pierde funciones |
| `campana-app` | Preparar campañas con UTM y aprobación del propietario |
| `cierre-entrega` | Commit firmado, pruebas y regla de despliegue |
| `editor-video` | Montar un vídeo en bruto con el editor local |

## Plugins de Claude Code (proyecto, `.claude/settings.json`)

| Plugin | Qué aporta | ¿Necesita algo? |
| --- | --- | --- |
| `playwright` | Navegador para probar las apps | Nada (usa `npx`) |
| `github` | Issues, PR y CI desde Claude | Variable `GITHUB_PERSONAL_ACCESS_TOKEN` |
| `frontend-design` | Criterio de diseño para interfaces | Nada |
| `postiz` | Programar publicaciones en Postiz | Clave de API de Postiz (después de actualizar Postiz) |
| `security-guidance` | Avisos de seguridad al editar | Nada |
| `context7` | Documentación actual de librerías | Nada |
| `commit-commands` | `/commit`, push y PR | Nada |

Conectores ya conectados en la cuenta de Claude: **Hostinger**, **Google Drive** y **Claude Docs**.

### Token de GitHub (una vez)

1. Ejecuta `gh auth login` (GitHub CLI ya está instalado) y elige *GitHub.com → HTTPS → navegador*.
2. Para el plugin de GitHub: `setx GITHUB_PERSONAL_ACCESS_TOKEN (gh auth token)` y reinicia Claude. No guardes el token en el repositorio.

## Codex

Codex lee los conectores de `%USERPROFILE%\.codex\config.toml`. Para darle el mismo navegador que a Claude:

```toml
[mcp_servers.playwright]
command = "npx"
args = ["@playwright/mcp@latest"]
```

Codex ya usa las skills de `.agents/skills/`; no hace falta copiarlas.

## Reglas

- Ninguna clave va en el repositorio: variables de entorno o Conexiones de LA TERRAZA.
- Publicar en redes, enviar correos o desplegar sigue necesitando el sí del propietario (ver la guía de desarrollo).
- Antes de añadir un conector nuevo, apúntalo aquí con qué hace y qué clave pide.
