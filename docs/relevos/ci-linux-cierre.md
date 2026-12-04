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
- Al desbloquear la suite apareció otro fallo antes oculto: la comprobación móvil adicional de WebKit abría el HTML con `file://`, sin los estilos y módulos de las rutas públicas. Ahora utiliza el mismo servidor de ensayo que las misiones, comprueba los controles actuales, teclado, cambio de etapa y el ancho completo. La validación de desbordamiento se conserva. La ruta adicional también usa el ejecutor con límite y log.

## Evidencia inicial

- Reproducción Linux del arrastre corregido: `DONE solved` sin preseleccionar.
- Archivo completo de misiones en Linux: **5/5**, con Chromium y WebKit, escritorio y móvil; sin cancelaciones ni omisiones.
- Regresión del ejecutor: aprobada en Windows y Linux, incluido el corte del proceso bloqueado.

## Verificación integral

La primera ejecución con el arrastre corregido, [47158372548](https://github.com/julianjm9-cell/GadeaProject/actions/runs/47158372548), aprobó las 227 unitarias, los 11 archivos de estudio (39 pruebas), los 8 de gestión (40 pruebas), contactos en Chromium/WebKit, 539 pruebas de backend, 55 de interfaces y la auditoría sin vulnerabilidades conocidas. Detectó el fallo de la antigua prueba móvil adicional descrito arriba: **esa ejecución no está aprobada**.

La prueba adicional corregida reproduce el fallo original en Linux y pasa después con **9/9 en WebKit**; la comprobación móvil también pasa en Chromium. El ejecutor comprueba que termina el descendiente creado por la prueba atascada, además del proceso principal, en Windows y Linux.

El criterio de cierre exige `success` en **los cinco trabajos** de la nueva ejecución completa en `main`, incluida la ruta WebKit y el agregado `browser`. Su recibo definitivo se consulta en [Actions de main](https://github.com/julianjm9-cell/GadeaProject/actions?query=branch%3Amain). Los fallos históricos se conservan; una prueba local o una subida a GitHub no los convierte en éxitos.

## Entorno estable de CI

La ejecución `47160524484` aprobó unitarias y backend/seguridad. Se detuvo para diagnosticar los dos instaladores de navegador, que llevaban diez minutos descargando paquetes del mirror `azure.archive.ubuntu.com`: por ejemplo, 9 MB de `libcodec2` tardaron dos minutos y medio. Las pruebas de navegador aún no habían empezado; no fue un fallo de la app ni se registra como ejecución aprobada.

El workflow fija Ubuntu 24.04 LTS, coincidente con la reproducción local, y usa el archivo oficial de Ubuntu por HTTPS en vez del mirror de Azure. La instalación tiene límite de diez minutos. La suite `test` sigue instalando Chromium porque comprueba el catálogo de 65 temas de ESO; estudio y gestión mantienen Chromium y WebKit completos. No se suprime esa comprobación ni se confunde una incidencia de descarga con un resultado de pruebas.

## Navegación administrativa en WebKit

La ejecución LTS `47162805199` instaló los navegadores en 39–57 segundos y aprobó estudio completo con la ruta WebKit adicional, unitarias y backend/seguridad. Gestión detectó tres errores al cambiar rápidamente de la ficha de Profesor a Anuncios: las consultas del iframe anterior seguían abiertas cuando WebKit lo destruía. La reproducción local muestra `Load request cancelled` y la traza de `loadOperations`/catálogo; no se trata de ampliar permisos CORS.

El puente conserva un `AbortController` por consulta. El panel cancela esas consultas **antes** de cambiar `src`, recargar o cerrar la sesión; también se conservan los eventos de salida de la página. Los eventos de salida por sí solos no bastan en WebKit al destruir un iframe. Se mantiene la comprobación estricta de errores de página: no se filtran ni se convierten en éxito. La regresión unitaria comprueba cancelación de varias consultas y propagación de un error real mientras la ficha está abierta. La reproducción WebKit completa de gestión pasa con el cambio y conserva la prueba del corte de conexión, borradores, permisos, cuentas y anuncios.

El 4 de diciembre se repitió el flujo completo de gestión con API real de ensayo y SQLite temporal: **2/2 en Linux** y **2/2 en Windows**, Chromium y WebKit. La ejecución de Windows que quedó suspendida durante la noche no se cuenta como evidencia válida; se detuvo y se sustituyó por esta repetición completa. No se usaron cuentas ni bases de producción.

La suite unitaria completa de la revisión con esta corrección también pasa en Linux: **228/228**, sin fallos, cancelaciones ni omisiones.

## Verificación conjunta con el informe de Claude

La revisión `ecdf8be` completó **los cinco trabajos en verde** en [Actions 47315481959](https://github.com/julianjm9-cell/GadeaProject/actions/runs/47315481959). Claude añadió después su informe, `5cd0fcf`, sin cambiar código. La selección antigua de Hostinger se rechazó correctamente y se incorporó el informe antes de continuar.

La repetición de ese mismo código en `47315836921` reveló dos carreras intermitentes. Al leer `/proc/<pid>/stat`, Linux puede devolver `ESRCH` si el proceso termina durante la lectura: se reconoce igual que `ENOENT`, manteniendo el fallo si el descendiente sigue vivo. En administración, una carga iniciada antes de caducar la sesión podía recibir datos más tarde y volver a mostrar el panel. `loadAll` comprueba la identidad de la sesión antes de aplicar sus datos y después de cargar el catálogo. La nueva regresión reproduce el error antes de corregirlo y comprueba que no reaparecen la sesión ni sus datos; no se aumenta el tiempo de espera ni se reintenta para ocultarlo.

La suite unitaria completa con estas dos correcciones pasa en Linux: **229/229**, sin omisiones ni cancelaciones. Las comprobaciones relacionadas del dashboard, puente y ejecutor pasan también en Windows (**13/13**).
