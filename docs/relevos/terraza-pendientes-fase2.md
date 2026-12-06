# Pendientes de fase 2 en LA TERRAZA

6 de diciembre de 2026 · Codex. Base `7e199a5`.

El propietario pide reunir el informe en una sección nueva para acumular ideas. Se añade `#pendientes`: 25 líneas iniciales organizadas por bloques, consulta completa del informe por desplegables, formulario de alta/edición, búsqueda y estados pendiente/para después/completado. No envía trabajos a la cola.

Los datos se guardan en una operación propia de SQLite. La carga inicial ocurre una sola vez. Las ediciones llevan revisión y un conflicto devuelve 409 para no sobrescribir otra pestaña. No se toca el progreso de las apps ni los encargos existentes.

Pruebas: `educame-pending.test.cjs` comprueba reinicio, no duplicación y conflicto; `educame-pending-browser.test.cjs` recorre alta, edición, completado, filtros, recarga y consulta de herramientas en Chromium escritorio y WebKit móvil. Capturas locales en `tmp/pendientes/`. Añadido al grupo de navegador `gestion`.

Las ideas del informe no se consideran automáticamente autorizadas para ejecutarse. Se preserva el flujo habitual de Encargos y las reglas de despliegue.
