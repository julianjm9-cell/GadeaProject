# Educame · qué conservar y qué hacer ahora

**22/12/2026** · [Plan de Navidad](PLAN-NAVIDAD-2026.md) · Decisiones antes de las vacaciones y diez bloques que se pueden hacer sin el propietario.

**19/12/2026** · [ESO Adultos · teoría y práctica](relevos/eso-teoria-2026-12-19.md). La base `46c2b90` se publicó con copia verificada. La siguiente revisión sustituye las plantillas de 160 lecciones y actualiza las explicaciones, los errores frecuentes y los apuntes de apoyo.

**16/12/2026** · [ESO Adultos · 45 unidades](relevos/eso-unidades-2026-12-16.md). Los retos rápidos de `2cf16f1` se publicaron con copia y verificación. La revisión de los mini retos y tests de las lecciones tiene su propia comprobación y su despliegue es independiente.

**16/12/2026** · [ESO Adultos](relevos/eso-practica-2026-12-16.md) · Se verificó `b1a3f47` en Hostinger. La siguiente revisión sustituye los 44 retos que preguntaban por el índice. Falta observar una sesión real con una persona adulta.

**Actualización del 16/12/2026** · [Publicación y restauración comprobadas](relevos/piloto-cuentas-2026-12-14.md). Gmail queda aplazado. La prueba docente se puede hacer en la demo. Se ha ensayado [ESO Adultos entre dos dispositivos](relevos/eso-retomar-2026-12-16.md) para detectar pérdidas de apuntes. Falta que una persona pruebe el recorrido y explique cómo lo retomaría.

**Actualización del 14/12/2026** · [Estabilidad publicada y comprobada](relevos/educame-reencauzar-2026-12-13-cierre.md). El código caducado se rechazó en la prueba de ensayo. El siguiente paso es el [piloto con una persona real](PILOTO-PROFESOR.md). Las referencias de abajo a tareas técnicas pendientes corresponden al diagnóstico inicial.

