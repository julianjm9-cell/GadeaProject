# Educame · fase 2: prioridades, agentes y herramientas

**6 de diciembre de 2026 · Codex.** Investigación para decidir el trabajo siguiente. Integra los planes de Codex y Claude, las notas del propietario y siete enlaces. No activa encargos, instalaciones, campañas ni despliegues.

## 1. Qué quieres construir

Una fábrica que mejore las apps, produzca juegos, adapte el núcleo a otros públicos y prepare marketing desde LA TERRAZA, mientras tú conservas una visión clara y aprendes cómo funciona.

La prioridad comercial sigue en Profesor Particular, ESO Adultos e Inglés. GADEOS es personal y no debe entrar en campañas. Las otras apps no requieren una ampliación simultánea por el hecho de estar en el catálogo.

El siguiente salto consiste en cerrar este ciclo con evidencia:

```mermaid
flowchart LR
  O[Errores, usuarios y métricas] --> T[LA TERRAZA: una cola]
  T --> I[Codex o Claude: implementar]
  I --> Q[Revisión, pedagogía y pruebas]
  Q --> G[GitHub: versión y recibo]
  G --> D[Hostinger: despliegue autorizado]
  D --> M[Campaña aprobada en Postiz]
  M --> O
```

Una skill enseña un procedimiento; un conector da acceso a un servicio; un agente es un responsable con objetivos y herramientas. Ninguno demuestra por sí solo que un encargo se haya implementado o que una publicación haya salido.

## 2. Estado comprobado y reconciliación de los dos planes

Fuentes internas: [checkpoint común](FASE2-CHECKPOINT.md), [informe inicial de Claude](fase2-informe.md), [reparto y respuestas](relevos/fase2-reparto-claude.md), [cierre de cola](relevos/cola-respuestas-codex.md), [conectores](conectores.md), [guía del propietario](guia-desarrollo-educame.md) y código vigente.

Consulta real de lectura mediante la skill personal de Dots: **6/12/2026, 16:56, hora de Madrid**. El primer intento desde esta copia aislada no encontró la configuración local; el cliente personal, que apunta a la instalación habitual, sí consultó el panel. No fue necesario volver a autorizar Dots.

| Área | Conclusión para el plan actual |
| --- | --- |
| Código y despliegue | Copia local y GitHub coincidían en `a9925d7`. El panel informa Hostinger en `aea678b`, verificado por él el 4/12. Hay diferencia de revisiones; este informe no la despliega ni afirma que haya fallos en producción. |
| Motores | Codex local y Claude Code aparecen disponibles en la consulta real. OpenAI API y Claude API aparecen sin configurar. Es distinto de la IA que puedan usar internamente las apps. |
| Apps | Registro público: Profesor, ESO, Inglés, Diplomator y HazloTú públicos; Universidad +25 y Facturas pausados. GADEOS no se verifica mediante ese endpoint público. |
| Coordinación | Dots utiliza la misma cola. Ya existe evidencia de petición real y respuesta de Claude; no hace falta crear otro chat puente ni otra cola. |
| Cola | Cero lotes activos en el corte. El listado todavía contiene dos propuestas antiguas y una aclaración de Software interesante, aunque esa función tiene entrega posterior en Git. Hay que reconciliar recibos e historial antes de tratar esas entradas como trabajo nuevo. No se modificó la base privada. |
| Skills compartidas | Ya existen ocho en `.agents/skills/`, con sincronización a Claude. No hay que volver a encargar su creación. |
| Perfiles | Existen Mantenimiento, Juegos, Marketing, Adaptación, Revisión, Copiador y Codex directo; también editor de perfiles personalizados. |
| Paridad | El informe inicial de Claude y la tabla antigua del checkpoint todavía hablan de casillas sin marcar. El relevo posterior registra su cierre y pruebas. Mantener esas pruebas; no relanzar trece supuestas averías. |
| CI | El cierre de Linux ya tiene evidencia. Además, `quality.yml` sí contiene una ejecución diaria a las **02:30 UTC**: 03:30 en Madrid en invierno y 04:30 en verano. La frase antigua que decía que no había programación quedó desactualizada. Tener horario configurado no demuestra que la última ejecución haya pasado. |
| Interfaz y vídeo | Teoría de IA, selector de Claude y editor de vídeo con ffmpeg ya están entregados según código y relevo. Software interesante también fue integrado. |
| Operación | SMTP, restauración completa de los datos privados locales, canales sociales autorizados y medición comercial siguen necesitando evidencia de cierre. |
| Postiz | Instalación e integración existen. El checkpoint del 4/12 registró `2.26.0` y una actualización de seguridad pendiente. Este estudio no volvió a inspeccionar el contenedor: comprobar versión y cierre antes de dar ese pendiente por vigente o resuelto. La versión del plugin de Claude no es la del servidor Postiz. |

