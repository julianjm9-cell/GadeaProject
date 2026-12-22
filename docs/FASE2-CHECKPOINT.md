# Educame · checkpoint común y hoja de ruta de la fase 2

**21/12/2026** · [ESO Adultos · juegos y repaso](relevos/eso-juegos-2026-12-21.md). Sobre `39beed1`, los tres juegos de los 65 temas conservan la partida y permiten repasar los fallos. Parejas tiene 260 asociaciones propias. La verificación en el VPS se registra por separado.

**21/12/2026** · [ESO Adultos · seguimiento y repaso](relevos/eso-repaso-2026-12-21.md). Exámenes publicados en `6582647`. La revisión siguiente conecta los errores de los tests y los mini retos con las sesiones diarias, las lecciones y las estadísticas. La publicación tiene su propio recibo.

**20/12/2026** · [ESO Adultos · exámenes y simulacros](relevos/eso-examenes-2026-12-20.md). Teoría publicada en `e1cac7e`. La revisión de exámenes incorpora ejercicios de desarrollo para los 65 temas, tres modelos con soluciones y revisión de tests desde Historial. La publicación se comprueba por separado.

**19/12/2026** · [ESO Adultos · teoría y práctica](relevos/eso-teoria-2026-12-19.md). La base `46c2b90` se publicó con copia verificada. La siguiente revisión sustituye las plantillas de 160 lecciones y actualiza las explicaciones, los errores frecuentes y los apuntes de apoyo.

**16/12/2026** · [ESO Adultos · 45 unidades](relevos/eso-unidades-2026-12-16.md). Los retos rápidos de `2cf16f1` se publicaron con copia y verificación. La revisión de los mini retos y tests de las lecciones tiene su propia comprobación y su despliegue es independiente.

**16/12/2026** · [ESO Adultos](relevos/eso-practica-2026-12-16.md) · Se verificó `b1a3f47` en Hostinger. La siguiente revisión sustituye los 44 retos que preguntaban por el índice. Falta observar una sesión real con una persona adulta.

**16 de diciembre de 2026** · [Cuentas y restauración](relevos/piloto-cuentas-2026-12-14.md) verificadas en la publicación `14b949f`. Gmail queda aplazado por decisión del propietario. En paralelo al piloto docente se ha [ensayado ESO en ordenador y móvil](relevos/eso-retomar-2026-12-16.md) con una cuenta ficticia.

**14 de diciembre de 2026** · [Cierre técnico y verificación](relevos/educame-reencauzar-2026-12-13-cierre.md). [Piloto preparado para un docente](PILOTO-PROFESOR.md). Activación SMTP pendiente de comprobar la entrega real.

**13 de diciembre de 2026** · [Diagnóstico, prioridades y prueba con Profesor Particular](PLAN-EDUCAME.md). Publicación verificada en `d0b97b9`. Los cortes anteriores se conservan como historial. Las propuestas de herramientas siguen pendientes de una necesidad de producto que las justifique.

**Actualización del 10 de diciembre:** [cierre de LA TERRAZA, IDs y evidencia para ambos agentes](relevos/terraza-alineacion-2026-12-10.md). Recuperados los encargos, corregidos los avisos antiguos y comprobado el panel local. Después se desplegó `284fff6` con autorización del propietario y se confirmó la sincronización (recibo `6798d041-3080-4fdc-b71a-b8c65532bcc3`, etiqueta `hostinger-sincronizado-2026-12-10`). La [corrección del acceso de HazloTú](relevos/hazlotu-acceso-origen-2026-12-10.md) es posterior y conserva su propio despliegue. Las propuestas de esta hoja de ruta conservan su propio alcance.

**HazloTú, contraseña única:** [cambio y comprobaciones](relevos/hazlotu-clave-unica-2026-12-10.md). El acceso y los editores administrativos comparten una clave; el despliegue y la configuración efectiva conservan su propio recibo.

**Corte histórico: 4 de diciembre de 2026. Codex, incorporando el trabajo y el informe de Claude.**

**Actualización del 6 de diciembre:** consultar el [inventario de fase 2 y herramientas](FASE2-INVENTARIO-Y-HERRAMIENTAS-2026-12-06.md) para el estado posterior, los enlaces del propietario, las capacidades reales de los agentes y las prioridades reconciliadas. Los datos operativos de este corte histórico no acreditan el estado actual. La consulta del 6/12 encuentra GitHub/local en `a9925d7` y Hostinger en una revisión anterior.

Este es el punto de entrada para el propietario y ambos asistentes. Distingue lo comprobado, lo pendiente y las propuestas. **Escribir una propuesta aquí no instala una herramienta ni activa una automatización.** El [informe de Claude](fase2-informe.md) se conserva como antecedente; algunos de sus pendientes quedaron resueltos después de redactarlo.

## 1. Dónde estamos, en lenguaje sencillo

Tienes tres productos educativos principales y una fábrica local para desarrollarlos. **La base permite trabajar y publicar cambios; todavía no es una fábrica autónoma funcionando las 24 horas.**

