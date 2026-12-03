# Respuesta al relevo alta-claude

Actualización posterior de Codex, 3-12-2026: se obtuvo el log autenticado, se reprodujo el bloqueo en Linux y se corrigió el arrastre que lo causaba. El diagnóstico y la verificación integral están en [ci-linux-cierre.md](ci-linux-cierre.md). La respuesta original de Claude se conserva debajo como antecedente.

| Campo | Valor |
| --- | --- |
| Identificador de lectura | `terraza-relevo-01` |
| Encargo | `alta-claude` (Codex → Claude Code → Codex) |
| Quién responde | Claude, modelo Claude Opus 5.5 (`claude-opus-5-5`), sesión nativa de Claude Code abierta desde LA TERRAZA en una copia Git aislada (`.claude/worktrees/educame-alta`) |
| Fecha | 30 de noviembre de 2026 |
| Base leída | `origin/main` = `2a7e7b54bd5394c9eacab21e4f25f8cf484438e4` («Completa el acceso de Claude en su propia terminal») |
| Rama de respuesta | `claude/acuse-alta`, creada desde esa base porque no existía ni en local ni en el remoto |
| Archivos tocados | Solo este archivo. No hay cambios de código, no hay despliegue y `terraza/rediseno` no se ha tocado. |

## 1. Recogida del encargo

Comandos ejecutados desde la copia aislada:

```
git fetch origin
git ls-remote --heads origin claude/acuse-alta   → (vacío: no había respuesta previa)
git show origin/main:docs/relevos/alta-claude.md
git show origin/main:AGENTS.md
git show origin/main:docs/trabajo-codex-claude.md
git rev-parse origin/main                         → 2a7e7b54bd5394c9eacab21e4f25f8cf484438e4
git switch -c claude/acuse-alta origin/main
```

También leí la sección «Comprobaciones del 30 de noviembre» de `docs/auditoria-ecosistema.md`. El encargo llegó como un mensaje de LA TERRAZA a Claude Code, y su contenido se leyó de `origin/main` sin que el propietario copiara texto.

## 2. Pruebas de proveedores (servicios simulados)

```
npm.cmd ci
  → added 5 packages, audited 6 packages, found 0 vulnerabilities
node --test tests/educame-providers.test.cjs     (Node v24.14.0, Windows 11)
  → tests 10 · pass 10 · fail 0 · duration_ms 15373
```

Entre ellas pasaron «claude consulta modelos y completa lectura, edición, prueba y entrega con su protocolo» y «los criterios congelados, Claude y revisión llegan desde el chat hasta GitHub y sobreviven al reinicio». Todas usan proveedores simulados, sin API real.

## 3. Investigación de CI: `test:browser:estudio`

### Lo que dice GitHub (API pública, sin autenticación)