Corte del 13 de diciembre de 2026 sobre `d0b97b9` · [Cambios propuestos y pruebas](https://github.com/julianjm9-cell/GadeaProject/pull/1)

**Mi recomendación es dedicar las dos próximas sesiones a que un profesor pueda usar mañana una actividad que prepare hoy.** Mantendría las demás apps en su estado actual, atendería cualquier pérdida de datos o bloqueo de acceso y dejaría en pausa las ampliaciones de LA TERRAZA.

## Qué se ha conseguido

Hay un sistema que publica aplicaciones, conserva datos y permite recuperar trabajo. Dos clientes de IA han entregado trabajo en él. La inversión difícil de justificar es seguir ampliando la coordinación sin comprobar si una persona vuelve a usar lo construido.

- De 66 lotes registrados, 39 se asignaron a Codex y 27 a Claude local. De las 68 tareas que contienen, 58 llevan la etiqueta de LA TERRAZA, 8 la del ecosistema y 2 la de una app concreta, Inglés y Profesor. La cuenta incluye reintentos. **No mide coste, horas ni calidad.**
- Entre el 1 de diciembre en Madrid y la revisión examinada, 54 de 85 commits sin fusiones tocaron `scripts/educame-*`. Solo uno tocó `apps/`. Otros cambios de producto, como HazloTú, viven en el backend y las páginas públicas. Las categorías pueden solaparse.
- En la consulta local no había lotes activos ni esperando intervención. Había 52 fichas de Pendientes, 6 hechas, 6 aplazadas y 40 pendientes. Muchas son ideas de herramientas. Una ficha pendiente por sí sola no acredita una avería.
- El [plan original en Notion](https://app.notion.com/p/413402cdd7488130a0c3fee850a9b251?pvs=204) ya proponía empezar por un juego, reproducir un fallo y enseñar el resultado. Volvería a esa escala. Los datos de guardado consultados no permiten demostrar uso recurrente ni estimar ventas. Tampoco permiten concluir que nadie use las demos.

## Lo primero que hay que arreglar

La demo pública de Profesor devolvió 200 para el HTML y aun así perdió estilos y scripts en Chromium. En esa captura hubo 16 respuestas 500. Los registros de Hostinger mostraron 92 errores de espera de conexión en la consulta del registro de apps durante la ventana observada. WebKit llegó a completar la actividad. El fallo es intermitente.

En la rama se acorta la consulta de permisos para liberar su conexión antes de servir cada recurso. Se mantienen los controles de acceso en cada petición. También se corrige la ruta de las ilustraciones de la demo y un cierre tardío de la ventana anterior que podía borrar el código recién creado de una sesión. La [evidencia técnica](relevos/educame-reencauzar-2026-12-13.md) distingue lo ensayado de lo publicado.

**Antes de enseñar la demo a terceros**, comprobar en la versión publicada una carga desde cero, la actividad completa, la recarga y la ausencia de errores en los recursos. Si sigue fallando, conservar la versión previa recuperable y revisar el registro del servidor.

## Primera actividad para enseñar

Abrir [Profesor Particular en modo demo](https://educame.tech/profesor/demo). Elegir **Juegos → Crear material → 4.º Primaria → Inglés**. Escribir «Animales en inglés», elegir la actividad de arrastrar y soltar, reducir a tres parejas y pulsar **Generar manual**. Introducir Cat/Gato, Dog/Perro y Bird/Pájaro. Pulsar **Guardar y usar ahora**, emparejar, comprobar, terminar y recargar. Buscar el material en Juegos. La demo guarda en el navegador. El guardado entre dispositivos y el trabajo con alumnos necesitan una comprobación aparte.

**Señal para continuar** · Un docente prepara algo suyo sin ayuda, lo usa y vuelve otro día a recuperarlo. Anotar tiempo hasta la primera actividad, en qué paso pidió ayuda y si la reutilizó. Propongo cinco minutos como objetivo inicial de preparación. Si se atasca, corregir primero ese paso. Si puede hacerlo y no repetiría, preguntar qué tarea le ahorraría tiempo antes de construir otra función.

## Orden de trabajo para Codex

| Orden | Trabajo concreto | Prueba de que termina |
| --- | --- | --- |
| 0 · Esta revisión | Corregir la carga de Profesor y el código de sesión, recuperar comprobaciones, evitar que se mueva el alta de usuarios y reconciliar los documentos de publicación. | Revisar en GitHub los resultados de la rama y el cambio respecto a la base. Mantener el despliegue actual hasta aprobar otro. |
| 1 · Primera sesión | Con una cuenta de ensayo de Profesor, crear un material desde cero, cerrarlo, recuperar en otro navegador, editar y simular dos pestañas y una interrupción de red. Medir también la carga de la demo. | Comparar el contenido tras reabrir. Una edición vieja nunca debe pisar una nueva en silencio. Entregar el primer fallo reproducible corregido, con prueba automatizada y capturas. |
| 2 · Segunda sesión | Conectar ese mismo material a una sesión de alumno con código temporal en la API de ensayo. Probar entrada desde móvil, respuesta incorrecta, corrección, desconexión, regreso, fin y consulta del docente. | Ambos ven el mismo resultado tras recargar. El código caducado no da acceso. Preparar una demostración breve, sin nombres reales. |
| 3 · Prueba de uso | Observar a un docente dispuesto a probarlo. Preparar instrucciones breves y registrar solo puntos de fricción. No enviar invitaciones automáticamente. | Una reutilización en una segunda fecha o un motivo concreto para cambiar de dirección. Si no hay participante, seguir con pruebas técnicas y marcar sin validar el uso real. |
| 4 · Antes de invitar a más personas | Completar el correo de cuentas con un remitente autorizado. Probar alta, recuperación, enlace caducado y segundo uso. Ensayar por separado una restauración de servidor en un entorno desechable. | Correo recibido por una cuenta de ensayo, enlace de un solo uso, acceso recuperado y restauración documentada sin tocar datos activos. |
| 5 · Siguiente producto | Elegir ESO Adultos o Inglés según el primer usuario disponible. Repetir un único recorrido de la tabla inferior. Mantener Diplomator si hay demanda o una incidencia. | Un problema observado, un cambio verificable y una persona que pueda probarlo. |

**Avance del 13/12** · En la API local con datos ficticios se completó el recorrido de los pasos 1 y 2 hasta que profesor y alumno vieron 3/3. Se probó reintento tras cortar la petición de guardado, conflicto desde otro navegador y recarga del alumno. La edición simultánea se simuló invocando el guardado de la app. Faltan la comprobación publicada, un código caducado en ese mismo ensayo y una sesión con un docente real.

**Texto para retomar** · «Continúa el piloto de PLAN-EDUCAME.md desde el último recibo de Hostinger. Comprueba qué versión se está sirviendo y revisa la evidencia de profesor y alumno. Convierte el ensayo entre navegadores en una prueba repetible para la cuenta ficticia, incluyendo un código caducado. Prepara una demostración breve para un docente y recoge el primer obstáculo. Conserva los cambios ajenos y las cuentas. No amplíes el panel».

## Qué hacer con cada producto

Las rutas se consultaron sin iniciar sesión. «Pública» indica que el producto está disponible, aunque el escritorio requiera cuenta o licencia.

| Producto | Situación observada | Próxima comprobación útil |
| --- | --- | --- |
| [Profesor Particular](https://educame.tech/profesor) | Pública, con demo. Dos materiales con corrección y recarga en local. Hubo un ensayo adicional con API y cuenta ficticia además de las pruebas automáticas. | Pasar de la prueba técnica con dos navegadores a una demostración con un docente. |
| [ESO Adultos](https://educame.tech/e25) | Pública. Biblioteca, juego y recuperación de apuntes sin conexión probados en local. | Abrir tema, escribir nota, practicar, salir y retomar en otro dispositivo. |
| [Inglés](https://educame.tech/cambridge-info) | Pública. La ruta de entrada conduce a la presentación. Hay pruebas locales de ruta, audio, estudio y misiones. | Completar una sesión de audio y verificar que al volver propone el siguiente paso. |
| [Diplomator](https://educame.tech/diplomator) | Pública. Se ha probado la recuperación de sesión con respuestas simuladas en dos tamaños. | Probar una tarea completa con una cuenta nueva y contenido ficticio. |
| HazloTú | Privada. Acceso único verificado en ambas versiones. [Recibo y comprobaciones](relevos/hazlotu-clave-unica-2026-12-10.md). | Vigilar acceso, calendario y conservación de citas. No repetir la rotación. |
| Universidad +25 | Pausada y oculta expresamente por código. Las dos rutas devolvieron 404. Navegación local básica probada. | Mantener cerrada. Revisar temario y progreso antes de plantear su vuelta. |
| Facturas OCR | Pausada y oculta por código. 404 previsto. Interfaz original ensayada en escritorio y móvil. | Comparar con el origen independiente solo si hay un caso de uso. Ensayar con facturas inventadas. |
| GADEOS | Proyecto personal pausado. La ruta muestra mantenimiento con HTTP 503. | Tratar aparte. Conservar los perfiles y el progreso. |

La [regla de disponibilidad](../backend/app/services/app_availability.py) también afecta a lo que puede hacerse desde Gestión. Cambiar solo el estado en el panel no libera las dos aplicaciones ocultas.

## Cómo usar los dos asistentes sin duplicar esfuerzo

El [ejecutor de lotes](../scripts/educame-dashboard/runner.mjs) admite un lote activo. El [ejecutor de tareas](../scripts/educame-agents.mjs) permite concurrencia dentro del lote con el motor elegido. Las dos sesiones locales estaban disponibles. Los perfiles API son opcionales. Dos licencias por sí solas no duplican el ritmo de entrega.

1. Un responsable prepara un cambio acotado y una prueba. Ejemplo para Codex, comprobar que al editar en dos pestañas un profesor no pierde el último material.
2. Si merece una segunda mirada, el otro recibe el identificador, la revisión, el caso concreto y el resultado esperado. Ejemplo para Claude, intentar perder el cambio desde un móvil y devolver pasos reproducibles. Para trabajar simultáneamente, separar archivos y copias como explica la [guía de trabajo compartido](trabajo-codex-claude.md).
3. Reunir la evidencia una vez. Distinguir probado en local, integrado en GitHub y verificado en Hostinger. Anotar en la entrega existente qué se puede hacer ahora, quién lo comprobó y qué queda pendiente.
4. Tras tres entregas, revisar si el segundo asistente encontró fallos importantes, ahorró tiempo o permitió completar dos objetivos independientes. Si no aportó nada de eso, probar un ciclo con una sola suscripción antes de renovar ambas. No hay datos suficientes para calcular rentabilidad por tokens.

## Limpieza que sí compensa

- **Hecha en la rama** · Se corrigió el relevo de HazloTú que seguía abierto, la explicación contradictoria del motor de Claude y cuatro enlaces a imágenes ausentes de redes. Las imágenes quedan pendientes de localizar o producir. Se actualizó el punto de partida del proyecto para ambos asistentes.
- **Cuando estorbe al piloto** · Revisar con el propietario las 40 propuestas pendientes por grupos. Conservar como actividad prioritaria solo errores reproducibles o peticiones de usuarios. No borrar fichas ni convertir ideas automáticamente en encargos.
- **Si el panel va lento** · En la muestra local, la respuesta de `/api/panel` superó un millón de caracteres, casi todos del historial, con consultas periódicas cada 1,5 segundos. Medir primero. Si penaliza el uso, cargar el historial al abrirlo y comparar los 66 lotes, sus respuestas y sus recibos antes y después.
- **Espacio en disco** · Hay directorios de trabajo sin correspondencia directa con el inventario de Git. Comprobar cambios, archivos sin seguimiento, bloqueos y relación con lotes antes de archivar. No se eliminó ninguna copia.
- **Deuda de código** · Profesor, ESO e Inglés concentran mucha lógica en un único HTML por producto. Extraer solo la parte que impida resolver un problema acompañado de una prueba. Evitar una migración simultánea de las tres apps.
- **En espera** · Nuevos motores, otra cola, rediseño general, campañas, publicación automática en redes y reapertura de apps pausadas. Revisar la instalación de Postiz antes de conectar cuentas externas.

## Qué respalda el diagnóstico

- Se inventariaron 1.513 archivos versionados y 150 Markdown en la base. Se rastrearon títulos, pendientes y enlaces y se leyeron en detalle las guías, relevos, rutas, código y pruebas relacionados con los hallazgos. El [mapa técnico](auditoria-ecosistema.md) y el [inventario de herramientas](FASE2-INVENTARIO-Y-HERRAMIENTAS-2026-12-06.md) sirven de referencia. Los documentos antiguos reflejan el estado de su fecha.
- En [GadeaProject](https://github.com/julianjm9-cell/GadeaProject) se contrastaron historial, ramas, incidencias visibles y ejecuciones de GitHub Actions. Antes de esta revisión no se detectaron ramas descargadas con commits pendientes de integrar en `origin/main`. La rama local de rediseño estaba atrasada. El remoto de rediseño coincidía con `main`. No se forzó ninguna sincronización.
- Se contrastaron los README accesibles de [procesador de facturas](https://github.com/Julian-Aliot/procesador-facturas) y [procesador de evidencias](https://github.com/Julian-Aliot/procesador-evidencias). Son flujos independientes. La [integración OCR](integracion-ocr-facturas.md) explica el origen de la copia de Educame. No se procesaron documentos de terceros. La búsqueda por nombre en Drive no aportó documentos adicionales. Alcance limitado a repositorios y espacios accesibles.
- Se consultaron 21 rutas públicas, el registro de apps y el estado de Hostinger. La revisión de publicación coincidía con la copia principal y GitHub. El servicio de trabajos y las copias informaban buen estado. Falta configurar el correo de altas y recuperación. Los otros métodos de acceso requieren su propia prueba. La copia local diaria de la cola se abrió en un directorio temporal con integridad correcta, sin infracciones de claves externas y con 66 lotes. Queda por ensayar una restauración completa de Hostinger.
- La [CI de publicación](https://github.com/julianjm9-cell/GadeaProject/actions/runs/48648506503) pasó. La [ejecución nocturna del 13/12](https://github.com/julianjm9-cell/GadeaProject/actions/runs/49134539120) falló sobre la misma revisión. Un repositorio de paquetes ajeno a las dependencias de navegador respondió 403 y WebKit agotó la espera al añadir una cuenta a otra app. Ninguno de esos dos resultados por sí solo demuestra una caída en producción.
