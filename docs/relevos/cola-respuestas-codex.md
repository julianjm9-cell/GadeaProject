# Cola y respuestas de LA TERRAZA

Estado: cerrado

Cierre contrastado el 10/12/2026: [estado común y recibos](terraza-alineacion-2026-12-10.md). El contenido siguiente conserva el corte histórico; no es una orden de repetir estos encargos.

## Alcance y coordinación

Reparación de Codex en `codex/relevo-claude`, basada en `461f3ad`. Se incorporaron primero `b552c91` y `461f3ad`, de Claude: relevo de Codex a Claude cuando se agota el uso, reintento con Claude y sus límites de ejecución. Se conserva ese comportamiento. Las copias aisladas de los encargos reales siguen siendo de la cola, no se reenvían desde este chat.

## Fallos reproducidos

- Una pregunta ya contestada permanecía en la lista, pero sin botón para responder: el recibo apuntaba a una continuación que había fallado. Claude corrigió el aviso. Codex conserva la petición original y muestra la aclaración en la tarjeta de continuación, que mantiene sus acciones de recuperación.
- Responder dependía del catálogo actual de modelos. Al fallar el catálogo o cambiar de motor, la respuesta quedaba deshabilitada o usaba otra selección. La respuesta utiliza la selección guardada; un corte de conexión permite reenviar el mismo recibo sin duplicarlo. El error real del motor sigue siendo un error, no una entrega completada.
- Los procesos de comprobación tenían un límite que solo terminaba el padre. Un descendiente con tuberías abiertas podía mantener la espera. El ejecutor común limita tiempo y salida, termina el árbol de procesos y conserva el diagnóstico. Un tiempo agotado jamás se considera una prueba aprobada.
- Git interpretaba CRLF como espacios sobrantes en entregas de Windows. La comprobación de formato reconoce CRLF y sigue rechazando espacios al final de línea y al final del archivo.

## Archivos

`scripts/educame-dashboard/run-command.mjs`, `implementation.mjs`, `codex.mjs`, `runner.mjs`, `chat.js`, `chat.mjs`, `queue-view.js` y la conexión de progreso en `scripts/educame-dashboard.mjs`. Pruebas de comandos, cola y navegador. No se modifican credenciales, cuentas, licencias, juegos ni despliegues del VPS.

## Evidencia

- Regresión real de proceso atascado: límite, diagnóstico, terminación del descendiente y ejecución del siguiente comando.
- Entrega Git de ensayo con CRLF admitido y espacios sobrantes rechazados; avances de comprobación y revisión registrados.
- Respuesta con catálogo caído, recarga, fallo de red y reenvío del mismo ID: Chromium de escritorio y WebKit móvil, con datos ficticios.
- `npm.cmd test`: 244 aprobadas y una cancelada por su límite de 30 segundos durante pruebas simultáneas. La cancelada (`una entrega con fallos...`, en `educame-publication.test.cjs`) pasó sola en 16 segundos. Navegador: 4/4 aprobadas en repetición aislada; la primera ejecución concurrente tuvo un fallo de WebKit. No se aumentaron límites ni se eliminaron comprobaciones.
- El cliente real de Codex reconoce la sesión local usando el nuevo ejecutor; no se envió un encargo de implementación adicional.
- Claude publicó la cancelación de duplicados en `297c003`. Se reunió con esta reparación conservando su autoría y se comprobó que quitar un encargo es idempotente, sobrevive a recarga y no cancela el que ya trabaja. Los retirados quedan excluidos de publicación automática.
- Versión conjunta: `npm.cmd test` **247/247 aprobadas**, 4/4 pruebas de navegador y 11/11 pruebas específicas de cancelación, cola, relevo y publicación automática. Después de incorporar también `b23615b` de Claude (descartar intentos sustituidos), se repitieron 18 pruebas de cola/relevo/publicación: todas aprobadas. Se conserva la autoría de los dos commits de Claude.
- La carga del nuevo proceso local se realiza al quedar libre su trabajo activo. GitHub y Hostinger siguen siendo estados distintos; este encargo no despliega apps ni reinicia el VPS.
- La CI `47665586251` detectó dos pruebas antiguas que aún buscaban «Añadir a la cola» durante una respuesta. Se actualizó únicamente esa acción a «Enviar respuesta», manteniendo las aserciones de contexto, recarga y ausencia de duplicados. Los cuatro recorridos antiguos afectados aprobaron en Chromium y WebKit tras la corrección. La ejecución inicial fallida se conserva como evidencia y no se presenta como aprobada.
- Cierre local: se recargó el proceso cuando no quedaban trabajos activos ni en cola, conservando los 20 mensajes presentes. Se verificó la interfaz real en Chromium y WebKit. La CI completa de `07f5cd8` aprobó los cinco trabajos (`47666200932`). Los resultados que no superaron revisión conservan su estado Necesita atención.
- En la pestaña antigua se observó otro bloqueo: si fallaba la primera consulta y no había una instantánea con trabajo pendiente, no se reintentaba la conexión. La pantalla reintenta mientras está visible y retira su aviso al recuperar la conexión, sin borrar errores de otros envíos. La regresión de navegador simula también ese primer GET fallido.

## Causa de los borradores que no convergían

El relevo de Claude `28ae0c3` confirmó que las revisiones dejaban notas informativas en `pendientes`, bloqueando implementaciones sin defectos. Se incorpora `notas` al contrato de salida de ambos motores. `pendientes` sigue bloqueando únicamente cuando el revisor identifica un defecto, una validación necesaria sin resolver o una decisión imprescindible. Las notas se conservan y se muestran en el detalle, sin convertirse en nuevos requisitos ni borrar fallos reales.

Se mantienen compatibles los borradores guardados sin `notas`. La regresión verifica que una nota sobre la publicación posterior no impide verificar una entrega, y que un fallo real de guardado sí la bloquea. No se eliminan ni se convierten en aprobadas pruebas fallidas.

Validación de cierre: **249/249 unitarias**; 18/18 de contrato/proveedores/revisión; 4/4 de Claude local y límite de procesos; sesión real de Claude lista. Claude local usa también el ejecutor con terminación del árbol de procesos, conservando sus límites de 30 minutos y 50 MB. La interfaz real terminó con 0 en cola, 0 en curso y 0 Necesita atención después de que Claude verificara e integrara Software y el cuadro de límites. No se borraron conversaciones ni copias de trabajo.
