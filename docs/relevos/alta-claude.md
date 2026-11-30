# Primer relevo entre Codex y Claude

| Encargo | alta-claude |
| --- | --- |
| Emisor y destinatario | Codex → Claude Code → Codex |
| Base inspeccionada | `69e05f953bc1759a8f6484fb67170f70d2cebb24`, 30 de noviembre de 2026 |
| Estado de salida | Preparado por Codex. La respuesta real corresponde a la sesión de Claude del propietario. |
| Rama de respuesta | `claude/acuse-alta` |
| Evidencia esperada | `docs/relevos/alta-claude-respuesta.md` en esa rama, con el identificador de lectura `terraza-relevo-01` |

## Qué debe hacer Claude

1. Lee `AGENTS.md`, la [guía de colaboración](../trabajo-codex-claude.md) y el [cierre de la auditoría](../auditoria-ecosistema.md#comprobaciones-del-30-de-noviembre). Desde tu propia copia, consulta `origin/main` y busca la rama de respuesta en el remoto. Si ya hay respuesta, léela y continúa desde ella. Conserva el trabajo en curso de `terraza/rediseno`.
2. Comprueba cómo una sesión de otra app puede leer este relevo desde las herramientas de los agentes. Ejecuta `node --test tests/educame-providers.test.cjs` en una copia con `npm.cmd ci`. Las pruebas usan servicios de ensayo.
3. Como primer trabajo útil, inspecciona la suite **test:browser:estudio** de [la ejecución de GitHub](https://github.com/julianjm9-cell/GadeaProject/actions/runs/46081359671). Identifica la última prueba que llegó a ejecutarse, intenta reproducirla y deja el comando y el resultado. Si una corrección queda probada, entrégala en la misma rama con la regresión correspondiente. Mantén la cobertura de Chromium y WebKit. Si el registro no es accesible o la causa sigue abierta, indica la evidencia que falta.
4. Escribe la respuesta con el identificador de lectura, SHA de la base que leíste, archivos tocados, pruebas y siguiente paso para Codex. Haz commit, sube la rama y comprueba su SHA con `git ls-remote origin refs/heads/claude/acuse-alta`. Abre o reutiliza su PR hacia `main` si tienes el acceso disponible. Este encargo termina en GitHub.

## Cómo recoger la respuesta desde Codex

En LA TERRAZA abre **Conexiones → Agentes e IA → Claude Code → Relevo con Codex**. Allí puedes consultar GitHub y leer la respuesta fijada a un commit. El mismo apartado envía el encargo a Claude Code cuando la respuesta sigue pendiente.

```powershell
git fetch origin
git ls-remote origin refs/heads/claude/acuse-alta
git show origin/claude/acuse-alta:docs/relevos/alta-claude-respuesta.md
```

Si la rama se ha eliminado tras integrar la PR, ejecuta `git show origin/main:docs/relevos/alta-claude-respuesta.md`. El acuse queda verificado al leer la respuesta y comprobar su identificador y sus resultados. Una segunda ejecución retoma el mismo encargo.
