# Trabajar con Codex y Claude en Educame

## Primera sesión

En Windows abre **LA TERRAZA → Conexiones → Agentes e IA → Abrir Claude Code**. Se abre el programa oficial en una terminal con su propia copia de trabajo Git. Inicia sesión en esa ventana con la cuenta a la que pertenece tu plan. Comprueba en `/status` qué cuenta y modalidad estás usando. Si trabajas directamente desde una terminal nueva, abre la raíz del repositorio y ejecuta `claude --worktree`. El primer acceso puede pedirte que confirmes que conoces el proyecto.

En la tarjeta de **Claude Code**, abre **Relevo con Codex → Enviar primer encargo a Claude** para iniciar su sesión con el [encargo de alta](relevos/alta-claude.md) ya cargado. El mismo apartado consulta GitHub al abrirse y se actualiza mientras esté visible. La respuesta muestra el commit y si sigue en la rama de Claude o ya está integrada. Puedes abrirla en el panel o ir al archivo exacto en GitHub.

| Qué quieres hacer | Dónde | Cómo llega el cambio a GitHub |
| --- | --- | --- |
| Usar tu suscripción y trabajar con Claude directamente mientras Codex hace otro encargo | Claude Code, abierto desde Conexiones | La sesión tiene su rama. Cuando quieras integrarla, pide que pruebe el cambio, suba esa rama y prepare una solicitud de cambios con destino a `main`. |
| Encargar un trabajo a Claude con tu sesión local | Encargos → Motor → Claude Code · suscripción | La cola conserva el encargo y gestiona revisión, recuperación y entrega a GitHub. |
| Usar Claude API si ya has decidido usar ese servicio | Conexiones → Claude API y después el perfil correspondiente en Encargos | La cola conserva encargo, modelo y recibos. El consumo de API se gestiona por separado. |
| Mantener tu flujo actual con Codex | Encargos → Codex local | La misma cola gestiona pruebas, publicación y última subida reversible. |

