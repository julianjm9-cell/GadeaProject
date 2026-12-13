# Educame · estabilidad de Profesor Particular y LA TERRAZA

Estado: en revisión

Base publicada `d0b97b9` · [PR 1 y comprobaciones de cada revisión](https://github.com/julianjm9-cell/GadeaProject/pull/1) · [Plan de producto](../PLAN-EDUCAME.md)

## Lo comprobado

- La copia principal pasó 282 pruebas de Node y 541 de backend en SQLite. El caso de concurrencia PostgreSQL necesita el servicio aislado de CI. Hay un aviso de identificador duplicado de OpenAPI en OCR legado.
- En la rama, los 11 archivos de Gestión pasaron en local con datos ficticios. El panel detiene lecturas al salir. En la gestión de licencias un refresco no debe introducir el aviso de recuperación sobre el formulario en curso. Se comprueba también la recuperación al caducar la sesión y tras perder la conexión. La prueba espera la petición de licencia y la confirmación persistente.
- Al ejecutar varias suites juntas en Windows fallaron una lectura de Git de ensayo por desconexión y dos arranques de GADEOS por superar 15 segundos. El archivo de Cambios y los seis casos de GADEOS pasaron al repetirlos en serie. La primera CI de la rama completó las tres suites habituales tras limitar la instalación de Playwright a las fuentes de Ubuntu. La nueva prueba adicional del código de sesión detectó un fallo.
- En la demo publicada WebKit completó las actividades y Chromium perdió parte de los recursos. Se contrastaron errores 500 con esperas agotadas de SQLAlchemy en `enforce_managed_access`. Solo se usaron datos ficticios en el navegador. No se hicieron pruebas de carga en producción.
- La prueba de `backend/tests/test_access_control.py` con una única conexión detectó que el envío de estilos y scripts comenzaba con la conexión ocupada. Tras separar la lectura de permisos en `backend/app/services/app_registry.py` la cuenta pasó de una a cero. La misma prueba cambia la app a privada y luego la pausa, y comprueba 401 y 503. La ruta de imágenes relativa a la demo reutiliza el manejador y la lista de archivos admitidos en `backend/app/api/app_routes.py`.
- En una prueba adicional de la demo con FastAPI, SQLite de ensayo y una sola conexión se completaron dos materiales con error, corrección y recarga. Chromium de escritorio recibió 208 respuestas y WebKit móvil 200, sin errores HTTP. El guion de materiales de la CI comprueba la interfaz con almacenamiento local.
- El cierre diferido del diálogo de confirmación podía quitar el código de la nueva sesión en `apps/profesor/profesor-live.js`. Se reprodujo antes de corregirlo. La prueba de sesión envía un cierre atrasado y comprueba que el código sobrevive, que se retira al cerrar de verdad y que el alumno usa el mismo código con una API simulada.

## Seguimiento del editor

En la primera ejecución de la [CI de cb702de](https://github.com/julianjm9-cell/GadeaProject/actions/runs/49143597400), Chromium terminó la actividad pero registró un error de JavaScript. Retrasar la entrega del evento de cierre permitió reproducirlo en Chromium y WebKit. El selector anterior intentaba recalcular cantidades cuando el editor ya había sustituido sus campos. La corrección comprueba que el botón original sigue conectado antes de actualizar la selección y los tamaños. El test reproduce ese orden de eventos.

Además, en FastAPI local con SQLite temporal se creó una cuenta ficticia Premium. Se guardó material en Chromium y se abrió en WebKit. El reintento tras un corte conservó la edición nueva y el intento de guardar desde la versión anterior mostró conflicto. Un alumno sin cuenta entró por código en WebKit móvil, falló, corrigió, recargó tras la segunda respuesta y acabó con 3 de 3 correctas. El profesor vio la misma nota. Es una comprobación técnica adicional, separada del test automatizado de sesión simulada y de una validación con usuarios.

## Cómo repetir

Desde el proyecto con dependencias instaladas, usar `npm.cmd test`, `npm.cmd run test:browser:gestion`, `npm.cmd run test:browser:estudio` y `node --test --test-concurrency=1 tests/profesor-material-end-to-end-browser.cjs tests/profesor-session-code-browser.cjs`. Crear previamente `tmp/` para las capturas. Con entorno de ensayo y `PYTHONPATH=backend`, ejecutar `python -m pytest backend/tests/test_access_control.py -k "profesor_public_routes or assets_release"`. Consultar la ejecución de GitHub de la revisión que se quiera integrar.

## Siguiente paso

Revisar la CI del último commit, integrar solo la revisión comprobada y seguir el [procedimiento de Hostinger](../../infra/HOSTINGER_UPDATE.md) con autorización para esa revisión. Verificar el recibo y la carga desde cero de la demo en ambos navegadores, recursos incluidos. Confirmar que el mismo recorrido no produce nuevas esperas agotadas y que HazloTú sigue pidiendo una sola clave. Registrar la publicación aparte. A continuación, retomar el paso 1 del plan.
