# Pendientes de fase 2 en LA TERRAZA

6 de diciembre de 2026 · Codex. Base `7e199a5`.

El propietario pide reunir el informe en una sección nueva para acumular ideas. Se añade `#pendientes`: 25 líneas iniciales organizadas por bloques, consulta completa del informe por desplegables, formulario de alta/edición, búsqueda y estados pendiente/para después/completado. No envía trabajos a la cola.

Los datos se guardan en una operación propia de SQLite. La carga inicial ocurre una sola vez. Las ediciones llevan revisión y un conflicto devuelve 409 para no sobrescribir otra pestaña. No se toca el progreso de las apps ni los encargos existentes.

Pruebas: `educame-pending.test.cjs` comprueba reinicio, no duplicación y conflicto; `educame-pending-browser.test.cjs` recorre alta, edición, completado, filtros, recarga y consulta de herramientas en Chromium escritorio y WebKit móvil. Capturas locales en `tmp/pendientes/`. Añadido al grupo de navegador `gestion`.

Las ideas del informe no se consideran automáticamente autorizadas para ejecutarse. Se preserva el flujo habitual de Encargos y las reglas de despliegue.

## Rediseño de Claude · 6 de diciembre
A petición del propietario, Claude rehace la sección y añade sus propuestas. Datos: cada pendiente lleva tipo (línea, agente, automatización, conector, skill, tarea o decisión, idea), responsable (tú, Codex, Claude, agentes) y prioridad; las listas antiguas se completan al leer sin reescribirse. Se añaden una sola vez 26 entradas de Claude (`claudeExtras`, marca `extras: claude-2026-12-06`): seis agentes, automatizaciones, conectores y tareas del propietario, con lo ya hecho marcado como completado. Un pendiente borrado o editado no se recrea.
Interfaz: avance con porcentaje, cuatro contadores que filtran, «Lo que te toca a ti», pestañas por tipo, filtros por estado y responsable, grupos por área con su progreso, tarjetas con «Hecho», «Para después», «Reabrir» y «Editar», diálogo para añadir o editar y el informe completo al final.
Pruebas: `educame-pending.test.cjs` (2) y `educame-pending-browser.test.cjs` reescritas para el nuevo flujo; Chromium escritorio y WebKit móvil; `npm.cmd test` 251/251. Codex puede seguir ampliando la lista desde el panel o `claudeExtras`.