La reparación de notas informativas que bloqueaban entregas ya está integrada. La fase 2 necesita comprobar el uso continuado y detectar regresiones; no reconstruir el flujo desde cero.

## 3. Qué aportan tus siete enlaces

El lector web no abrió inicialmente Instagram ni el enlace corto. Una consulta HTTP pública permitió seguir Google y recuperar las descripciones OpenGraph de los seis contenidos de Instagram. **Se han leído las descripciones, no visto íntegramente los vídeos ni la diapositiva 3 del carrusel.** Las propuestas de esta tabla son mi interpretación, no funciones demostradas por esos vídeos. No se copiaron cursos, recursos privados ni archivos de terceros.

| Referencia | Contenido que sí pude verificar | Aplicación a Educame |
| --- | --- | --- |
| [Enlace corto de Google](https://share.google/OtJKYazssZnZFpU5J) → [Landris](https://www.landris.ai/) | Landing de una herramienta docente: lecciones, actividades, exámenes, fichas, recursos y adaptación curricular. Consultada también su web pública. | Analizar una entrada por intención: qué quieres preparar, para quién y con qué material. Comparar fichas imprimibles, soluciones y adaptación por nivel. Inspiración de producto; la landing no demuestra la calidad de su contenido ni su eficacia. |
| [Reel DfndlIByap0](https://www.instagram.com/reel/DfndlIByap0/) | Descripción de `infomindshft.ai` que ofrece recursos de efectos para Claude. No identifica en el texto el paquete concreto. | Crear una pequeña biblioteca propia de efectos: acierto, error, recompensa, transición y progreso. No atribuirle una skill concreta sin ver el recurso. |
| [Reel DfltflYzOOt](https://www.instagram.com/reel/DfltflYzOOt/) | Publicación de `davidmadrazo.ia` sobre edición de vídeos con IA y una promoción de su editor. | Mejorar el flujo grabación → corte → subtítulos → clip vertical → aprobación. No prueba que exista una API gratis ni permanente para ese editor. |
| [Reel DeXur-5oF_o](https://www.instagram.com/reel/DeXur-5oF_o/) | Descripción de `sanmunoz.ia` sobre consejos de animación con Claude. | Animaciones ligadas a una acción del juego y con movimiento reducido. Falta ver el vídeo para identificar técnicas o librerías concretas. |
| [Publicación De-ve-sgrVj](https://www.instagram.com/p/De-ve-sgrVj/) | Oferta de formación sobre crear apps con IA y conseguir proyectos. | Tu interés transversal es aprender a entregar productos y reutilizar el núcleo para otros públicos o clientes. Las promesas comerciales del anunciante no se consideran resultados comprobados. |
| [Carrusel DeswuRHjfms, enlace a diapositiva 3](https://www.instagram.com/p/DeswuRHjfms/?img_index=3) | La descripción habla de conversión de archivos arrastrando con Shift; cita a un desarrollador en X. No he verificado la tercera imagen ni el nombre del programa. | Conversión sencilla dentro de LA TERRAZA: imágenes a WebP, vídeo vertical/comprimido y documentos a formatos útiles. No lo clasificaría como automatización de redes: el texto trata de archivos. |
| [Reel DcjrGQxxY7b](https://www.instagram.com/reel/DcjrGQxxY7b/) | La descripción de `carmen_digitalia` menciona Flow, Kling, Hailuo AI, PixVerse y Pika como herramientas de vídeo. | Comparativa práctica con el mismo guion y referencias, frente al editor existente y una plantilla de vídeo. Elegir por resultado utilizable, coste, consistencia y posibilidad real de automatizar. |

La nota «Ver más en Instagram / funcionalidad reels» es ambigua: puede significar aprender más sobre Reels o añadir enlaces hacia Instagram. Conservarla como investigación editorial; no convertirla en un requisito de interfaz inventado.

Las notas de APIs de IA y APIs gratuitas sí se incorporan al bloque de proveedores. Los dos términos que pediste omitir quedan fuera del alcance.

## 4. Qué ya tienes instalado

### Paquete propio, de mayor valor para tu proyecto

| Skill existente | Uso que conviene asegurar en los encargos reales |
| --- | --- |
| `contexto-app` | Cargar preferencias, reglas, funciones y últimas decisiones de la app. |
| `qa-juegos` | Acierto, error, final, recarga, móvil y compatibilidad. |
| `ux-paridad` | Rediseñar conservando acceso a las funciones. |
| `adaptar-app` | Variante para un público nuevo reutilizando el núcleo y separando datos. |
| `campana-app` | Campaña de funciones comprobadas, con destinos y medición. |
| `editor-video` | Montaje con el editor y ffmpeg existentes. |
| `cierre-entrega` | Evidencia, versión, recibo y siguiente paso. |
| `educame-terraza` | Estado y encargos desde Dots usando la cola existente. |

Estas ocho recetas conocen Educame mejor que un catálogo genérico. Hay que evaluar si sus instrucciones se cargan y se cumplen en cada modalidad, no solo contar sus carpetas.

### Plugins y herramientas detectados

La lista real de Claude Code registra siete plugins de proyecto instalados y habilitados: `playwright`, `github`, `frontend-design`, `postiz`, `security-guidance`, `context7` y `commit-commands`. También aparecen `animation-studio` y `video-shotcraft` sincronizados; no se ha evaluado su calidad ni su disponibilidad dentro de los trabajadores de LA TERRAZA.

En esta sesión de Codex ya hay herramientas de Canva, Drive y Notion, entre otras. Eso no equivale a habilitarlas dentro de los procesos CLI que arranca el panel.

**Hallazgo técnico prioritario:** `codex.mjs` inicia el cliente con `--ignore-user-config`; `claude-local.mjs` delimita herramientas y comandos. Por tanto, añadir un MCP en la aplicación nativa no prueba que la cola lo reciba. Tampoco todos los encargos tienen acceso a web, imágenes, navegador o conectores por defecto. La solución es un contrato de capacidades por perfil y motor, con pruebas; conservar los límites útiles y ampliar cada permiso que se necesite.

## 5. Selección de herramientas: cuáles encajan mejor

Selección por ajuste a Educame, reutilización y facilidad de comprobar resultados. No es una clasificación por estrellas. Las recomendaciones nuevas no se han instalado ni ensayado en tus apps durante esta investigación.

### Prioridad inmediata

| Herramienta o skill | Para qué te sirve | Qué haría con ella |
| --- | --- | --- |
| [Playwright CLI y skills, Microsoft](https://github.com/microsoft/playwright-cli) | Navegación, capturas y comprobaciones reproducibles con agentes. Tiene instalación para `.agents/skills` y `.claude/skills`. | Pilotar una tarea y compararla con el MCP ya instalado. Mantener las pruebas Chromium/WebKit existentes; no montar dos recorridos de QA distintos. El navegador debe estar realmente permitido en el trabajador. |
| [Frontend Design, Anthropic](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/frontend-design) | Criterio de interfaz y composición visual. Ya instalado en Claude. | Aplicarlo con la guía Educame y ejemplos aprobados: pocos controles, jerarquía clara, imágenes integradas y móvil. Evaluar la pantalla resultante, no solo que se usó la skill. |
| [GitHub MCP oficial](https://github.com/github/github-mcp-server) | Leer versiones, incidencias, PR y CI. | Reutilizar la integración existente. Exponer lectura útil a cada agente y conservar una única autoridad de integración y subida en la cola. |
| [Context7](https://github.com/upstash/context7) | Documentación de bibliotecas para evitar implementar con APIs desactualizadas. Ya instalado en Claude. | Verificar acceso desde el perfil que programa; preferir documentación oficial de la versión realmente instalada. No sustituye la memoria de tus productos. |
| [Skills de marketing de Corey Haines](https://github.com/coreyhaines31/marketingskills) | Procedimientos de SEO, contenido y medición. Paquete comunitario, no oficial de OpenAI o Anthropic. | Empezar con `seo-audit`, `social` y `analytics`; adaptar sus salidas a `campana-app`. No instalar todo su catálogo ni duplicar Postiz. Los nombres actuales difieren de algunos listados antiguos. |
| [Google Analytics MCP oficial](https://github.com/googleanalytics/google-analytics-mcp) + [Search Console API](https://developers.google.com/webmaster-tools/v1/api_reference_index) | Saber de dónde llegan usuarios y dónde abandonan. Search Console aporta búsqueda/indexación; Analytics aporta comportamiento y conversiones. | Conectar propiedades y empezar con lectura. Instrumentar antes los eventos que falten. El MCP oficial de Analytics sí existe; corregir la recomendación antigua que decía lo contrario. |
| [Sentry Toolkit/MCP](https://github.com/getsentry/toolkit) | Acercar errores y trazas de producción al agente que corrige. | Instrumentar primero apps/backend y asociar app y revisión. Después, acceso de diagnóstico acotado y creación de una incidencia en la cola con evidencia. Un MCP sin datos no detecta los fallos de tus apps. |
| [Postiz API/MCP](https://docs.postiz.com/mcp/introduction) | Integraciones sociales y programación desde agentes. | Usar primero la API de tu instalación que ya integra LA TERRAZA. Verificar actualización, credenciales, perfiles por app y publicación aprobada. La documentación MCP consultada muestra endpoints cloud: no asumir que aceptan directamente claves de tu servidor propio. |

### Segundo grupo: muy útiles cuando exista el caso concreto

| Candidato | Encaje y límite |
| --- | --- |
| [Remotion: skills oficiales](https://www.remotion.dev/docs/agents/skills) | Mi candidato para un piloto de reels repetibles: composición, escenas, rótulos y capturas reales de tus apps. Compatible con agentes como Codex y Claude. Complementa el editor existente. Revisar la [licencia aplicable](https://www.remotion.dev/pricing): la modalidad gratuita contempla individuos y empresas pequeñas bajo sus condiciones; no prometer gratuidad para cualquier futuro servicio. |
| Canva, ya disponible; Figma opcional | Canva para piezas editables y campañas; Figma si necesitas diseñar y revisar un sistema visual antes de implementarlo. No hace falta introducir Figma para cada corrección ni trasladar todo el desarrollo allí. |
| [Skill Creator de Anthropic](https://github.com/anthropics/skills/tree/main/skills/skill-creator) | Medir y mejorar tus propias skills con casos de ejemplo. Codex ya dispone de su creador de skills. Útil para aprender qué instrucciones mejoran de verdad una entrega. |
| [Webapp Testing de Anthropic](https://github.com/anthropics/skills/tree/main/skills/webapp-testing) | Referencia para enriquecer QA con Playwright. Integrar lo útil en `qa-juegos` y `ux-paridad`, evitando una segunda batería que nadie mantenga. |
| [MCP Builder de Anthropic](https://github.com/anthropics/skills/tree/main/skills/mcp-builder) | Para convertir una capacidad concreta de LA TERRAZA en herramienta compartida, si el enlace local actual no basta. Mantener contratos e IDs; no rehacer Dots solo por usar MCP. |
| [Hostinger MCP oficial](https://github.com/hostinger/api-mcp-server) | Administración y consultas adicionales del proveedor. Dispone de conexión remota y OAuth. Evaluarlo cuando aporte algo al SSH y despliegue que ya funcionan; no hace falta sustituirlos. |
| [n8n y su servidor MCP](https://docs.n8n.io/connect/connect-to-n8n-mcp-server.md) | Flujos externos de correos, métricas o entradas de contenido cuando haya un flujo repetido. Opcional. No convertirlo en otra cola de desarrollo ni añadirlo solo para ejecutar una tarea diaria que ya cubre Actions. |
| [Phaser](https://docs.phaser.io/phaser/getting-started/what-is-phaser) | Motor web 2D para un juego especial con escenas, movimiento y objetivos. Es una tecnología de juegos, no una skill. Un piloto aislado permitirá valorar rendimiento, accesibilidad y guardado antes de extenderlo. No portar todos los juegos existentes. |

### Catálogos de agentes que he contrastado

- [wshobson/agents](https://github.com/wshobson/agents): biblioteca comunitaria de perfiles y procedimientos para varios agentes. Seleccionaría referencias de Python/FastAPI, JavaScript, pruebas y revisión; adaptadas a tus rutas y reglas. Sus agentes no quedan conectados a LA TERRAZA por instalarlos en Claude o Codex.
- [Superpowers](https://github.com/obra/superpowers): metodología de planificación, depuración y revisión. No la instalaría completa ahora: introduce su propio proceso, que habría que conciliar con tu cola y con tu preferencia por pedir y ver el resultado. Se pueden evaluar procedimientos concretos por separado respetando su licencia.
- [OpenAI Plugins](https://github.com/openai/plugins): referencia actual para ejemplos de plugins y skills Codex. El [catálogo antiguo `openai/skills`](https://github.com/openai/skills) indica que está deprecado; no basar una instalación nueva en listas antiguas sin comprobar su reemplazo.

Antes de adoptar un paquete: leer instrucciones, licencia y scripts; fijar una revisión, probar un encargo representativo y conservarlo únicamente si mejora resultado, tiempo o coste. No importar en bloque reglas que cambien las tuyas. La búsqueda en el directorio de complementos también localizó opciones de analítica como Metricool/Windsor/Supermetrics; no añadiría otra suscripción o planificador antes de aprovechar Postiz y las fuentes oficiales de medición.

## 6. Equipo: especialización con una única cola

Conservar los perfiles actuales, con cinco áreas responsables. Dots o la coordinación de LA TERRAZA presenta prioridades y estado real; no abre una cola nueva. Codex y Claude son motores intercambiables según disponibilidad, capacidad y resultado observado, no departamentos que solo sepan hacer una clase de trabajo.

| Área | Perfiles existentes | Entrega concreta |
| --- | --- | --- |
| Producto y mantenimiento | Mantenimiento + Codex directo | Fallo reproducido, cambio aplicado, prueba del flujo y recibo. También mejoras de LA TERRAZA. |
| Aprendizaje y juegos | Juegos | Pack con objetivos, mecánicas, bancos de respuestas y resultados claros; cada juego comprobado. |
| Calidad y operación | Revisión | Comprobación independiente de código, soluciones, móvil, persistencia y despliegue. Crea una incidencia cuando encuentra un defecto. |
| Marketing y crecimiento | Marketing + Copiador | Investigación con fuentes → guion → pieza real → destino por app → publicación aprobada → resultado. |
| Adaptación y nuevos productos | Adaptación | Demo privada con un público y un uso definidos, aprovechando componentes y separando datos. |

El revisor pedagógico puede ser una especialidad de Revisión; SEO y Vídeo pueden ser especialidades de Marketing; observabilidad puede pertenecer a Mantenimiento. Crear un perfil nuevo solo cuando tenga trabajo repetido, herramientas distintas y una prueba de éxito. El modelo que genera respuestas no debe ser la única comprobación de su corrección.

### Lo que necesita cada perfil para trabajar mejor

1. Ficha de app: público, objetivo, navegación, funciones, decisiones confirmadas y datos que proteger.
2. Referencias visuales aprobadas, capturas actuales y ejemplos de aceptación/rechazo.
3. Herramientas autorizadas y probadas dentro del motor que ejecuta la cola.
4. Entrada estructurada, alcance, archivos propios, aceptación y presupuesto de tiempo/gasto.
5. Resultado verificable y registro del fallo, no una declaración genérica de completado.
6. Lecciones propuestas a Memoria con su motivo y ejemplo. Consolidar tras confirmación; no reescribir preferencias porque un agente haya improvisado una solución.

Para trabajar a la vez: copias Git aisladas, límites por archivos y una sola integración. Puede repartirse por apps o por tareas independientes; no dos implementadores sobre el mismo contrato compartido sin coordinarlo.

## 7. Inventario completo de líneas de trabajo de fase 2

**R** = petición/interés ya expresado; **P** = propuesta de implementación derivada. Ninguna fila significa que se haya lanzado un encargo.

| ID | Línea | Trabajo concreto que quieres cubrir | Tipo |
| --- | --- | --- | --- |
| F2-01 | Fábrica fiable | Cola única; preguntas respondibles; tareas recuperables; evitar duplicados; progreso comprensible; entrega y recibo real; deshacer; distinguir GitHub, instalación local y Hostinger. | R |
| F2-02 | Dos motores | Codex y Claude desde el panel; selección y reparto; disponibilidad y límites con fecha; fallback conservando contexto e ID; costes API separados del uso de clientes locales. | R |
| F2-03 | Capacidades reales | Matriz motor/perfil/herramienta: archivos, navegador, web, imágenes, GitHub, vídeo y redes. Ensayo desde LA TERRAZA, no solo desde chats nativos. | P |
| F2-04 | Memoria compartida | Estilos, funcionalidades, reglas y decisiones por app; referencias visuales; criterios de aceptación; aprendizajes propuestos; documentación y relevos vigentes sin copiar chats. | R |
| F2-05 | Autonomía gradual | Detectar errores y oportunidades; preparar encargos; generar packs; revisar; entregar; resumir resultados. Rutinas con IDs, límites, recibos y control de efectos externos. | R |
| F2-06 | Corrección educativa | Revisar soluciones, variantes válidas, ambigüedades, instrucciones, explicaciones de error y resultados finales; muestreo docente y regresiones por nivel. | R |
| F2-07 | Juegos con mecánicas | Decisiones, objetivos, progresión, interacción y recompensas; arte integrado; efectos coherentes; varios retos por tema; diversión comprobada con usuarios. No basta añadir un fondo. | R |
| F2-08 | Juego especial y 1 vs 1 | Un juego más avanzado como piloto. Para enfrentamientos: reglas, autoridad del resultado, sesión/código, reconexión y partida completa en dos dispositivos. No se da por hecho que esté implementado. | R |
| F2-09 | Temario y contenido | Más contenido útil de Inglés; edición de temas y juegos desde LA TERRAZA; apuntes visuales; autocorrección; contenido estructurado y versionado; conservar avances. | R |
| F2-10 | UX y diseño por app | Simplificación sin perder funciones, móvil/Safari, teclado y movimiento reducido; estilos alternativos completos; Biblioteca, Práctica y Juegos comprensibles; imágenes que ayuden y aprovechen espacio. | R |
| F2-11 | Producto específico | Profesor: gestión y juego por código. ESO: estudio directo, progreso y escritorio. Inglés: niveles, temario, práctica y ruta visual de juegos. Evaluar mejoras sobre lo ya construido. | R |
| F2-12 | Investigación de referencias | Agente Copiador recibe enlaces, identifica patrones útiles y convierte hallazgos en propuestas con fuentes. Landris y referencias de reels son primeras entradas; no clonar marcas ni atribuirse contenidos ajenos. | R |
| F2-13 | Marketing por producto | Propuesta de valor, público, mensajes, landing, demostraciones verificadas, imágenes, reels, shorts y YouTube; calendario editorial y campañas por app. | R |
| F2-14 | Fábrica audiovisual | Captura real de la app → guion → escenas → voz/subtítulos → formatos → aprobación. Plantillas, personajes/estilo coherentes, reutilización y biblioteca de medios. | R |
| F2-15 | Comparar vídeo con IA | Flow, Kling, Hailuo, PixVerse y Pika de tus notas; editor actual, Google Vids y Remotion como comparación. Medir pieza aceptada, revisiones y coste; distinguir web de API. | R/P |
| F2-16 | Redes por app | Instagram, Facebook, TikTok y YouTube con perfiles asignados a cada producto; Postiz propio, estado OAuth, renovación/revocación, programación y recibos; sin depender del límite de Buffer. | R |
| F2-17 | Medición | Visitas, registro, primera actividad, partida/tema terminado, repetición y abandono por app; campañas con UTM; informe semanal que lleve a una decisión. | R |
| F2-18 | SEO y descubrimiento | Indexación de ESO y resto, sitemap, páginas útiles, enlaces internos, metadatos y datos estructurados; Search Console; consultas y conversiones. Comprobación de Meet separada de Google login e indexación. | R |
| F2-19 | Proveedores de IA | APIs gratuitas y de pago, modelos de texto/código/imagen/audio/vídeo, cuotas, calidad y latencia; selector/fallback por tarea; presupuesto y coste por juego o campaña útil. | R |
| F2-20 | Comunicación | Notificaciones por app ya existentes: comprobar utilidad y alcance; estudiar Gmail, WhatsApp y chatbot para avisos concretos con autorización y preferencias. No montar todos los canales a la vez. | R |
| F2-21 | Operación comercial | SMTP y recuperación; copias locales/VPS y restauración; errores/trazas; rendimiento; permisos, secretos, datos de alumnos, licencias, planes, soporte y límites efectivos. | R/P |
| F2-22 | Núcleo y nuevas apps | Componentes y contratos reutilizables; variantes por público; catálogo con acceso público/privado/pausado; app, landing y redes separadas; demo antes de multiplicar productos. | R |
| F2-23 | Libros y materiales | Libros/cuadernos didácticos automatizados, fichas imprimibles y soluciones; estructura editorial, imágenes, revisión y exportación. No reutilizar contenido defectuoso solo por tener un generador. | R |
| F2-24 | Aprendizaje personal | Teoría accesible con desplegables y práctica: arquitectura, JavaScript/Python, Git, pruebas, bases de datos, Docker/VPS, HTTP/API, OAuth, MCP, skills, agentes, métricas y costes. Asociar cada bloque a algo que puedas comprobar tú. | R |
| F2-25 | Utilidades y software | Software interesante ya existe; ampliarlo con fichas útiles. Conversión de archivos, compresión y formatos dentro del flujo; referencias clasificadas por uso, coste e integración. | R/P |

El inventario reúne tus intereses; no exige implementar veinticinco frentes a la vez. Notion se mantiene aplazado por tu decisión previa. La retirada del dashboard online no se plantea hasta demostrar que LA TERRAZA cubre sus tareas; permanece como respaldo.

## 8. APIs gratuitas y herramientas de vídeo: criterio práctico

Para texto, [Gemini API](https://aistudio.google.com/docs/pricing) ofrece un nivel gratuito en modelos/funciones concretos, sujeto a límites y condiciones. [OpenRouter](https://openrouter.ai/docs/guides/routing/model-variants/free) dispone de variantes `:free`; su disponibilidad y cuotas difieren, y un fallback hacia un modelo de pago sí puede generar gasto. No hay una reserva gratuita e ilimitada que asegure todo tu producto.

El comparador de proveedores debería registrar tarea, modelo, fecha, límite, calidad, latencia, coste y política de datos. Empezar con material ficticio; no enviar datos personales a un proveedor nuevo sin revisar su uso. No programar un cambio de modelo que vuelva a ejecutar una publicación ya realizada.

La suscripción, la sesión local, los tokens registrados y la facturación de una API son indicadores diferentes. La interfaz debe mostrar la fuente y fecha de cada cifra y admitir «sin datos», en vez de calcular un porcentaje inventado.

Sobre vídeo: se consultaron las webs oficiales de [Flow](https://flow.google.com/), [Kling](https://kling.ai/dev), [PixVerse](https://pixverse.ai/en) y [Pika](https://pika.art/). No se generaron vídeos ni se compararon sus resultados; parte de la información pública requiere sesión. Hailuo queda como candidato mencionado por tu referencia, sin evaluación directa completada. No hay base para declarar a uno ganador o gratis para toda la producción.

Mi primer piloto sería un vídeo de 15–25 segundos mostrando un juego real mediante una plantilla reproducible y el editor existente. Después, comparar dos generadores con el mismo encargo si la pieza necesita escenas que no se consiguen con capturas y diseño. Así mides coste por pieza publicable y conservas una demostración fiel del producto.

## 9. Bloques de trabajo eficientes, sin reiniciar lo ya entregado

| Bloque | Trabajo | Cierre verificable |
| --- | --- | --- |
| B0 · Estado y operación | Reconciliar entradas antiguas con recibos; confirmar Postiz y SMTP; restauración local; registrar diferencia de despliegue y revisar CI de la revisión elegida. | Inventario con fecha y responsable; ninguna tarea relanzada por un informe viejo; restauración de ensayo y limitaciones explícitas. |
| B1 · Herramientas y memoria | Ensayo de capacidades en ambos motores; mapa perfil/skills/herramientas; referencias visuales y casos de aceptación por app. | Un encargo acotado de cada motor usa las herramientas necesarias desde la cola y deja evidencia. |
| B2 · Medición y errores | Search Console/Analytics, cinco eventos por app y captura de errores; empezar por una app. | Un usuario de ensayo recorre el embudo y el informe muestra eventos/revisión/destino correcto. |
| B3 · Pack educativo | 4–6 juegos de una app; un motor implementa y otro revisa; muestreo de soluciones, UX y recuperación. | Todos los juegos del pack pasan el flujo, conservan progreso y se prueban con personas. |
| B4 · Campaña del pack | 3–5 piezas, un vídeo reproducible, destinos por app y enlaces medibles. | Borradores revisados, publicación expresamente aprobada, recibos y primera lectura de resultados. |
| B5 · Automatización | Auditoría periódica de errores/uso; propone encargos en la misma cola con límites y deduplicación. | Una semana observada con resultados, fallos recuperables y coste registrado. No se llama autónomo 24/7 a un proceso que necesita tu PC. |
| B6 · Núcleo y expansión | Extraer reutilización demostrada y preparar una demo privada para un público concreto. | Datos separados, mantenimiento razonable y necesidad validada antes de anunciar otra app. |

El B1 de este informe amplía el antiguo bloque de equipo; el B2 reúne medición. Los identificadores se acompañan de su título para evitar confundirlos con las tablas históricas.

### Primeras cinco tareas que propondría

1. **Estado limpio:** recibos de cola e instalación frente a GitHub/Hostinger, pendientes reales y responsable. No ejecutar automáticamente despliegue por estar en esta lista.
2. **Ensayo de capacidades:** mismo cambio pequeño probado con ambos motores; navegador y documentación realmente accesibles; informe de diferencias.
3. **Medir una app:** activar fuentes y cinco eventos; usar los datos para elegir el primer pack. Profesor es un candidato práctico; la elección sigue abierta.
4. **Pack de 4–6 juegos:** mejorar mecánica y resultado; incluir un juego especial solo si no amplía demasiado el piloto.
5. **Campaña de ese pack:** demo real, piezas y seguimiento. Autorizar canales cuando su preparación esté confirmada.

### Horizonte de seis meses

| Mes | Resultado | Qué aprendes tú |
| --- | --- | --- |
| 1 | Estado fiable, capacidades, medición y primer pack/campaña. | Git, versiones, API, OAuth, pruebas y embudos. |
| 2 | Packs repetibles y revisión educativa. | Modelos de datos, estado de un juego, persistencia y accesibilidad. |
| 3 | Producción audiovisual y campañas semanales medidas. | Guion, diseño, edición, SEO, atribución y experimentos. |
| 4 | Automatización acotada y reutilización basada en lo repetido. | Colas, reintentos, observabilidad, tareas programadas y contratos. |
| 5 | Una adaptación privada o nueva app validada. | Arquitectura modular, separación de datos y prueba de una propuesta. |
| 6 | Escalar las partes con buenos resultados y revisar costes. | Capacidad, operación, presupuesto, calidad y decisiones de negocio. |

## 10. Cómo saber si la fábrica está mejorando

Medir entregas aceptadas, tiempo hasta un cambio comprobado, reintentos/duplicados, defectos reabiertos, coste por pack útil y primera actividad/repetición por app. Para campañas, piezas publicadas y conversiones atribuibles; las visualizaciones solas no bastan.

Un ensayo pequeño de una herramienta debería dejar: versión probada, tarea, motor, herramientas usadas, resultado, duración, coste conocido o «sin datos», límites y decisión de conservar o retirar. Primero probar las herramientas ya instaladas. No se han instalado catálogos ni activado automatizaciones a raíz de este documento.

## 11. Alcance y evidencia de esta investigación

- Se revisaron planes, relevos, reglas, perfiles, adaptadores CLI, catálogo de skills y workflow. Se hizo `git fetch` y se consultó la bitácora.
- Se consultó la lista real de plugins de Claude, el directorio de complementos disponible y el manual oficial de Codex, además de las fuentes primarias enlazadas.
- Se recuperaron los siete enlaces con las limitaciones indicadas. No se validan promesas de anuncios ni se supone haber visto medios que no se inspeccionaron.
- Se consultó el estado real de LA TERRAZA con el cliente personal de Dots. No se enviaron encargos, tocaron credenciales ni alteraron estados privados.
- Este documento actualiza el mapa de decisiones. No certifica todos los juegos, no repite pruebas de producto ni certifica una revisión nueva de CI. Las evidencias de entregas anteriores permanecen en sus relevos.

Para el siguiente agente: leer este inventario y consultar estado antes de ejecutar. Elegir un bloque por nombre, comprobar su evidencia previa y conservar la cola única. La publicación y el despliegue mantienen las reglas de la [guía](guia-desarrollo-educame.md).