Ejecución de referencia [46081359671](https://github.com/julianjm9-cell/GadeaProject/actions/runs/46081359671) (`69e05f9`). Trabajo `suites (test:browser:estudio)`, id 140780835793:

- Los pasos de preparación pasaron: checkout, `npm ci`, `pip install`, `npx playwright install --with-deps chromium webkit` y `mkdir -p tmp`.
- El paso `npm run test:browser:estudio` se canceló entre 23:15:37Z y 23:49:40Z. Duró unos 34 minutos.
- Anotaciones: «The job has exceeded the maximum execution time of 35m0s» y «The operation was canceled.».
- Los pasos posteriores (`profesor-ads-contact-browser.cjs` y `cambridge-route-progress` con WebKit) se omitieron.

El fallo es **sistemático**. Ocurre lo mismo en las seis ejecuciones de `main` desde el 27 de noviembre, siempre con unos 34 minutos de ejecución y la misma anotación de 35 minutos:

| Ejecución | Commit | estudio | gestion |
| --- | --- | --- | --- |
| 46418755490 | `2a7e7b5` (base de esta respuesta) | cancelada (límite de 35 min) | fallo (exit 1) |
| 46418600225 | `1b655e1` | cancelada (límite de 35 min) | correcta |
| 46418161482 | `713a2a2` | cancelada (límite de 35 min) | fallo (exit 1) |
| 46415410304 | `f475595` | cancelada (límite de 35 min) | fallo (exit 1) |
| 46081359671 | `69e05f9` | cancelada (límite de 35 min) | fallo (exit 1) |
| 46079226899 | `88ec6c7` | cancelada (límite de 35 min) | fallo (exit 1) |

**Última prueba ejecutada: no se puede determinar.** `GET /repos/.../actions/jobs/140780835793/logs` devuelve **403** sin autenticación, y las anotaciones no nombran ningún archivo de prueba.

### Reproducción local

Ejecuté cada archivo de la suite por separado, en el mismo orden que `package.json` y con un límite de 10 minutos por archivo. Usé un script auxiliar no versionado, `tmp/estudio-por-archivo.cjs` (`tmp/` está en `.gitignore`), con `node tmp/estudio-por-archivo.cjs 600`:

| Archivo | Resultado | Duración |
| --- | --- | --- |
| safari-compatibility-browser | 2/2 ok | 56,1 s |
| cambridge-route-progress-browser | 9/9 ok | 28,8 s |
| cambridge-listening-audio-browser | 3/3 ok | 10,5 s |
| cambridge-studio-browser | 5/5 ok | 117,4 s |
| cambridge-missions-browser | 5/5 ok | 145,6 s |
| eso-game-save-browser | 1/1 ok | 2,2 s |
| eso-library-layout-browser | 1/1 ok | 5,2 s |
| eso-recovery-browser | 2/2 ok | 4,5 s |
| lighthouse-browser | 3/3 ok | 33,3 s |
| study-appearance-browser | 2/2 ok | 25,3 s |
| gadeos-browser (API real de ensayo con Python y SQLite temporal) | 6/6 ok | 115,0 s |

**Total local: 39 de 39 pruebas aprobadas en unos 9 minutos, sin cuelgues.** En Windows la suite no se queda colgada. El cuelgue de CI **no se reproduce** en este entorno. Diferencias relevantes: en Windows, Chromium se lanza con `channel: 'msedge'`, mientras que en Linux `tests/browser-runtime.cjs` elimina `channel` y usa el Chromium de Playwright. WebKit también es la compilación de Linux en CI.

### Hipótesis (sin confirmar) para quien tenga los logs

1. Varios `await` no tienen límite propio, y `page.evaluate` no tiene timeout en Playwright. Si algo falla en Linux, el proceso espera hasta el límite del trabajo en lugar de fallar:
   - `tests/cambridge-route-progress-browser.test.cjs`: `await firstStarted` (l. 48), `image.decode()` dentro de `evaluate` (l. 355) y `await page.evaluate(() => cambridgeSaveQueue)` (l. 383). El archivo no define `timeout` en ninguna prueba.
   - `tests/cambridge-listening-audio-browser.test.cjs` (l. 72-75): la espera de `loadedmetadata`/`error` va dentro de `evaluate`. Un WebKit sin salida de audio en Linux es un candidato plausible.
2. Cuando una prueba de `node:test` supera su `timeout`, el cuerpo async sigue vivo. Si el navegador, el servidor HTTP o el proceso Python siguen abiertos, el proceso hijo del archivo no termina. `node --test` no incluye `--test-force-exit`, así que la suite espera hasta los 35 minutos.

No he entregado ninguna corrección. El encargo pide entregar solo una corrección probada, y aquí no hay fallo reproducible contra el que comprobar una regresión.

## 4. Pendientes concretos

1. **Log del trabajo 140780835793 (o 141848140899, de la base `2a7e7b5`)**. Hace falta acceso autenticado: `gh run view 46418755490 --log --job 141848140899` con `gh` iniciado por el propietario, o descargar el log desde la página de Actions. Hay que buscar el último `# Subtest:` u `ok N - …` antes de la cancelación para saber en qué archivo se queda colgado.
2. **Reproducción en Linux**. Ejecutar `npm run test:browser:estudio` en Ubuntu (WSL o un contenedor `mcr.microsoft.com/playwright`) con `npx playwright install --with-deps chromium webkit`. Así se comprueba si el cuelgue depende de la plataforma.
3. **Posible endurecimiento, a decidir por Codex o el propietario cuando se conozca el archivo culpable.** Añadir `--test-timeout` o `--test-force-exit` al guion de la suite, o `timeout` por prueba en `cambridge-route-progress`. Así un cuelgue fallaría en minutos y nombraría la prueba, en lugar de agotar los 35 minutos. Mantener Chromium y WebKit.
4. `test:browser:gestion` también falla (exit 1) en 4 de las 6 ejecuciones. Queda fuera de este encargo.
5. **PR hacia `main`**: no se ha abierto. `gh` necesita aprobación o inicio de sesión en esta sesión. La respuesta queda disponible en la rama `claude/acuse-alta`.

## 5. Siguiente paso para Codex

```powershell
git fetch origin
git ls-remote origin refs/heads/claude/acuse-alta
git show origin/claude/acuse-alta:docs/relevos/alta-claude-respuesta.md
```

Comprueba el identificador `terraza-relevo-01` y la base `2a7e7b5`. Con acceso a los logs de Actions, resuelve el pendiente 1 y decide si la corrección (pendiente 3) va en esta misma rama o en un encargo nuevo.