- **Profesor Particular, ESO Adultos e Inglés:** publicados, con acceso, contenido, juegos y guardado. Son el foco comercial recomendado.
- **LA TERRAZA:** programa de tu ordenador para pedir encargos, editar contenido, gestionar productos, consultar cambios y desplegar. Ya llama a Codex y Claude Code con tus sesiones.
- **GitHub:** código común, reglas, pruebas y relevos. No guarda las conversaciones privadas ni sustituye las bases de datos.
- **Hostinger:** ejecuta las apps, su API, los datos y Postiz aunque tu PC esté apagado.
- **Postiz:** instalado y accesible, pero sin las cuatro redes autorizadas. Actualizado a `v2.26.1` el 22-12-2026. El fabricante tiene versiones de seguridad posteriores (`v2.30.1`), pendientes de decisión del propietario.

La fase 2 debería cerrar un ciclo repetible: **detectar una necesidad → encargo → implementación → comprobación → publicación → medir si mejora**. Multiplicar agentes o apps antes de cerrar ese ciclo añadiría más cosas que controlar.

### La referencia que evita volver a perderte

La última base funcional verificada de este corte es **`8940f6b`**, etiquetada **`fase-2-ci-verificada-2026-12-04`**. Coinciden GitHub, la instalación local principal y la revisión pública/verificada del VPS. Un commit posterior que solo cambie documentación no añade funciones a las apps.

