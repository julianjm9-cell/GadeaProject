# Dots y LA TERRAZA

Dots coordina; LA TERRAZA conserva la cola y ejecuta los encargos con Codex o Claude. No hay que trasladar mensajes entre chats. Esta integración es **local, mediante el ordenador conectado a Dots**: no es un plugin público ni una conexión a un servidor MCP remoto.

## Activación

En la instalación habitual de LA TERRAZA:

1. Abre Conexiones → Agentes e IA → Dots → **Preparar enlace local**.
2. Ejecuta una vez `node scripts/install-dots-skill.mjs` desde la carpeta principal del proyecto. Instala `educame-terraza` en la ubicación de skills personales `$HOME/.agents/skills`, con un cliente que apunta a esa instalación. No copia claves a la skill ni a Git. Si ya hay una skill personal con ese nombre, no la sobrescribe.
3. En **ChatGPT de este ordenador**, abre el perfil de Dots → **Computers → Allow → Allow access**. Es una autorización independiente de las sesiones existentes de Codex, Claude y Work Sync; LA TERRAZA no puede concederla ni verificarla.
4. Pide a Dots «Consulta LA TERRAZA con la skill educame-terraza y dime qué hay pendiente». Debe usar una tarea local en ese ordenador. Desde ese momento puede consultar y enviar encargos sin copiar sus textos a otro panel. Si aún no aparece la skill, inicia una tarea local nueva.

El ordenador, ChatGPT y LA TERRAZA deben estar abiertos. Si está desconectado, Dots conserva el contexto pero no puede ejecutar pasos locales. Esta conexión no instala vigilancia continua ni envía avisos automáticamente fuera de una tarea activa de Dots.

## Qué puede hacer

| Herramienta | Evidencia y alcance |
| --- | --- |
| `estado` | Estado público servido por las apps, fecha, motores disponibles, roles y cola. Compara el commit local, `main` real de GitHub y la revisión que responde desde Hostinger. |
| `cola` | Encargos existentes, incluidos los pendientes de planificar, estado, motor y recibos de publicación. Incluye los lotes directos activos y las tareas preparadas por sus IDs originales. No exporta el historial general de consultas. |
| `encargar` | Envía una petición a la misma cola del panel, con reparto automático o un motor local concreto. |
| `encargo` | Consulta por ID el avance, la aclaración pendiente, el error o las revisiones integradas. |

Las apps no incluidas en el endpoint público, como ciertas apps personales, se muestran **sin verificar**, aunque exista un estado guardado en el catálogo local. Disponibilidad no equivale a comprobar cada juego. Un texto «subido» del modelo no es evidencia: `published` requiere un recibo de integración.

No permite desplegar, publicar en redes, administrar usuarios, leer claves, ejecutar comandos arbitrarios ni reenviar otras rutas del dashboard. Esas acciones mantienen su flujo habitual y sus autorizaciones.

## Contrato de encargos y recuperación

Cliente de proyecto: `node scripts/educame-dots.mjs estado`, `cola`, `encargo UUID` o `encargar ruta-al-json`. La skill personal incorpora un cliente con las rutas configuradas para no depender de la carpeta de trabajo de Dots.

```json
{
  "id": "d8e1cdd4-3491-49da-b901-a92e656bc367",
  "app": "ingles",
  "text": "Corrige las pistas del juego indicado conservando reglas y progreso. Comprueba error, acierto y recarga.",
  "provider": "automatic"
}
```

Este UUID es solo un ejemplo: genera uno nuevo para cada petición distinta. Conserva el mismo ID y contenido si falla la red o se reinicia el panel. El intento se registra antes del envío y la petición se conserva en SQLite; un reenvío no crea otra tarea ni vuelve a ejecutar un fallo ya registrado. Cambiar el contenido de un ID devuelve conflicto. Para contestar una pregunta, usa otro ID y `replyTo` con el ID original, manteniendo la aplicación.

`app` admite IDs del catálogo, `control` para LA TERRAZA y `ecosistema` para varios productos. `provider` admite `automatic`, `codex` y `claude-local`. El coordinador vigente elige los roles y tareas; no se añade otro planificador ni se modifica su reparto.

## Protección y revocación

Se mantienen el enlace a `127.0.0.1`, Host y Origin estrictos y JSON. Las herramientas de Dots requieren además una capacidad Bearer aleatoria. Solo se guarda su hash en SQLite; el cliente conserva el secreto en `.educame-agents/dots-client.json`, fuera de Git y con permiso de archivo privado donde lo admite el sistema operativo. Nunca lo pegues en chats, documentación o argumentos de consola. La skill no contiene el secreto.

Revocar enlace local invalida la capacidad y elimina el archivo del cliente. Volver a activarlo genera otra. Revocar este enlace **no revoca el permiso general del ordenador en Dots**: ese permiso se retira desde ChatGPT. Tampoco es un aislamiento frente a otros procesos que ya tengan acceso completo a tu usuario de Windows.

«Última consulta al enlace local» acredita una petición autenticada, no identifica a una persona ni prueba que Dots esté autorizado. La confirmación final requiere una consulta desde el Dots real después de concederle acceso al ordenador.

## Verificación

`node --test tests/educame-dots.test.cjs`: cola real con motores ficticios, reenvíos concurrentes, reinicio, aclaración, recuperación de intento interrumpido, fuentes desconocidas, datos excluidos, credencial, Origin, revocación y cliente HTTP. `node --test tests/educame-dots-browser.test.cjs`: tarjeta de conexión en Chromium de escritorio y WebKit móvil. Los datos de prueba no son cuentas ni encargos de producción.

Fuentes oficiales de conexión: [ordenadores y apps de Dots](https://learn.chatgpt.com/docs/dots/computers-and-apps), [skills personales y de repositorio](https://learn.chatgpt.com/docs/build-skills). La autorización en ChatGPT es el único paso que requiere la cuenta del propietario.

La primera CI de esta entrega detectó además que una instalación limpia seleccionaba OpenTelemetry API 1.46.0, publicada el 4 de diciembre de 2026. Su cambio de firma de `get_logger` rompe FastAPI 0.143.3. Se fija `opentelemetry-api==1.45.2`, la versión compatible comprobada en el VPS, sin cambiar ni desactivar la telemetría ni actualizar producción. [Cambio incompatible oficial](https://github.com/open-telemetry/opentelemetry-python/releases/tag/v1.46.0).
