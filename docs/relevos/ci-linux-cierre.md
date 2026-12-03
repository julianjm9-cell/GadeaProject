# Cierre de CI Linux · fase 2

Identificador: `ci-linux-fase2`. Responsable: Codex. Base: `f817327`.

## Diagnóstico reproducido

El log autenticado de [Actions 47139565750](https://github.com/julianjm9-cell/GadeaProject/actions/runs/47139565750) identifica el bloqueo en `cambridge-missions-browser`, Chromium escritorio. La prueba agotaba sus 180 segundos y dejaba abierto un comando de arrastre y el navegador hasta el límite de 35 minutos del trabajo. Las suites unitarias, de gestión y el trabajo de backend/seguridad de esa ejecución terminaron correctamente.

Se reprodujo con Node 24, Playwright 1.62.1 y sus navegadores Linux en `mcr.microsoft.com/playwright:v1.62.1-noble`, sin datos de producción. En `dragstart`, `choose(index)` modificaba la selección y el transform de la misma pieza que empezaba a arrastrarse. Chromium emitía `dragend` sin `drop`; seleccionar previamente la pieza evitaba el fallo. También ocurría en Chromium con ventana: cambiar el modo headless no lo resolvía.

## Corrección

- El inicio del arrastre solo coloca los identificadores en `DataTransfer`. El destino conserva la validación del juego y la etapa, y selecciona/corrige al soltar. No cambian respuestas ni progreso.
- Las pruebas de misiones conservan el arrastre nativo y la cobertura completa de B2/C1/C2, errores, aciertos, recuperación, teclado y móvil en Chromium y WebKit. Registran la limpieza con `t.after` para cerrar el navegador también al cancelar una prueba.
- `tests/run-browser.cjs` ejecuta cada archivo en su proceso y conserva su log. Un archivo bloqueado falla y detiene su propio árbol de procesos a los diez minutos; no fuerza una salida correcta, no omite pruebas ni reintenta errores para esconderlos.
- La regresión del ejecutor comprueba éxito, fallo real y proceso atascado en Windows y Linux. El hijo no hereda `NODE_TEST_CONTEXT`: Node podría tratarlo como un proceso de prueba interno y anunciar un éxito falso.
- Actions conserva logs y capturas siete días incluso cuando falla una suite. Se mantienen los tres grupos de suites, Chromium, WebKit y backend/seguridad.

## Evidencia inicial

- Reproducción Linux del arrastre corregido: `DONE solved` sin preseleccionar.
- Archivo completo de misiones en Linux: **5/5**, con Chromium y WebKit, escritorio y móvil; sin cancelaciones ni omisiones.
- Regresión del ejecutor: aprobada en Windows y Linux, incluido el corte del proceso bloqueado.

La ejecución completa de Actions debe estar aprobada antes de dar este bloque por cerrado. La evidencia definitiva y su revisión se añaden tras comprobarla.