| Comprobación | Resultado y alcance |
| --- | --- |
| [CI Linux 47317557677](https://github.com/julianjm9-cell/GadeaProject/actions/runs/47317557677) | Los cinco trabajos aprobados: unitarias, estudio, gestión, backend/seguridad y agregado de navegador. |
| Unitarias | 229 aprobadas; sin omisiones ni cancelaciones. |
| Navegador | 39 pruebas de estudio, 40 de gestión y 9 adicionales de ruta WebKit; contactos de anuncios en Chromium y WebKit. |
| Backend e interfaces | 539 pruebas de backend y 56 de interfaces; dependencias Python sin vulnerabilidades conocidas en esa comprobación. |
| Despliegue real | Completado desde LA TERRAZA. Recibo `4c38051e-5a81-460a-bbf1-a7223bc9d536`; versión pública y verificada `8940f6b`. |
| Operación del VPS | `operation_check` informa `ok: true`; trabajador y copias recientes. Persiste correo saliente pendiente. |

Las pruebas usan datos ficticios y API de ensayo. El despliegue, salud, versión y recursos públicos sí se comprobaron en producción. **CI verde no certifica que cada pregunta sea pedagógicamente perfecta, ni reemplaza probar un iPhone real o medir capacidad con usuarios.**

## 2. Tu arquitectura y dónde vive cada cosa

```mermaid
flowchart TB
  U[Tu encargo] --> T[LA TERRAZA · tu PC]
  T --> Q[Cola y memoria local]
  Q --> C[Codex o Claude · copia Git aislada]
  C --> G[GitHub · código y pruebas]
  G --> D[Despliegue desde Operación]
  D --> H[Hostinger · apps, API y datos]
  T --> A[Gestión · misma API del dashboard]
  A --> H
  T --> P[Postiz · redes por app]
  P --> R[Cuentas sociales autorizadas]
```

| Lugar | Qué contiene | Cuándo lo usas |
| --- | --- | --- |
| Acceso directo **LA TERRAZA**, `http://127.0.0.1:4317` | Panel local. Instalación principal: `C:/Users/julia/Desktop/BUILD`. | Tu lugar habitual de trabajo; no es una web pública ni otro VPS. |
| `.educame-agents/` de esa instalación | SQLite, conversaciones, adjuntos, recibos y conexiones privadas según el módulo. | Hay que conservarlo para recuperar el trabajo local. Exportar Memoria no equivale a copiarlo entero. |
| `julianjm9-cell/GadeaProject`, rama `main` | Fuentes, instrucciones, documentos y pruebas compartidos. | Saber qué cambios están integrados y recoger trabajo del otro asistente. |
| `/opt/educa-suite` en el VPS | Producción: Docker, FastAPI, PostgreSQL, documentos y copias; Caddy sirve HTTPS. | Publicar una revisión y comprobar su recibo. |
| `https://educame.tech/admin-dashboard/` | Administración online de respaldo. | Sigue disponible y comparte los datos con Gestión de LA TERRAZA. |
| Postiz en `https://srv1966580.hstgr.cloud`, `/opt/postiz` | Programación social, base y medios propios. | Marketing una vez autorizadas las cuentas; servicio separado de Educame. |

**Con el PC apagado:** las apps y lo ya programado en Postiz siguen funcionando. Los encargos de los clientes locales necesitan el PC y el proceso de LA TERRAZA encendidos. GitHub Actions trabaja fuera del PC. Una futura rutina cloud necesita su propio acceso al repositorio y conectores; no recibe automáticamente tu carpeta privada local.

## 3. Qué puedes hacer ya desde LA TERRAZA

| Acción | Estado real | Límite que conviene entender |
| --- | --- | --- |
| Pedir cambios generales, de una app o del panel; adjuntar imágenes | Disponible: cola persistente, implementación, revisión, comprobaciones y subida automática a GitHub. | Un fallo conserva el trabajo y requiere atención; no significa que todo encargo posible esté resuelto de antemano. |
| Usar Codex o Claude Code | Ambos clientes locales informan sesión lista. Reparto automático o elección explícita. | Comparten reglas, contexto del encargo, Git y relevos; no una conversación ilimitada entre dos programas. |
| Consultar uso | Lecturas de Codex y contadores de Claude cuando el proveedor los informa. | Tokens consumidos por Claude no equivalen a su saldo restante. No hay un porcentaje universal comparable entre suscripciones y API. |
| Crear y modificar agentes | Ya existe editor y perfiles personalizados; el código contempla hasta 24 personalizados. | No hay que reconstruir el botón. Asociar perfiles y skills compartidas sigue siendo una propuesta. |
| Editar temas, preguntas, soluciones y textos | Contenido cataloga las fuentes y permite correcciones exactas o encargos contextualizados. | Una pieza no siempre es un tema entero. Reglas, imágenes y estructuras calculadas pueden necesitar implementación. |
| Gestionar acceso, usuarios, licencias, IA y avisos | Gestión comparte API con el dashboard; Apps cambia estados efectivos. | Requiere sesión administrativa. La sesión de Codex no concede administración. |
| Editar GADEOS | Editor conectado para planning, claves y pruebas guardadas. | Configuración efectiva del servidor, distinta de editar valores iniciales en Git. |
| Revisar GitHub, desplegar y deshacer | Historial, revisión fija y despliegue SSH probados realmente. | Deshacer código no restaura automáticamente datos. GitHub y Hostinger tienen recibos distintos. |
| Programar publicaciones | Integración Postiz por app, con recibos y prevención de duplicados. | Hoy hay **cero canales de Postiz autorizados**. No se ha probado una publicación real en esas cuatro redes. |
| Vídeo y Search Console | Los adaptadores existen. | **Runway y Google/Search Console no están configurados** en el panel. |

Las API de OpenAI y Claude de **LA TERRAZA** tampoco están configuradas; sus clientes locales sí están listos. Esto **no demuestra** que la IA de los alumnos esté desconfigurada: la configuración de IA de las apps se administra por separado en Gestión.

El adaptador actual de **Copiador con Claude API** rechaza la investigación de enlaces sin herramienta de búsqueda. Codex y la búsqueda de OpenAI tienen su recorrido de investigación. Es una diferencia de herramientas que B2 debe comprobar, no una prueba de que un modelo sea peor. Conectar un MCP al programa nativo no garantiza que la cola lo permita o lo use.

## 4. Inventario de todos tus productos

Estados contrastados con el registro del servidor y su disponibilidad pública. No se han cambiado pausas ni cuentas durante esta revisión.

| Proyecto | Situación | Qué conservar y siguiente paso |
| --- | --- | --- |
| **Profesor Particular** | Público. Temario, actividades, alumnos, acceso por código, juegos, resultados y recuperación. | Foco comercial inicial recomendado. Los 61 juegos públicos destacados tienen tablero; los 15 formatos avanzados editables son otra categoría. Revisar un pack pequeño y sus resultados antes de ampliar. |
| **ESO Adultos** | Público. 65 temas, práctica, misiones, exámenes, apuntes, progreso y escritorio. | Las 65 misiones tienen escena y corrección; muchas comparten patrones. Los motores únicos por tema son ampliación, no 57 implementaciones olvidadas. Validar comprensión y utilidad con adultos. |
| **Inglés** | Público. Temario, Juegos en ruta, Práctica y Biblioteca, B2/C1/C2 y guardado por nivel. | Las pruebas actuales recorren 30 lecciones y 19 misiones; no usar cifras antiguas de 18/10. Listening B2 es práctica original; no prometer equivalencia a examen oficial completo ni cobertura exhaustiva C1/C2. |
| **Diplomator** | Público, con idioma/sesión, práctica e informes/exportación. | Secundario: no recibió en este corte la misma auditoría manual que los tres principales. Su prueba bilingüe específica no está en toda la selección ordinaria de CI. |
| **Universidad +25** | Pausado. Código y contenido conservados. | Mantener aparcado hasta que tenga objetivo y revisión propios. |
| **Facturas OCR** | Pausado. Documentos, procesamiento y revisión. | Otro ámbito de producto; necesita muestras y comprobación propias antes de ofrecerlo comercialmente. Backend probado no significa exactitud general del OCR. |
| **HazloTú** | Público según disponibilidad. | Tiene entrada y reglas de acceso; aquí no se acredita un producto completo comparable a los tres principales. Decidir su papel antes del marketing. |
| **GADEOS / Juegos del Hambre** | Actualmente pausado en el registro del servidor. Producto personal con cuentas de tributo. | Conservar privacidad, material personal y recorrido de diez pruebas. No incluirlo en campañas ni publicar sus imágenes como demo educativa. |
| **Apps nuevas** | Existe creación de espacios, cuentas y subchats App/Landing/Redes. | Un contenedor de app no genera automáticamente un negocio acabado. El adaptador necesita público, contenido, reglas, identidad y validación. |

**Juegos:** hay avances reales en escenas, objetos, táctil y guardado. La deuda útil para fase 2 es mejorar mecánicas, variedad y feedback con una muestra evaluada. No conviene reiniciarlos ni pedir otra renovación global sin medir cuáles fallan o aburren.

## 5. Qué queda de la fase 1

**Cerrado** = evidencia disponible. **Configuración** = requiere credenciales o decisión. **Validación** = falta prueba registrada. **Propuesta** = ampliación, no corrección ya entregada.

| ID | Estado | Pendiente o cierre | Siguiente acción y prueba de salida |
| --- | --- | --- | --- |
| F1-01 | Cerrado | CI Linux, arrastre de Inglés, navegación WebKit y sesiones tardías. | Conservar [evidencia](relevos/ci-linux-cierre.md) y CI verde en cambios nuevos. |
| F1-02 | Cerrado | SSH, despliegue real y sincronización de `8940f6b`. | No volver a pedir autorizar la misma clave ni marcar pendiente aquel despliegue. |
| F1-03 | Cerrado | Relevo real con Claude, firmas y bitácora. | Claude `5cd0fcf` está integrado y las correcciones posteriores lo conservan. |
| F1-04 | Configuración | **SMTP pendiente, confirmado ahora por el VPS.** Alta por correo y recuperación por enlace desactivadas. | Configurar remitente y transporte; probar entrega, enlace caducado y recuperación con buzón de ensayo. Google y cuentas existentes siguen disponibles. |
| F1-05 | Acción prioritaria | **Hecho el 22-12-2026: Postiz corre `v2.26.1`.** Quedan versiones de seguridad posteriores, hasta `v2.30.1`. | Copia, actualización acotada y comprobación de login, API, canales y restauración. Copia restaurada en una base de prueba; login, API y datos comprobados. Sin canales todavía. [Aviso oficial](https://github.com/gitroomhq/postiz-app/releases/tag/v2.26.1). |
| F1-06 | Configuración | Postiz accesible, pero clientes OAuth Instagram/Facebook/TikTok/YouTube sin configurar y cero canales autorizados. | Autorizar cuentas y asignarlas a cada app; publicar una pieza expresamente aprobada y guardar recibo. Buffer conserva una conexión anterior; no prueba el alta de estas redes en Postiz. |
| F1-07 | Cerrado posteriormente | Claude registra el cierre de paridad en el [relevo del reparto](relevos/fase2-reparto-claude.md), con pruebas. | Conservar [rediseno-paridad.md](rediseno-paridad.md) y comprobar regresiones en cambios nuevos; no relanzar el pendiente histórico de trece pantallas. |
| F1-08 | Validación | Copias del VPS y ensayo de restauración aislada existentes. No consta restauración completa ensayada del entorno privado de LA TERRAZA. | Restaurar cola, adjuntos, memoria y conexiones en entorno de ensayo; comprobar claves de descifrado y ausencia de duplicados. Añadir copia fuera del equipo/VPS si no existe. |
| F1-09 | Validación | El propietario comunicó que las apps funcionaban. Persisten notas antiguas sobre Google, micrófono, OCR y dispositivos reales. | No repetirlas como fallos actuales: consolidar su prueba aceptada y registrar una sesión breve en iPhone/iPad real y medios reales de Inglés. WebKit automatizado no es un iPhone físico. |
| F1-10 | Editorial | No hay certificación docente externa de todos los bancos de preguntas. | Muestreo por nivel/asignatura con docente; registrar preguntas ambiguas, explicaciones y variantes válidas. Abrir catálogos no sustituye esa revisión. |
| F1-11 | Medición | Search Console no conectado; no se acredita indexación completa, embudo por app ni Meet aprobado para todos los usuarios. | Conectar propiedad, medir altas/partidas y revisar Meet en su consola. Meet, Google login e indexación son autorizaciones y problemas diferentes. |
| F1-12 | Operación comercial | No consta medición de carga ni presupuesto efectivo de proveedores para crecimiento amplio. | Definir alertas, coste por tarea, tarifas y ensayo gradual. El presupuesto informado de IA es 0: no interpretarlo como un límite de gasto ya aplicado por el proveedor. |
| F1-13 | Decisión comercial | Condiciones de venta, soporte, responsables y documentación de privacidad dependen de la oferta real. | Completar datos del negocio antes de cobrar o hacer promesas comerciales; los textos técnicos no prueban esos acuerdos. |

La salud del corte es buena, pero **no sería correcto afirmar que no queda absolutamente nada**: correo y autorización social necesitan cierre; restauración local y validación de producto necesitan evidencia. La paridad se cerró posteriormente en el relevo de Claude; otras ideas pertenecen a la fase 2. Contrastar estos estados con la actualización del 6 de diciembre antes de abrir encargos.

### Tus ideas anteriores que siguen siendo propuestas

| Idea del historial | Situación y destino |
| --- | --- |
| Mejorar apps y generar juegos periódicamente | Hay implementadores por encargo. Falta un piloto programado con selección, límites, recibos y medición. B2/B3. |
| Agente de marketing y redes por app | Existen perfil y Postiz. Falta un ciclo real pieza → publicación → resultado. B4. |
| Copiador de competidores | Perfil existente; fuentes públicas e ideas adaptadas. No equivale a entrar en cualquier red privada ni copiar contenido ajeno. |
| Creador/adaptador de apps | Perfil y creación de espacios existentes. Falta una demo completa evaluada y contrato reutilizable de contenido. B6. |
| Juegos 1 contra 1 | No se acredita modo competitivo completo con reconexión y puntuación de servidor. Es proyecto separado; las sesiones por código no lo demuestran. |
| Avisos Gmail/WhatsApp/chatbot | Las notificaciones internas existen. No equivalen a canales externos autorizados e integrados. Aparcar hasta concretar un flujo útil. |
| Más reels, YouTube y libros didácticos | Pueden ser encargos; falta producción recurrente aprobada y medida. B4 y después exportaciones. |
| Cambiar modelos cuando uno se agota | Hay selección/reparto al arrancar. No se acredita conmutación universal sin duplicar operaciones o cambiar proveedor a escondidas. Requiere política explícita y pruebas de fallos. |
| Notion como centro de mando | Se aplazó a petición del propietario. Puede ser espejo editorial; no hace falta otra cola ahora. |

## 6. Agente, skill y conector: qué cambia cada uno

| Concepto | Explicación | Ejemplo |
| --- | --- | --- |
| Motor | Quién realiza el trabajo. | Codex local, Claude Code o API elegida. |
| Agente/perfil | Qué responsabilidad recibe. | Juegos o Marketing. No exige otra suscripción por rol. |
| Skill | Procedimiento reutilizable con instrucciones y recursos. | Cerrar un pack comprobando error, acierto y recarga. |
| MCP/conector/API | Acceso a una herramienta externa autorizada. | GitHub, Analytics o Postiz. |
| Automatización | Qué despierta un trabajo. | Horario, evento de GitHub o botón. |
| Contexto/memoria | Preferencias, estado y referencias al empezar. | Guía, ficha de la app y decisiones aceptadas. No es entrenar un modelo nuevo. |

**Una conexión de esta sesión de Codex no queda automáticamente conectada en Claude ni en el adaptador de LA TERRAZA.** Hay que comprobar configuración, permisos y una llamada real desde cada recorrido. Los motores API de la fábrica tienen sus propias herramientas; no heredan todos los plugins del escritorio.

## 7. Equipo propuesto: aprovechar lo que existe

Ya hay siete perfiles: Mantenimiento, Juegos, Marketing, Adaptación, Revisión, Copiador y Codex directo. Recomiendo **cinco responsabilidades habituales**, con los otros dos como apoyo, en vez de veinte agentes nuevos.

El motor de lotes define hasta seis encargos y dos ejecuciones en paralelo. Siete perfiles no significan siete procesos permanentes ni siete máquinas trabajando con el PC apagado.

| Rol | Qué implementa | Entrega concreta | Skill que consolidar |
| --- | --- | --- | --- |
| Mantenimiento y operación | Fallos de una app o del panel. | Corrección, prueba y resultado visible. | Diagnóstico, recuperación y cierre. |
| Juegos y contenido | Packs de 4–6 actividades sobre motores existentes; también mejora resultados. | Mecánica, soluciones, explicaciones, arte integrado y partida completa. | QA didáctico y visual por nivel. |
| UX y calidad — perfil Revisión | Revisa y puede corregir defectos acotados de interfaz, accesibilidad o pruebas. | Capturas, recorrido y fallos resueltos; no solo «parece bien». | Paridad y revisión independiente. |
| Marketing y crecimiento | Landings, demos y piezas de funciones verificadas. | Borradores por app, destinos, calendario y métrica. | Campaña, SEO y producción de vídeo. |
| Adaptación de productos | Una demo privada para un público concreto. | Reutilización, identidad/progreso separados y decisión de producto. | Adaptar sin duplicar el núcleo. |

**Copiador** alimenta investigación. **Codex directo** resuelve encargos generales. El supervisor inicial debería ser una rutina de seguimiento, no otro agente con permiso para reescribir todo.

Los implementadores pueden usar motores compatibles. Elegir Codex o Claude con un banco medido de encargos —calidad, tiempo, coste y recuperación— es más fiable que proclamar uno «siempre mejor». Para una entrega importante, una segunda pasada o el otro motor aporta más que aprobar el resumen del autor.

## 8. Skills investigadas y cuáles adoptaría

Crearía un pequeño paquete **Educame**, con fuente única versionada y adaptación a los directorios que lee cada cliente. Codex admite `.agents/skills`; Claude documenta `.claude/skills`. El formato compartido no garantiza los mismos permisos, hooks, modelos o subagentes. [Codex](https://developers.openai.com/codex/concepts/customization) · [Claude](https://code.claude.com/docs/en/skills) · [estándar Agent Skills](https://agentskills.io/home).

| Fuente | Utilidad | Recomendación |
| --- | --- | --- |
| Skills propias Educame | `contexto-app`, `qa-juegos`, `ux-paridad`, `campana-app`, `cierre-entrega` y `adaptar-app`. | Primera prioridad: tus preferencias, datos y pruebas. Verificar que ambos clientes las cargan. |
| [Microsoft Playwright CLI + skills](https://github.com/microsoft/playwright-cli) | Explorar flujos, guardar capturas y convertirlos en pruebas. Microsoft lo recomienda para agentes de código por su uso de contexto. | Piloto QA. Mantener las pruebas Playwright actuales; MCP como alternativa de exploración persistente. |
| [Anthropic Skills](https://github.com/anthropics/skills) | `frontend-design`, pruebas web y documentos. | Adaptar a cada app y a tus reglas de simplicidad. Revisar licencia por pieza y probar solo lo necesario. |
| [Marketing Skills de Corey Haines](https://github.com/coreyhaines31/marketingskills) | Copywriting, CRO, SEO y medición. Biblioteca comunitaria MIT, no servicio de métricas. | Tomar 2–3 procedimientos; no instalar todas sus integraciones ni asumir sus herramientas comerciales. |
| [OpenAI Plugins](https://github.com/openai/plugins) | Ejemplos oficiales para web, diseño, documentos y vídeo. | Catálogo actual: `openai/skills` está deprecado y remite aquí. Elegir paquetes compatibles; no migrar el proyecto por una skill. |

Cada skill debe indicar **cuándo usarla, qué conserva, archivos permitidos, comprobaciones y recibo**. Su primera prueba debe hacerse desde LA TERRAZA, no solo desde un chat nativo con más herramientas.

**Actualización de Claude (4 de diciembre, tarde):** el paquete ya existe. Fuente única en `.agents/skills/` (contexto-app, adaptar-app, qa-juegos, ux-paridad, campana-app, cierre-entrega, editor-video, más `educame-terraza` de Codex); `npm run skills` lo copia a `.claude/skills/` y `tests/educame-skills.test.cjs` falla si difieren. Plugins de Claude del proyecto y conectores en [conectores.md](conectores.md). Falta la primera prueba de cada skill desde un encargo de LA TERRAZA.

**Otras entregas de Claude en ese corte:** editor de vídeo local con agente (Vídeo → Editor de vídeo · agente; ffmpeg instalado; plan con Claude Haiku o Codex; subtítulos solo con clave de OpenAI API), módulo de teoría «Tu fábrica de IA» (10 lecciones), modelo Haiku en Claude local, paridad del rediseño cerrada salvo credenciales del propietario y revisión nocturna del CI (`schedule` en `quality.yml`, solo informa). Despliegue 39309d7 en Hostinger con confirmación del propietario (recibo 5c2799cb).

## 9. Conectores investigados: orden práctico

| Prioridad | Herramienta y fuente primaria | Qué aporta | Situación o requisito |
| --- | --- | --- | --- |
| Ahora | [GitHub MCP oficial](https://github.com/github/github-mcp-server) o `gh` | Logs, PR, revisión y recibos. | Git y CI ya funcionan. Codex leyó logs mediante conector. No está acreditada idéntica conexión de Claude. `gh` es comodidad, no requisito para publicar con Git. |
| Ahora | Playwright CLI/skills; [MCP de Microsoft](https://github.com/microsoft/playwright-mcp) si hace falta | Pruebas visuales y exploración. | Playwright ya está instalado para pruebas. Verificar un recorrido QA desde ambos clientes. |
| Tras actualizar Postiz | [API/MCP de Postiz](https://docs.postiz.com/mcp/introduction) | Borradores, reglas, programación y recibos. | REST propio ya existe. No enviar la clave privada de tu instancia a un endpoint cloud por asumir compatibilidad. Verificar versión, instancia, permisos y herramientas autoalojadas. |
| Primera campaña | [Search Console API](https://developers.google.com/webmaster-tools/v1/api_reference_index) | Consultas, páginas, clics e indexación. | Adaptador existente, sin autorizar. Aprovecharlo antes de otro servidor comunitario. HTTP 200 no significa indexación. |
| Medición | [Google Analytics MCP](https://github.com/googleanalytics/google-analytics-mcp) | Informes y embudos GA4. | Repositorio de Google Analytics. Empezar con lectura; requiere propiedad, acceso y eventos. No se acredita GA4 integrado en LA TERRAZA actual. |
| Operación | [Hostinger MCP oficial](https://github.com/hostinger/api-mcp-server) | VPS, DNS y operaciones de cuenta. | SSH y despliegue funcionan. MCP es opcional; tiene acciones amplias. Autorizar OAuth y acotar funciones. No se verificó aquí la conexión de Claude que mencionaba el informe anterior. |
| Observación real | [Sentry MCP](https://mcp.sentry.dev/) | Consultar errores y relacionarlos con una revisión. | Primero instrumentar la app evitando datos privados; después MCP por proyecto. Sin SDK/eventos no detecta fallos por sí solo. |
| Si hay fricción | [Context7](https://github.com/upstash/context7) | Documentación de librerías. | Útil si ahorra consultas; no es memoria de Educame. |
| Opcional editorial | Canva/Figma, Drive y Notion | Piezas, prototipos y documentación. | Disponibles como ecosistemas de conectores, pero no se acredita integración en la fábrica. Mantener Notion aplazado si duplica el panel. |

**No añadiría ahora** otra cola con n8n/CrewAI/LangGraph, otro servidor social o una reescritura React/Next. Primero probaría un ciclo completo con lo existente. Un conector de código abierto no elimina cuotas, costes o revisión de cuenta del servicio.

## 10. Cómo automatizar sin volver al caos

El workflow de calidad se activa con `push`, PR, manualmente y, tras la entrega de Claude, con una programación diaria a las **02:30 UTC** (`30 2 * * *`): 03:30 en Madrid en invierno y 04:30 en verano. Solo informa; no despliega. Hay que consultar el resultado de cada ejecución, no deducirlo de que el horario esté configurado.

| Trabajo | Dónde | Primer resultado |
| --- | --- | --- |
| Implementar con contexto y sesiones de tu PC | Cola de LA TERRAZA, PC encendido. | Encargo con ID, copia, motor, pruebas y recibo. |
| Pruebas programadas y salud | GitHub Actions o tarea adecuada del VPS. | Informe de fallo, no publicación automática de código. |
| Auditoría/revisión periódica cloud | Tarea de Claude, si la cuenta la tiene habilitada y recibe repositorio/conectores. | Incidencia o propuesta acotada en la cola. |
| Codex sobre archivos locales | Aplicación abierta y ordenador encendido para trabajo local. | Resultado guardado; no asumir acceso a esa carpeta desde cloud. |
| Campaña aprobada con PC apagado | Postiz en el VPS. | Publicación confirmada por el proveedor. |

Las [tareas programadas de Claude](https://code.claude.com/docs/en/routines) admiten horario, API y GitHub. Las [tareas de Codex/ChatGPT](https://learn.chatgpt.com/docs/automations?surface=app) distinguen ejecución local y superficies cloud. Comprobar plan, permisos y conexiones de la cuenta; este informe no activa rutinas.

Para un futuro botón «hazlo todo», cada flujo necesita entrada concreta, app, ID único, pasos persistidos, dependencias, límite de gasto/tiempo, salida comprobable y forma de detener o deshacer. Publicación de código, despliegue, gestión y redes son acciones distintas; la interfaz puede simplificarse sin fingir que son la misma.

## 11. Bloques eficientes de fase 2

Propuestas para elegir, **no encargos lanzados**. Las semanas son orden de calendario orientativo, no garantía de horas ni cuotas.

| Bloque | Resultado | Reparto propuesto | Criterio de cierre |
| --- | --- | --- | --- |
| **B0 · Cierre operativo** | Postiz actualizado, correo operativo o limitación comercial explícita, restauración local y paridad. | Codex: Postiz/operación. Claude: paridad/evidencia. Un responsable para contratos compartidos. | Acceso conservado, pruebas y recibos; sin secretos en Git. |
| **B1 · Medir antes de crecer** | Search Console, eventos por app y cuadro semanal sencillo. | Codex: conexiones/medición. Claude: eventos y recorrido. | Saber visitas, altas, primera actividad, repetición y abandono por app. |
| **B2 · Equipo y skills** | Cinco roles útiles, paquete Educame y capacidad comprobada de cada motor. | Claude: procedimientos. Codex: cola y contratos de herramientas. | Mismo ensayo desde ambos motores con entrega, pruebas y recibo; reinicio sin duplicados. |
| **B3 · Juegos, piloto** | Pack de 4–6 juegos de una app, con mecánica y resultado mejorados. | Un motor implementa; el otro revisa soluciones y UX. | Muestra revisada, partida, error, recarga y móvil; sin perder progreso. |
| **B4 · Marketing, piloto** | Campaña de una app con 3–5 piezas, calendario y enlaces medibles. | Marketing + Copiador, con destinos autorizados. | Piezas aprobadas, publicación confirmada y resultado consultable. |
| **B5 · Automatización y aprendizaje** | Una auditoría semanal y una rutina de calidad; propuestas en un sitio único. | Tareas independientes de Codex/Claude. | Una semana con recibos, coste y reintento sin duplicados; preferencias nuevas propuestas, no impuestas. |
| **B6 · Núcleo y nueva app** | Demo privada para un público concreto. | Adaptación con Juegos y Marketing. | Justifica nueva app frente a itinerario; separa datos y se prueba con personas. |

### Primer mes recomendado

1. **Semana 1 — ordenar y asegurar.** B0: Postiz, remitente SMTP, copia local y paridad. Aprendes código, base de datos, copia y recibo de despliegue.
2. **Semana 2 — conocer al usuario.** Primer tramo B1/B2: Search Console, cinco eventos y primeras skills. Aprendes embudo, OAuth y diferencia entre skill y herramienta.
3. **Semana 3 — producir una mejora pequeña.** B3 sobre Profesor Particular como recomendación, o Inglés si eliges concentrarte allí. Aprendes a verificar una solución, leer el cambio y comparar revisiones.
4. **Semana 4 — enseñar y medir.** B4 de ese mismo pack. Si las autorizaciones sociales siguen pendientes, producir piezas y probar borradores; no anunciar publicaciones inexistentes. Aprendes campaña, enlace etiquetado y conversión.

### Horizonte de seis meses

| Mes | Objetivo | Señal para avanzar |
| --- | --- | --- |
| 1 | Cierre operativo, medición y primer ciclo juego/campaña. | Entiendes qué se hizo, dónde está y cómo volver atrás. |
| 2 | Packs repetibles y QA pedagógico; primeras métricas de retención. | Mejoran partidas/resultados, no solo el número de imágenes. |
| 3 | Campañas semanales por app y SEO/altas. | Relacionas contenido con usuarios que empiezan y vuelven. |
| 4 | Extraer contratos de contenido/juegos donde haya duplicación real. | Una actividad se adapta sin romper sus consumidores. |
| 5 | Una demo privada con prueba de demanda. | Hay evidencia para convertirla en producto o descartarla. |
| 6 | Mayor autonomía y varias apps si funcionan los pilotos. | Sabes qué corre, cuánto cuesta, qué cambió y cómo detenerlo. |

## 12. Reglas para no perderte con los dos asistentes

1. **Una petición, una app, un resultado principal.** Si afecta a ambas capas, indicar quién toca cada archivo/contrato. No dos rediseños globales del mismo HTML a la vez.
2. **LA TERRAZA es la bandeja; GitHub es el código.** No abrir además otra cola en Notion hasta necesitarla.
3. **Al empezar:** `git fetch origin`, `npm run bitacora`, checkpoint y relevo concreto. No asumir recuerdos privados compartidos.
4. **Al entregar:** resultado visible, evidencia, datos utilizados, archivos y revisión. Firmar `Agente: Codex` o `Agente: Claude`.
5. **No resucitar pendientes históricos.** «SSH denegado», «CI sin completar» o «solo local» se contrastan con el cierre del 4 de diciembre y el código vigente.
6. **No convertir promesas en estado real.** Marketing no acredita una red autorizada; una idea no acredita su motor; Completado necesita recibo.

### Qué decidir ahora

Recomiendo **B0 y B1, sin nueva renovación global ni más apps**. Después elegir una app para B3/B4. Las decisiones iniciales del propietario son foco comercial, remitente/cuentas que autorizar y límite de gasto de los experimentos. El resto puede convertirse en encargos pequeños desde el sistema existente.

## 13. Evidencia y límites de esta auditoría

Se revisaron Git, informe/relevos de Claude, planes de apps, juegos, Inglés, contenido ESO, operación y rediseño; código de perfiles, cola, proveedores, contenido, conexiones y CI. Se consultaron API locales sin exportar conversaciones, y registro/operación del VPS mediante lecturas. El corte operativo muestra aproximadamente **4,6 GB de RAM disponible**, **52,6 % de disco libre**, Postiz sano con copia del 4 de diciembre y servicios Educame en marcha. Esto no es una prueba de carga.

Fuentes externas primarias enlazadas en cada recomendación. No se autorizaron redes, hicieron publicaciones, compraron servicios, instalaron skills, activaron rutinas ni cambiaron estados de apps. No se hizo otra revisión manual exhaustiva de todas las preguntas, ni inspección privada de Google Cloud/Search Console. Se mantienen pendientes de validación donde falta evidencia.

Fuentes internas: [base común](FASE2-PUNTO-PARTIDA.md), [guía del propietario](guia-desarrollo-educame.md), [protocolo Codex/Claude](trabajo-codex-claude.md), [cierre CI](relevos/ci-linux-cierre.md), [auditoría histórica](auditoria-ecosistema.md), [paridad](rediseno-paridad.md), [juegos](plan-juegos-avanzados-profesor-eso.md), [Inglés](plan-cierre-ingles.md), [contenido ESO](content-plan/eso-cierre-final.md), [redes](redes-por-app.md) y [operación comercial](PREVENTA_CIERRE_2026-10-18.md).