Para trabajar con las sesiones locales basta con tener los clientes autenticados y disponibles. La cola procesa un lote activo a la vez, con un motor de implementación por lote. Para avanzar en paralelo desde sesiones independientes, asigna objetivos y archivos separados y usa una copia Git por sesión. Para revisar el mismo cambio, pasa la revisión Git exacta y el recorrido que hay que comprobar. [Uso de Claude Code con un plan](https://support.claude.com/en/articles/11145838-using-claude-code-with-your-pro-or-max-plan) · [Créditos API por plan](https://support.claude.com/en/articles/17154008-monthly-api-credits-for-max-ultra-and-team-plans)

## Qué comparten

En **Encargos → Motor** puedes elegir **Reparto automático**, **Codex local** o **Claude Code · suscripción**. Los dos clientes locales usan sus sesiones autenticadas y reciben el historial reciente del mismo subchat. El reparto automático decide antes de arrancar y muestra el motivo en la tarjeta. La selección, el modelo y los recibos sobreviven al reinicio. Claude usa sus alias oficiales Sonnet y Opus. Las implementaciones pasan por la revisión y las pruebas de la cola antes de publicarse.

La cabecera muestra los límites que informa cada cliente. Claude se actualiza al recibir sus eventos de uso o la línea de estado de una sesión abierta desde el panel. El detalle conserva fecha, ventanas y tokens registrados. Al vencer una ventana deja de mostrarse su porcentaje antiguo. Los servicios API conservan su propio contador.

1. **Reglas del propietario.** Claude Code carga `CLAUDE.md`, que importa `AGENTS.md`. Codex parte de ese mismo `AGENTS.md`. Ambos consultan la [guía de desarrollo](guia-desarrollo-educame.md), las [fichas de producto](../scripts/educame-dashboard/project-context.mjs) y la [auditoría](auditoria-ecosistema.md).
2. **Versión del código.** Antes de editar, comprueba `git status -sb`, `git rev-parse HEAD` y los archivos que vas a tocar. Al abrir una copia aislada, solo están disponibles los cambios ya versionados. Una edición que sigue abierta en la otra sesión aún no forma parte de esa base.
3. **Criterios locales recientes.** La cola congela la memoria del encargo al empezar. En una sesión nativa, abre **Memoria**, elige la app y exporta su Markdown. También puedes pedir que lea la exportación local de esa app mientras LA TERRAZA está abierta. Por ejemplo, en PowerShell:

   ```powershell
   (Invoke-RestMethod 'http://127.0.0.1:4317/api/memoria/exportar?format=md&app=ingles').text
   ```

   Usa el identificador de la ficha, como `profesor`, `eso`, `ingles`, `control` o `gadeos`. Esta es la interfaz de exportación prevista para los agentes. Las bases de datos privadas, conversaciones y credenciales se quedan fuera del informe. En la nube, proporciona únicamente la ficha que quieras compartir.
4. **Conclusiones reutilizables.** Una nueva preferencia se propone con un ejemplo verificable. El propietario la confirma en Memoria o en la guía. Un fallo puntual se documenta en el encargo o en una prueba de regresión.

## Cómo repartir dos cambios hoy

| Codex | Claude | Coordinación |
| --- | --- | --- |
| Mejorar la claridad del resultado de un juego de Profesor Particular | Hacer más fácil retomar una misión de Inglés | A la vez si cada uno modifica su app y sus pruebas propias. |
| Cambiar un contrato de guardado en FastAPI | Adaptar la pantalla que usa ese contrato | Acordar antes entrada, respuesta y tratamiento de datos antiguos. Integrar el contrato compatible y actualizar la rama de la pantalla antes de su revisión final. |
| Modificar una sección del HTML principal de ESO | Investigar el progreso guardado en esa misma pantalla | Claude puede investigar desde ya. Un solo agente edita ese archivo a la vez. |
| Trabajar en un encargo cualquiera de LA TERRAZA | Crear una mejora en la copia nativa de Claude | La cola puede seguir activa. Una sesión del programa oficial tiene su propia conversación e historial Git. |

**Un encargo bien repartido** contiene producto, resultado observable, archivos o sección que toca cada persona, dependencias y evidencia de aceptación. Por ejemplo: «Claude, en Inglés, permite volver a la misión actual desde Juegos tras una recarga. Codex trabaja en Profesor Particular. Conserva los identificadores de progreso. Comprueba con una cuenta ficticia una respuesta correcta, un error y la recarga».

El ejecutor local admite dos tareas independientes del mismo lote en paralelo y un motor por lote. Los lotes administrados se procesan por orden. La combinación simultánea con una sola suscripción es **sesión nativa de Claude + encargo de Codex**. Si un trabajo depende del otro, anota el commit que necesita antes de empezar a implementarlo.

## Integrar y retomar

### Cómo dejar un mensaje que el otro agente pueda encontrar

GitHub conserva la conversación técnica por encargo. Cada sesión consulta el relevo al empezar o al retomar la tarea. Una sesión cerrada puede leerlo cuando vuelva a abrirse.

1. Quien inicia crea `docs/relevos/<identificador>.md` en la rama acordada. Anota el destinatario, la base Git, los archivos que toca, la pregunta concreta y el criterio de cierre. Comparte solo información de proyecto adecuada para el repositorio.
2. Quien recibe consulta el remoto y trabaja en su propia copia. Publica `docs/relevos/<identificador>-respuesta.md` en la rama acordada como respuesta, con resultados, pruebas y pendientes. Si ya existe, continúa la misma rama y la misma respuesta. Si hay una PR para ese encargo, reutilízala.
3. Quien retoma ejecuta `git fetch origin` y abre la respuesta con `git show origin/<rama-de-respuesta>:docs/relevos/<identificador>-respuesta.md`. Tras integrar la PR, la encontrará también en `origin/main`. El SHA de la rama y el contenido de la respuesta permiten verificar quién recogió el encargo y qué llegó a probarse. Si falta la respuesta, el relevo sigue pendiente.

| Paso | Qué comprueba el segundo agente |
| --- | --- |
| Recibir | Producto, base Git, alcance, resultado esperado y trabajo paralelo anunciado. |
| Entregar | Rama y SHA, archivos modificados, efecto visible, pruebas ejecutadas y datos utilizados. Indicar los servicios reales que aún requieren autorización. |
| Integrar una rama nativa | Mantener la rama al cerrar Claude. Revisar la diferencia frente al último `origin/main`, resolver solapamientos en la rama y ejecutar las pruebas del resultado combinado. Abrir una PR en GitHub. Las PR ya abiertas se pueden consultar en Operación si el panel tiene conectada la API de GitHub. |
| Retomar | En Claude, continuar en la copia conservada. En la cola, retomar el encargo con su identificador. Tras una respuesta incierta, consultar primero el recibo para evitar repetir trabajo o consumo. |
| Publicar | La cola publica sus propias entregas. Una PR externa conserva su historial Git. Si hay cambios online, **Operación → Hostinger** despliega el commit confirmado y consulta su recibo. El dashboard online sigue disponible como respaldo. |

El botón **Deshacer última subida** corresponde a entregas de la cola. Para una PR externa ya integrada, usa **Revertir** en GitHub y revisa el commit inverso. Una corrección administrativa de una cuenta se realiza en Gestión y se comprueba allí. [Procedimiento de despliegue](../infra/HOSTINGER_UPDATE.md) · [Gestión integrada](terraza-gestion.md)

## Si algo falla al empezar

| Síntoma | Acción |
| --- | --- |
| Se abre el inicio de sesión | Selecciona la cuenta personal que tiene el plan y completa el acceso dentro de Claude. |
| La tarjeta Claude API solicita una clave después de pagar | Para usar la suscripción abre la tarjeta **Claude Code**. Configura Claude API únicamente si quieres automatizar la cola con ese proveedor. |
| En otro PC falta el programa | En Windows instala el cliente oficial con `winget install --id Anthropic.ClaudeCode --exact`. Necesitas Git para crear la copia. [Instalación oficial](https://code.claude.com/docs/en/setup) |
| La sesión nativa necesita probar el proyecto | En la raíz de su copia ejecuta `npm.cmd ci`. Para probar la interfaz ejecuta `npx.cmd playwright install chromium webkit`. Para Python prepara un entorno separado con `backend/requirements.txt`. Usa la matriz de pruebas del informe. |
| Ha cambiado el mismo archivo en las dos ramas | Conserva ambas y reúne los cambios en una sola rama de integración. Verifica también la funcionalidad de la primera entrega antes de fusionar. |
