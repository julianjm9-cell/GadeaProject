# Verificación · dots-fase2-01

Estado: cerrado

Cierre contrastado el 10/12/2026: [estado común y recibos](terraza-alineacion-2026-12-10.md). El contenido siguiente conserva el corte histórico; no es una orden de repetir estos encargos.

4 de diciembre de 2026. Evidencia de Codex para el propietario, Dots y Claude. Continúa [la conexión de Dots](../dots-terraza.md) y el [reparto de Claude](fase2-reparto-claude.md).

## Prueba real cerrada

El propietario confirmó la autorización de su ordenador en Dots y pidió allí una comprobación de solo lectura. Codex no automatizó esa pantalla ni confundió una llamada propia al cliente con una llamada de Dots.

| Comprobación | Evidencia |
| --- | --- |
| Dots consulta el estado real | El propietario devolvió el resultado de Dots: identificó `4b907e7` en GitHub/local y `39309d7` en Hostinger, las apps públicas y pausadas, y GADEOS sin verificar. Coincide con las fuentes consultadas. |
| Dots envía un encargo a la misma cola | Recibo `a345c540-ab0f-4edf-b562-3b1dd36689d0`, app `control`, motor `claude-local`, modelo `sonnet`, estado `answer`. Leído directamente con la skill instalada. |
| Resultado disponible sin copiarlo entre chats | LA TERRAZA conserva la respuesta «CONEXIÓN OK» de Claude. El ID permite consultarla desde Dots o el panel. |
| Un reenvío no duplica el encargo | Codex repitió la petición exacta del recibo mediante el cliente autenticado. `accepted: true`, una sola entrada con ese ID, respuesta conservada y `published: []`. |
| Claude responde desde el panel | Consulta de solo lectura `6f21f7e5-3830-4a1e-8d99-5cb490f59dce`: `Dots-F2 claude-local disponible.` |
| Codex responde desde el panel | Consulta de solo lectura `2a4e3ed2-a3ea-41c7-bd40-c2bbb2f95bd9`, modelo recomendado `gpt-6.2-sol`: `Dots-F2 codex disponible.` |

Estas consultas verifican transporte, sesión, recepción y respuesta; no son una implementación nueva ni un despliegue. No modificaron juegos, cuentas, licencias o datos de las apps. No acreditan por sí solas todas las funciones futuras ni una prueba manual de cada juego.

## Correcciones recogidas durante la prueba

- **Localización de Codex fuera de su aplicación.** LA TERRAZA reiniciada desde otro programa podía perder Codex cuando PATH no contenía el binario y WindowsApps impedía enumerar sus carpetas. `49e5779` consulta el inventario público de paquetes de Windows como alternativa. No modifica permisos, contraseñas ni autenticación. Verificado ejecutando `login status` con PATH sin las rutas de la app de Codex, además de la respuesta real del motor.
- **Regresión de la prueba de teoría.** `4b907e7`, de Claude, añade contenido y Haiku; se integró antes de publicar la corrección. La CI esperaba literalmente «1 de 29 lecciones aprendidas». Se conserva la comprobación de una lección aprendida y su persistencia al cambiar de ruta/recargar, permitiendo ampliar el catálogo. Las dos variantes de navegador afectadas pasan en local.
- La CI de `39309d7` está completamente verde: [ejecución 47419926521](https://github.com/julianjm9-cell/GadeaProject/actions/runs/47419926521). La corrección de OpenTelemetry permanece fijada a la versión compatible de producción. La CI de `49e5779` pasó unitarias y backend y detectó el contador antiguo de teoría; no se presenta esa ejecución como verde.

Validación local de la entrega: 237 pruebas unitarias; 22 comprobaciones relacionadas tras integrar el trabajo de Claude; Chromium de escritorio y WebKit móvil para la regresión del panel. Los ensayos automáticos usan datos ficticios; los tres recibos anteriores proceden del panel y las sesiones reales, con peticiones de solo lectura.

## Cierre de integración y CI

Claude entregó `be083697369cc84f3dd3fdc630ac7b8a2d63d641` sobre las correcciones anteriores. Su [CI completa, ejecución 47427647008](https://github.com/julianjm9-cell/GadeaProject/actions/runs/47427647008), está en verde: unitarias, backend, gestión, estudio y comprobación conjunta de navegador. En Linux se ejecutaron 240 casos unitarios: 239 pasaron y uno se omitió por falta de FFmpeg instalado para el montaje real de vídeo. Las 539 pruebas de backend pasaron; la comprobación de dependencias no encontró vulnerabilidades conocidas. La omisión de vídeo no se presenta como un montaje verificado en CI.

La instalación habitual `C:/Users/julia/Desktop/BUILD` estaba en `terraza/rediseno`, y el publicador exige `main` sin cambios locales. Al terminar la entrega de Claude, se adelantó `main` conservando su historial y se cambió la instalación a esa rama, con seguimiento de `origin/main`. La copia quedó limpia. No se borraron ni guardaron temporalmente los archivos de Claude, ni se cambió el contenido para efectuar el cambio de rama. Se comprobaron así las precondiciones del publicador; los tres diagnósticos de esta verificación siguen siendo de solo lectura.

## Un punto de entrada para el trabajo diario

1. **Encargos:** escribir una vez y dejar Reparto automático, o elegir un motor/modelo. La cola guarda contexto, trabajos, resultados y recibos. No repetir el mismo encargo en tres chats.
2. **Apps / Contenido / Gestión:** producto y contenido, usuarios, licencias, notificaciones e IA. Gestión utiliza la administración online existente; el dashboard se conserva como respaldo. Puede pedir renovar la sesión administrativa desde el propio panel.
3. **Operación:** GitHub y despliegue con confirmación en Hostinger. Subido a GitHub y desplegado siguen siendo estados distintos.
4. **Dots:** entrada alternativa de coordinación desde ChatGPT que usa esta misma cola. No hace falta copiar la respuesta de un motor a otro. Mantener el ordenador, ChatGPT y LA TERRAZA disponibles para los pasos locales.

Los chats externos de Codex y Claude no se fusionan automáticamente en un historial común. Un cambio realizado directamente en una sesión nativa necesita su commit/relevo; no se convierte por sí solo en una entrega deshacible de la cola. Para el flujo único y sus recibos, pedir los cambios desde Encargos o desde Dots usando la skill.

## Límites que siguen vigentes

- Las autorizaciones de cuentas externas se hacen con el propietario. Conectar un ordenador a Dots no autoriza redes sociales, Search Console ni un nuevo proveedor.
- La conexión no proporciona ejecución local con el ordenador apagado ni convierte Dots en una API remota pública.
- El último estado online aportado por Dots era `39309d7`; los commits posteriores del panel no se anuncian desplegados por estar en GitHub. Consultar el estado reciente en Operación antes de decidir un despliegue.
- Claude entregó las skills, los plugins de proyecto, la teoría, el editor de vídeo y la rutina informativa en `be08369`; sus comprobaciones particulares están en el relevo de reparto. Las autorizaciones de servicios, el montaje de vídeo omitido en CI y los demás bloques B0/fase 2 conservan sus propios criterios de cierre. Esta conexión no los convierte en capacidades autorizadas por sí sola. Se preservó su trabajo y se comprobó la CI del conjunto entregado.
