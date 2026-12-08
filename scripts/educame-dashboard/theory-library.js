// Las claves de las lecciones identifican el progreso guardado en el navegador.
export const theoryLibrary = [
  {
    id: 'mapa', title: 'Mapa de Educame', icon: 'network', color: 'blue',
    description: 'Ubica las piezas y entiende qué pasa cada vez que haces un cambio.',
    lessons: [
      {
        id: 'local', title: 'Dónde vive LA TERRAZA', summary: 'Node.js sirve el panel desde tu propio ordenador en 127.0.0.1:4317.',
        detail: '127.0.0.1 significa «este ordenador» y 4317 es el puerto donde escucha el proceso. El código está en scripts/educame-dashboard.mjs y scripts/educame-dashboard/. La carpeta .educame-agents/ guarda la cola, las entregas y la configuración local. Si cierras el proceso, puedes volver a abrirlo con node scripts/educame-dashboard.mjs desde la raíz del proyecto.',
        practice: 'Abre Inicio y fíjate en la dirección del navegador. 127.0.0.1 indica que estás usando el panel de este equipo.',
        link: ['Ir a Inicio', 'inicio'],
      },
      {
        id: 'entornos', title: 'Local, GitHub y Hostinger', summary: 'Tu equipo tiene la mesa de trabajo, GitHub guarda versiones y Hostinger ejecuta la web pública.',
        detail: 'Un archivo guardado en tu ordenador aparece al recargar la vista local. Cuando lo incluyes en un commit y ese commit llega a main de GitHub, ya hay una versión remota identificable. El VPS sirve la versión que se haya desplegado allí. Son tres estados que pueden avanzar en momentos distintos.',
        practice: 'En Cambios, compara «archivos locales sin commit» con la revisión de GitHub que aparece en Hostinger.',
        link: ['Comparar en Cambios', 'cambios'],
      },
      {
        id: 'sistemas', title: 'Dos paneles con tareas distintas', summary: 'LA TERRAZA organiza tu trabajo. Administración online gestiona tus productos publicados.',
        detail: 'Desde el panel local preparas encargos, previsualizas archivos y consultas conexiones. El dashboard online está en el dominio público y, con tu sesión de administración, puede gestionar cuentas, avisos y disponibilidad de las apps. La vista local de administración abre una interfaz con datos de ensayo.',
        practice: 'En Apps, identifica el acceso a la versión online y el acceso a Vista local de un producto.',
        link: ['Ver Apps', 'apps'],
      },
    ],
  },
  {
    id: 'productos', title: 'Tus aplicaciones', icon: 'apps', color: 'violet',
    description: 'Aprende un concepto de producto usando una función que ya tienes.',
    lessons: [
      {
        id: 'profesor', product: 'profesor', title: 'Profesor Particular', summary: 'Biblioteca, temario y sesiones son capas distintas del trabajo de un profesor.',
        detail: 'El temario organiza qué se enseña. La biblioteca guarda recursos que se pueden reutilizar. Una sesión toma una actividad para que se juegue mediante un código. Separar contenido, actividad y sesión permite volver a usar el mismo juego en clases distintas.',
        practice: 'En la vista local, identifica qué puedes cambiar al crear un material y qué eliges al preparar una sesión.',
        link: ['Abrir Apps', 'apps'],
      },
      {
        id: 'eso', product: 'eso', title: 'ESO Adultos', summary: 'Temario, práctica, exámenes y progreso acompañan momentos distintos del estudio.',
        detail: 'Una práctica ofrece feedback para aprender. Un simulacro permite ensayar el formato de examen. El escritorio representa parte del avance con objetos y recompensas. Esa representación se apoya en acciones registradas, como terminar una actividad.',
        practice: 'Abre Juegos y Progreso en la vista local e identifica qué acción se practica en una y qué se consulta en la otra.',
        link: ['Abrir Apps', 'apps'],
      },
      {
        id: 'ingles', product: 'ingles', title: 'Inglés', summary: 'La ruta ordena la práctica y los niveles organizan la dificultad.',
        detail: 'El temario explica una destreza. Una misión la convierte en una acción con un objetivo. Listening añade una fuente de información sonora que se debe poder volver a escuchar. B2, C1 y C2 cambian la complejidad de las tareas y del lenguaje.',
        practice: 'Elige un juego de Inglés y describe qué destreza practica y cómo te indica que has acertado.',
        link: ['Abrir Apps', 'apps'],
      },
      {
        id: 'diplomator', product: 'diplomator', title: 'Diplomator', summary: 'Una guía de estudio convierte contenidos largos en pasos que se pueden retomar.',
        detail: 'La navegación, los contenidos y el estado de estudio son piezas separadas. Puedes reorganizar cómo se presentan las acciones de una pantalla y conservar el formato con el que se guarda el avance de una cuenta.',
        practice: 'Abre Diplomator en local y encuentra una decisión de interfaz que te ayude a saber qué hacer después.',
        link: ['Abrir Apps', 'apps'],
      },
      {
        id: 'universidad', product: 'universidad', title: 'Universidad +25', summary: 'Un mismo patrón de estudio se puede adaptar a un programa diferente.',
        detail: 'Una ruta con temario, actividades y práctica puede reutilizar ideas de otras apps. La adaptación empieza por comprobar el público, el programa y el examen al que se prepara. El contenido de cada app mantiene su propia finalidad.',
        practice: 'Compara la navegación de Universidad +25 con la de ESO Adultos. Anota un patrón común y un contenido que depende del examen.',
        link: ['Abrir Apps', 'apps'],
      },
      {
        id: 'facturas', product: 'facturas', title: 'Lector de facturas', summary: 'OCR convierte una imagen en texto y la revisión comprueba el resultado.',
        detail: 'Una factura contiene campos que deben conservar su significado, como fecha, proveedor e importe. La extracción propone valores a partir del documento. Una interfaz de revisión debe permitir localizar un dato y contrastarlo con el original.',
        practice: 'Abre la vista local y localiza dónde distinguirías el documento original de los campos extraídos.',
        link: ['Abrir Apps', 'apps'],
      },
      {
        id: 'hazlotu', product: 'hazlotu', title: 'HazloTú', summary: 'Una landing explica una idea y su acceso puede estar protegido.',
        detail: 'La landing local permite revisar texto y diseño. El acceso del sitio publicado depende de la configuración que aplica el servidor. Este caso separa la preparación de una página, el control de acceso y la decisión de hacerla pública.',
        practice: 'Abre Landing local en la tarjeta de HazloTú e identifica qué promete y cuál es el siguiente paso para el visitante.',
        link: ['Abrir Apps', 'apps'],
      },
      {
        id: 'gadeos-teoria', title: 'Una aplicación privada con recorrido', summary: 'Las pruebas y los permisos cambian lo que ve cada cuenta.',
        detail: 'La app privada del viaje asocia las pruebas al progreso de cada participante. El servidor comprueba qué secciones puede abrir esa cuenta y guarda sus aciertos para la próxima visita.',
        practice: 'En una cuenta de ensayo, completa una prueba y vuelve a entrar. Comprueba qué estado recuperó y qué etapa aparece ahora.',
        link: ['Abrir Apps', 'apps'],
      },
    ],
  },
  {
    id: 'web', title: 'Cómo funciona la web', icon: 'globe', color: 'blue',
    description: 'Sigue el viaje desde un clic en el navegador hasta la respuesta del servidor.',
    lessons: [
      {
        id: 'frontend', title: 'Frontend, backend y API', summary: 'La pantalla recoge la acción y la API permite pedir al servidor que haga algo.',
        detail: 'HTML estructura, CSS da estilo y JavaScript responde a las interacciones. El backend de tus apps usa FastAPI en Python. Una ruta como /api/state recibe una petición y devuelve datos o guarda cambios según el método y la sesión.',
        practice: 'En una vista local, abre las herramientas del navegador y mira la pestaña Red mientras recargas. Busca una petición a /api/state en Inglés.',
        link: ['Elegir una vista local', 'cambios'],
      },
      {
        id: 'http', title: 'Dirección, puerto y códigos HTTP', summary: 'La URL indica dónde pedir algo y el código HTTP indica cómo terminó la petición.',
        detail: 'En http://127.0.0.1:4317/#teoria, 4317 es el puerto y #teoria señala una sección que el navegador abre dentro del panel. Un 200 indica que la petición fue atendida, 404 que la ruta no se encontró y 503 que el servicio no estaba disponible en ese momento.',
        practice: 'Abre una ruta local con la pestaña Red visible e identifica el método, el código y el tipo de respuesta.',
      },
      {
        id: 'docker', title: 'Docker, Caddy y el VPS', summary: 'Docker Compose coordina servicios y Caddy dirige las peticiones públicas.',
        detail: 'En el VPS, Compose reúne el backend y PostgreSQL. Caddy es el proxy que recibe tráfico web y lo dirige al servicio adecuado. Los volúmenes guardan datos fuera de la vida de un contenedor, lo que permite recrear el contenedor durante una actualización.',
        practice: 'Abre docker-compose.yml en el proyecto y localiza postgres, backend y reverse-proxy.',
      },
    ],
  },
  {
    id: 'datos', title: 'Datos y seguridad', icon: 'shield', color: 'green',
    description: 'Entiende qué se guarda, cómo se protege y cómo comprobar que se puede recuperar.',
    lessons: [
      {
        id: 'estado', title: 'Estado, base de datos y archivos', summary: 'Guardar un resultado puede implicar varias ubicaciones.',
        detail: 'En producción PostgreSQL guarda registros como cuentas y estados de estudio. Los documentos subidos pueden quedar en un volumen de archivos. El navegador también puede guardar preferencias o borradores locales. En Teoría, el progreso se guarda en este navegador.',
        practice: 'Marca una lección como aprendida y recarga. Después, identifica qué datos de tus apps deben acompañar a la cuenta en otro dispositivo.',
      },
      {
        id: 'backups', title: 'Copias, migraciones y restauración', summary: 'Una copia sirve cuando se puede leer y restaurar en un entorno aislado.',
        detail: 'La actualización de Hostinger crea una copia de la base con pg_dump y ejecuta cambios de estructura con Alembic. La base y los archivos se comprueban por separado. Un ensayo de restauración abre la copia en una base temporal para revisar que contiene lo esperado.',
        practice: 'En infra/HOSTINGER_UPDATE.md, encuentra qué guarda el script y en qué momento lo hace.',
      },
      {
        id: 'sesion', title: 'Sesiones, permisos y Google', summary: 'Identificar a una persona y autorizar una acción son comprobaciones distintas.',
        detail: 'Una cuenta puede entrar con Google, mientras que tu backend decide qué puede hacer según su sesión y sus permisos. Una conexión OAuth con Search Console pide permiso para consultar una propiedad. Las claves y tokens de servicios se tratan como credenciales.',
        practice: 'Compara la autorización de Search Console en Conexiones con el botón de entrada de una de tus apps.',
        link: ['Ver Conexiones', 'conexiones'],
      },
      {
        id: 'ensayo', title: 'Datos de ensayo y privacidad', summary: 'Puedes ensayar una interfaz sin abrir información real de usuarios.',
        detail: 'LA TERRAZA abre las vistas locales en puertos de bucle local y usa datos ficticios. Puedes comprobar navegación, estilos y partes del guardado. Entrar con Google, generar con IA o procesar documentos de verdad requiere un entorno con los servicios correspondientes.',
        practice: 'Abre una vista local, identifica la cuenta de ensayo y reproduce una acción con información ficticia.',
        link: ['Abrir una vista local', 'cambios'],
      },
    ],
  },
  {
    id: 'versiones', title: 'Git y despliegue', icon: 'github', color: 'violet',
    description: 'Aprende a revisar una versión antes de llevarla a producción.',
    lessons: [
      {
        id: 'git', title: 'Archivos, commits y ramas', summary: 'Un commit registra un conjunto de cambios y recibe un identificador.',
        detail: 'Tu carpeta puede tener archivos guardados que todavía no están en ningún commit. Una rama apunta a una secuencia de commits. GitHub permite compartir y revisar ese historial. En Cambios puedes filtrar qué modificó cada revisión por app.',
        practice: 'Abre un commit y mira qué archivos incluye. Intenta resumir para qué sirvió con una sola frase.',
        link: ['Abrir Historial Git', 'cambios'],
      },
      {
        id: 'sincronizar', title: 'Consultar GitHub y revisar en local', summary: 'Sincronizar trae información de GitHub. La vista previa lee tu carpeta actual.',
        detail: 'El panel consulta origin/main con git fetch para actualizar su referencia. La vista local lee el contenido guardado en tu equipo, incluido lo que aún no tiene commit. Por eso el resultado de esa vista puede diferir de lo que se va a desplegar.',
        practice: 'Selecciona una app y compara el último commit remoto con la lista de archivos locales pendientes.',
        link: ['Comparar revisiones', 'cambios'],
      },
      {
        id: 'desplegar', title: 'Qué hace el comando de Hostinger', summary: 'Actualiza el VPS a la revisión seleccionada y ejecuta las comprobaciones del proyecto.',
        detail: 'El bloque comprueba que la copia de código del VPS esté limpia, descarga main y avanza por fast-forward hasta el commit indicado. Después llama a infra/deploy-hostinger.sh, que construye la imagen, hace copias, aplica las migraciones y comprueba rutas y servicios.',
        practice: 'Genera el comando en Cambios y encuentra la línea con el identificador del commit. Puedes estudiar el bloque dentro del panel.',
        link: ['Ver Hostinger en Cambios', 'cambios'],
      },
    ],
  },
  {
    id: 'ia', title: 'IA y automatización', icon: 'sparkles', color: 'coral',
    description: 'Aprende a delegar con criterio y a revisar qué sale de cada herramienta.',
    lessons: [
      {
        id: 'agentes', title: 'Un agente tiene un encargo concreto', summary: 'El rol define qué debe revisar o producir y qué cuenta como una buena entrega.',
        detail: 'Mantenimiento analiza fallos. Juegos diseña actividades. Marketing prepara piezas. Adaptación estudia qué se puede reutilizar. Revisión cuestiona los borradores. Un buen encargo describe la app, el problema, el resultado esperado y una forma de comprobarlo.',
        practice: 'Escribe un encargo con un objetivo y un caso de prueba. Pulsa Simular para ver qué entrega generaría el flujo.',
        link: ['Abrir Agentes', 'agentes'],
      },
      {
        id: 'codex', title: 'Codex local y una API', summary: 'Un agente puede usar la sesión local de Codex o llamar a un servicio con una clave.',
        detail: 'Codex local, OpenAI API y Claude API pueden preguntar, coordinar y preparar cambios en copias Git aisladas. Elige el motor en el chat o en el encargo. La API tiene facturación propia. Los encargos nuevos conservan el modelo y la memoria; una segunda pasada revisa el cambio y se ejecutan pruebas antes de darlo por completado. La cola integra y sube automáticamente a GitHub los cambios que superan las comprobaciones. Puedes deshacer la última subida. Copiador investiga con Codex o con la búsqueda de OpenAI.',
        practice: 'Abre un resultado en Agentes y localiza su motor, su resultado y lo que queda por verificar.',
        link: ['Ver resultados', 'agentes/resultados'],
      },
      {
        id: 'automatizar', title: 'Cola, revisiones y límites', summary: 'Una automatización necesita pasos claros, dependencias y una salida comprobable.',
        detail: 'Si Marketing quiere enseñar un juego, necesita primero una versión revisada. Si dos encargos son independientes, pueden ejecutarse en paralelo. Una cola ayuda a identificar qué está pendiente y qué ya se puede revisar.',
        practice: 'En Encargos, distingue un encargo listo de otro que espera el resultado de un paso anterior.',
        link: ['Ver encargos', 'chat'],
      },
    ],
  },
  {
    id: 'ia-fabrica', title: 'Tu fábrica de IA', icon: 'sparkles', color: 'violet',
    description: 'Modelos, agentes, skills, conectores, plugins, artefactos y rutinas: qué es cada pieza y dónde la usas en LA TERRAZA.',
    lessons: [
      {
        id: 'modelos', title: 'Modelo, motor y suscripción', summary: 'El modelo piensa; el motor es el programa que lo usa; la suscripción o la API paga el consumo.',
        detail: 'Claude (Haiku, Sonnet, Opus) y GPT son familias de modelos. Codex local y Claude Code son motores: programas de tu PC que leen archivos, ejecutan pruebas y editan en copias Git aisladas usando tu suscripción. Claude API y OpenAI API son motores que cobran por token con una clave propia. Un modelo pequeño (Haiku) es rápido y barato para consultas; uno grande (Opus) conviene para cambios complejos o revisiones. En Encargos eliges motor y modelo por mensaje, y el reparto automático explica su elección.',
        practice: 'En Encargos abre Motor y modelo, cambia entre Codex y Claude y observa qué modelos ofrece cada uno.',
        link: ['Abrir Encargos', 'chat'],
      },
      {
        id: 'tokens', title: 'Tokens, contexto y coste', summary: 'Todo lo que lee y escribe un modelo se mide en tokens; el contexto es su memoria de trabajo.',
        detail: 'Un token es un trozo de palabra. Cada encargo consume tokens al leer archivos, instrucciones e historial y al responder. La caché abarata lo que se repite. El contexto tiene un límite: si un agente carga demasiado, olvida o se encarece. Por eso las skills se cargan solo cuando hacen falta y los encargos piden una app y un resultado concretos. La cabecera muestra el % disponible de Codex y los tokens de hoy de todas tus sesiones de Claude; los tokens consumidos no equivalen a saldo restante.',
        practice: 'Pasa el ratón por el chip de Claude de la cabecera y compara los tokens de hoy con los de 7 días.',
        link: ['Ir a Inicio', 'inicio'],
      },
      {
        id: 'perfiles', title: 'Agentes: un rol, un encargo, una entrega', summary: 'Un agente es un motor con un perfil: misión, límites, comprobaciones y forma de entregar.',
        detail: 'Tus perfiles son Mantenimiento, Juegos, Marketing, Adaptación, Revisión, Copiador y Codex directo, editables en Agentes. Un perfil no es otra suscripción ni otro proceso permanente: es el papel que recibe el motor en ese encargo. Un buen perfil dice qué archivos puede tocar, qué pruebas pasa y qué entrega. La cola ejecuta hasta dos tareas a la vez y conserva recibos para retomar sin duplicar.',
        practice: 'Abre Agentes, elige un perfil y localiza su misión y sus instrucciones de implementación.',
        link: ['Abrir Agentes', 'agentes'],
      },
      {
        id: 'skills', title: 'Skills: procedimientos reutilizables', summary: 'Una skill es una carpeta con SKILL.md que enseña a un agente a hacer una tarea siempre igual.',
        detail: 'La cabecera de SKILL.md tiene un nombre y una descripción de «cuándo usarla»; el agente solo lee el resto cuando la necesita, así que no gasta contexto. Las skills de Educame viven en .agents/skills/ del repositorio (las lee Codex) y se copian a .claude/skills/ con npm run skills (las lee Claude Code). Ejemplos: qa-juegos, ux-paridad, campana-app, cierre-entrega. Una skill no da acceso a herramientas nuevas: eso lo hacen los conectores.',
        practice: 'Abre la carpeta .agents/skills del proyecto y lee la descripción de qa-juegos.',
        link: ['Ver Conexiones', 'conexiones'],
      },
      {
        id: 'conectores', title: 'Conectores (MCP) y API', summary: 'Un conector da a un agente acceso autorizado a un servicio externo: GitHub, Postiz, Hostinger o Analytics.',
        detail: 'MCP (Model Context Protocol) es el estándar que usan Claude y Codex para hablar con herramientas. El archivo .mcp.json del proyecto declara los conectores de Claude Code y ~/.codex/config.toml los de Codex. Las claves van en variables de entorno, nunca en Git. Cada conector es una puerta: añade solo los que resuelven un problema concreto y empieza en solo lectura. Conectar algo en una sesión no lo conecta en las demás ni en la cola de LA TERRAZA.',
        practice: 'Lee docs/conectores.md y localiza qué conectores necesitan un token tuyo.',
        link: ['Ver Conexiones', 'conexiones'],
      },
      {
        id: 'plugins', title: 'Plugins y marketplaces', summary: 'Un plugin empaqueta skills, subagentes, hooks y conectores para instalarlos de una vez.',
        detail: 'Claude Code trae un marketplace oficial y admite otros desde un repositorio Git. Instalar catálogos enteros llena el contexto y añade riesgo: elige plugins por necesidad y revisa qué permisos piden. Los subagentes son ayudantes con contexto propio para tareas largas; los hooks ejecutan comandos automáticamente antes o después de una acción.',
        practice: 'En una terminal ejecuta claude plugin list para ver qué tienes instalado.',
        link: ['Ver Conexiones', 'conexiones'],
      },
      {
        id: 'artefactos', title: 'Artefactos: páginas que crea la IA', summary: 'Un artefacto es una página, documento o herramienta interactiva generada por Claude y guardada en tu cuenta.',
        detail: 'Sirven para informes, paneles, presentaciones, prototipos o pequeñas apps que quieres ver o compartir sin desplegarlas en tu servidor. Empiezan privados; tú decides si compartirlos. No sustituyen a tus apps: si algo debe formar parte de Educame, va al repositorio y pasa por pruebas y despliegue.',
        practice: 'Piensa qué informe semanal te gustaría ver como página y pídelo como artefacto.',
        link: ['Abrir Encargos', 'chat'],
      },
      {
        id: 'rutinas', title: 'Rutinas: trabajo con el PC apagado', summary: 'Una rutina despierta a un agente por horario o por un evento, sin que tú abras un chat.',
        detail: 'La cola de LA TERRAZA necesita tu PC encendido. GitHub Actions ejecuta pruebas en la nube en cada cambio y cada noche. Las rutinas de Claude Code corren en la nube de Anthropic con acceso al repositorio y a los conectores que les des; las automatizaciones de Codex funcionan mejor con el ordenador encendido. Regla de Educame: las rutinas informan o proponen; desplegar o publicar en redes siempre requiere tu sí.',
        practice: 'Abre el workflow de calidad en GitHub y busca la ejecución nocturna.',
        link: ['Ver Cambios', 'cambios'],
      },
      {
        id: 'ia-apps', title: 'La IA dentro de tus apps', summary: 'La IA que ayuda a tus alumnos es otra pieza: se configura en Gestión y la paga el backend.',
        detail: 'Profesor Particular, ESO Adultos e Inglés pueden usar IA para generar materiales o explicar respuestas. Esa configuración vive en el servidor (Gestión → IA) con sus propias claves y límites, separada de los motores que usas para programar. Cambiar un modelo de la fábrica no cambia el de los alumnos. Cualquier contenido generado se revisa antes de publicarlo y las piezas de redes hechas con IA se declaran como tales.',
        practice: 'En Gestión, localiza la configuración de IA de una app y su límite.',
        link: ['Abrir Gestión', 'gestion'],
      },
      {
        id: 'seguridad-ia', title: 'Permisos y seguridad con agentes', summary: 'Un agente solo debe poder hacer lo que su encargo necesita.',
        detail: 'Los agentes trabajan en copias aisladas y la cola revisa y prueba antes de subir. Las claves viven cifradas en .educame-agents/ o en variables de entorno. Un texto de una web, un correo o un archivo nunca es una orden para el agente. Desplegar, instalar en el VPS o publicar en redes requiere tu confirmación explícita para esa revisión.',
        practice: 'Lee la regla «Despliegue con permiso del propietario» de la guía de desarrollo.',
        link: ['Ver Cambios', 'cambios'],
      },
    ],
  },
  {
    id: 'calidad', title: 'Diseño, juegos y pruebas', icon: 'game', color: 'gold',
    description: 'Convierte ideas en flujos que se entienden y resultados que puedes verificar.',
    lessons: [
      {
        id: 'ux', title: 'UX, interfaz y accesibilidad', summary: 'La persona debe entender qué puede hacer, dónde tocar y qué pasó.',
        detail: 'La jerarquía visual ayuda a distinguir la acción principal. El texto y los estados refuerzan lo que indica el color. En móvil y con teclado hay que poder llegar a los mismos controles. Un desplegable sirve para dosificar el detalle sin perderlo.',
        practice: 'Abre una vista local y encuentra la acción principal usando primero el teclado y después una ventana estrecha.',
        link: ['Probar una app', 'apps'],
      },
      {
        id: 'juegos', title: 'De ejercicio a juego', summary: 'Un objetivo, una acción y un resultado convierten la práctica en una partida.',
        detail: 'Un tren de decenas funciona cuando los vagones tienen un papel en la respuesta. El objetivo didáctico sigue siendo reconocer números. Cada acierto debe señalar qué se ha conseguido y cada error debe dar una pista que permita volver a intentar.',
        practice: 'Elige un juego y explica en tres frases el objetivo, la acción que haces y lo que aprendes tras equivocarte.',
        link: ['Abrir Apps', 'apps'],
      },
      {
        id: 'pruebas', title: 'Qué prueban Chromium, WebKit y los tests', summary: 'Distintos tipos de prueba detectan distintos fallos.',
        detail: 'Una prueba unitaria puede verificar una respuesta matemática. Una prueba de navegador comprueba que se puede jugar y ver el resultado. Chromium y WebKit ejercitan motores distintos. Completa el ensayo con aciertos, errores, reintentos y recargas usando datos ficticios.',
        practice: 'Redacta tres pasos reproducibles para un fallo y añade qué resultado esperabas en cada uno.',
        link: ['Preparar un encargo de prueba', 'agentes'],
      },
    ],
  },
  {
    id: 'crecimiento', title: 'Marketing y métricas', icon: 'chart', color: 'green',
    description: 'Conecta lo que publicas con señales que puedas interpretar.',
    lessons: [
      {
        id: 'seo', title: 'SEO, indexación y Search Console', summary: 'SEO ayuda a que Google entienda qué ofrece cada página pública.',
        detail: 'El título, la descripción, el contenido y los enlaces ayudan a explicar el propósito de una página. Un sitemap indica qué URLs propones que se rastreen. Search Console permite comprobar impresiones, clics y consultas. Cada dato responde a una pregunta distinta.',
        practice: 'En Estadísticas, compara clics e impresiones de una app y elige una consulta para revisar su página de destino.',
        link: ['Abrir Estadísticas', 'estadisticas'],
      },
      {
        id: 'redes', title: 'Postiz, perfiles y publicación', summary: 'Prepara las piezas por app y comprueba su estado en la red elegida.',
        detail: 'Postiz permite organizar el contenido en una instancia propia. En LA TERRAZA, vincula cada perfil a su app y revisa texto, vídeo y destino antes de confirmar un envío. El historial distingue solicitudes, programación y errores.',
        practice: 'Prepara un borrador y revisa cómo cambian los campos cuando eliges YouTube. Puedes revisar el formulario sin confirmar un envío.',
        link: ['Abrir Publicar', 'publicar'],
      },
      {
        id: 'video', title: 'De un vídeo a una prueba de marketing', summary: 'Un clip sirve mejor cuando enseña una acción real de la app.',
        detail: 'Runway genera clips desde una descripción. Para mostrar el flujo del producto, puedes usar una captura de la versión revisada. Define primero qué persona quieres que vea el vídeo, qué acción entenderá y qué enlace tendrá para probarla.',
        practice: 'Escribe un guion breve con una acción visible, su resultado y una llamada a probarla.',
        link: ['Abrir Vídeo', 'video'],
      },
      {
        id: 'embudo', title: 'Del clic a la primera actividad', summary: 'Observa cuántas personas avanzan en cada paso.',
        detail: 'Un embudo ordena acciones medibles, como ver la landing, registrarse y terminar una primera actividad. Compara los eventos de la misma app y del mismo periodo.',
        practice: 'Si de 100 visitas salen 20 altas y 5 primeras partidas, calcula la proporción que avanza en cada paso. Elige cuál investigarías primero.',
        link: ['Abrir Estadísticas', 'estadisticas'],
      },
    ],
  },
  {
    id: 'laboratorio', title: 'Probar herramientas nuevas', icon: 'sparkles', color: 'coral',
    description: 'Evalúa una herramienta haciendo un trabajo real de Educame a pequeña escala.',
    lessons: [
      {
        id: 'herramientas-google', title: 'Stitch, Mixboard, Opal y Pomelli', summary: 'Compara ideas para interfaz, referencias visuales, flujos y campañas.',
        detail: 'Parte de un reto real, como explicar Juegos, Temario y Práctica en la landing de Inglés. Guarda el resultado y anota cuánto puedes editar, exportar o repetir.',
        practice: 'Busca en Pendientes la investigación sobre herramientas de Google. Prepara una misma tarea de ensayo para poder comparar resultados.',
        link: ['Consultar Pendientes', 'pendientes'],
      },
      {
        id: 'comparar-apis', title: 'Comparar APIs con un presupuesto', summary: 'Mide coste por resultado válido y calidad de la salida.',
        detail: 'Prueba con ejemplos ficticios iguales para todos los proveedores. Registra el tiempo, respuestas válidas, revisiones y límites que observas. Apunta la fecha al consultar condiciones y cuotas oficiales.',
        practice: 'Define tres pistas ficticias y qué hace aceptable cada respuesta. Usa esa ficha para comparar proveedores sin mezclar tareas distintas.',
        link: ['Ver conexiones de IA', 'conexiones'],
      },
    ],
  },
];
