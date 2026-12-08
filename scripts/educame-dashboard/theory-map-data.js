// Cada etapa enlaza a lecciones existentes por ID y a una pantalla real del panel.
export const technologyDocs = {
  node: 'https://nodejs.org/learn/getting-started/introduction-to-nodejs',
  fastapi: 'https://fastapi.tiangolo.com/',
  postgres: 'https://www.postgresql.org/about/',
  docker: 'https://docs.docker.com/compose/',
  githubactions: 'https://docs.github.com/en/actions',
  playwright: 'https://playwright.dev/docs/intro',
  postiz: 'https://docs.postiz.com/',
};

// Los iconos de marca usan el mismo sprite local que el resto del panel.
export const technologyIcons = {
  node: 'brand-nodedotjs', sqlite: 'brand-sqlite', git: 'brand-git',
  github: 'github', githubactions: 'brand-githubactions', docker: 'brand-docker',
  hostinger: 'hostinger', caddy: 'brand-caddy', javascript: 'brand-javascript',
  python: 'brand-python', fastapi: 'brand-fastapi', postgres: 'brand-postgresql',
  claude: 'brand-anthropic', codex: 'terminal', playwright: 'monitor', mcp: 'network',
  postiz: 'brand-postiz', ffmpeg: 'brand-ffmpeg', searchconsole: 'brand-googlesearchconsole',
  analytics: 'brand-googleanalytics', youtube: 'youtube', tiktok: 'tiktok', instagram: 'instagram', facebook: 'facebook',
};

export const technologyLessons = {
  node: 'dev-runtimes', sqlite: 'estado', git: 'git', github: 'sincronizar', githubactions: 'dev-tests',
  docker: 'dev-docker', hostinger: 'desplegar', caddy: 'dev-network', javascript: 'dev-js',
  python: 'dev-runtimes', fastapi: 'dev-fastapi', postgres: 'dev-sql', claude: 'modelos', codex: 'codex',
  playwright: 'pruebas', mcp: 'conectores', postiz: 'redes', ffmpeg: 'video', searchconsole: 'seo', analytics: 'embudo',
  youtube: 'video', tiktok: 'redes', instagram: 'redes', facebook: 'redes',
};

export const ecosystemMaps = [
  {
    id: 'cambios', title: 'De una idea a producción', icon: 'github',
    description: 'Sigue lo que ocurre cuando pides una mejora para una app.',
    image: ['/theory-change.webp', 'Ilustración del recorrido local, GitHub y servidor de producción.'],
    stages: [
      { id: 'idea', title: 'Pides un cambio', verb: 'Guardas la petición', icon: 'book', detail: 'En Pendientes anotas ideas. En Encargos, al enviar un cambio, el panel guarda lo que quieres y los criterios que servirán para revisarlo.', tech: [['node','Node.js'],['sqlite','SQLite']], lessons: ['local','agentes','automatizar'], screen: ['Ver Encargos','chat'] },
      { id: 'codigo', title: 'Se trabaja en una copia', verb: 'Implementas y pruebas', icon: 'terminal', detail: 'Codex o Claude modifica una copia de trabajo aislada. Puedes seguir preparando otras ideas mientras el agente deja sus cambios y la evidencia de sus pruebas.', tech: [['git','Git'],['codex','Codex'],['claude','Claude Code'],['playwright','Playwright']], lessons: ['git','dev-git','dev-tests'], screen: ['Ver Encargos','chat'] },
      { id: 'github', title: 'Se guarda una versión', verb: 'Identificas el commit', icon: 'github', detail: 'La integración confirma un commit en GitHub. Actions comprueba el código. Usa esa revisión para identificar exactamente qué cambios vas a probar o desplegar.', tech: [['github','GitHub'],['githubactions','GitHub Actions']], lessons: ['sincronizar','entornos','dev-tests'], screen: ['Ver Cambios','cambios'] },
      { id: 'publica', title: 'La app recibe la versión', verb: 'Compruebas qué se sirve', icon: 'globe', detail: 'En Hostinger, la revisión desplegada pasa a servir la aplicación. La comprobación de salud y el recibo te permiten relacionar lo que se ve online con el commit que pasó las pruebas.', tech: [['hostinger','Hostinger'],['docker','Docker Compose'],['caddy','Caddy']], lessons: ['desplegar','dev-docker','dev-logs'], screen: ['Ver Hostinger en Operación','control/hostinger'] },
    ],
  },
  {
    id: 'web', title: 'Qué pasa cuando guardas', icon: 'network',
    description: 'Desde el botón de un tema hasta el progreso que vuelve a aparecer al entrar.',
    image: ['/teoria/imagen/eso', 'Vista de ESO Adultos, donde puedes seguir tu avance.'],
    stages: [
      { id: 'pantalla', title: 'Navegador', verb: 'Recoge tu respuesta', icon: 'monitor', detail: 'HTML da estructura a los controles, CSS organiza su aspecto y JavaScript recoge la respuesta y muestra el estado de guardado.', tech: [['javascript','JavaScript']], lessons: ['frontend','dev-html','dev-js','dev-fetch'], screen: ['Ver las apps','apps'] },
      { id: 'entrada', title: 'Dominio y servidor', verb: 'Envía la petición a la API', icon: 'globe', detail: 'El dominio dirige al servidor. Caddy recibe la conexión HTTPS y entrega la petición al servicio que corresponde a la ruta solicitada.', tech: [['caddy','Caddy'],['hostinger','Hostinger']], lessons: ['http','docker','dev-network'], screen: ['Ver Operación','control'] },
      { id: 'reglas', title: 'API y permisos', verb: 'Valida cuenta y datos', icon: 'shield', detail: 'FastAPI atiende la petición en Python. El backend comprueba la sesión y si la cuenta puede realizar la acción. La confirmación del navegador se apoya en una respuesta de esta API.', tech: [['python','Python'],['fastapi','FastAPI']], lessons: ['sesion','dev-fastapi','dev-contract'], screen: ['Ver Gestión','gestion'] },
      { id: 'datos', title: 'Progreso guardado', verb: 'Confirma y permite retomar', icon: 'queue', detail: 'PostgreSQL guarda los datos de las apps online. Al volver, la app lee el resultado asociado a esa cuenta. La cola de LA TERRAZA guarda sus encargos en SQLite local.', tech: [['postgres','PostgreSQL'],['sqlite','SQLite']], lessons: ['estado','dev-sql','dev-persistence','backups'], screen: ['Ver Apps','apps'] },
    ],
  },
  {
    id: 'ia', title: 'Cómo trabajan tus agentes', icon: 'sparkles',
    description: 'Entiende qué elige el motor, qué aporta el contexto y cuándo se puede dar el trabajo por hecho.',
    image: ['/theory-cover.webp', 'Cuaderno y ordenador que representan el contexto y las herramientas de un encargo.'],
    stages: [
      { id: 'contexto', title: 'Contexto y objetivo', verb: 'Describes lo que necesitas', icon: 'book', detail: 'La ficha de cada producto aporta su público, decisiones y estilo. El encargo añade el resultado esperado y los ejemplos que servirán para comprobarlo.', tech: [], lessons: ['agentes','perfiles','tokens'], screen: ['Ver Memoria','memoria'] },
      { id: 'motor', title: 'Codex o Claude', verb: 'Ejecuta con el modelo elegido', icon: 'sparkles', detail: 'El panel envía el trabajo al motor disponible de acuerdo con su selección. Las sesiones locales y las llamadas a APIs tienen sus propios límites y registros de consumo.', tech: [['codex','Codex'],['claude','Claude Code']], lessons: ['codex','modelos','ia-apps','comparar-apis'], screen: ['Ver Conexiones','conexiones'] },
      { id: 'herramientas', title: 'Skills y conectores', verb: 'Aplican recetas y herramientas', icon: 'tool', detail: 'Una skill puede enseñar cómo verificar un juego. Un conector aporta una operación autorizada. Prueba su disponibilidad desde el mismo agente que hará el encargo.', tech: [['mcp','MCP']], lessons: ['skills','conectores','plugins','seguridad-ia'], screen: ['Ver conexiones de IA','conexiones'] },
      { id: 'recibo', title: 'Revisión y entrega', verb: 'Comprueba y conserva evidencia', icon: 'check', detail: 'La cola mantiene el estado del trabajo, sus preguntas y el resultado. Cuando un cambio se integra, el recibo lo vincula con la revisión de GitHub.', tech: [['sqlite','SQLite'],['github','GitHub']], lessons: ['automatizar','rutinas','dev-worker','dev-reliability'], screen: ['Ver Encargos','chat'] },
    ],
  },
  {
    id: 'juegos', title: 'Cómo nace un juego educativo', icon: 'game',
    description: 'Conecta objetivo didáctico, mecánica, arte, corrección y progreso.',
    image: ['/teoria/imagen/profesor', 'Vista de los recursos y la gestión de Profesor Particular.'],
    stages: [
      { id: 'objetivo', title: 'Eliges qué aprender', verb: 'Defines una destreza', icon: 'book', detail: 'Fija qué podrá hacer el alumno al terminar. Una práctica de fracciones puede pedir comparar cantidades y explicar qué representa cada una.', tech: [], lessons: ['profesor','eso','ingles'], screen: ['Ver Contenido','contenido'] },
      { id: 'mecanica', title: 'Diseñas una decisión', verb: 'La conviertes en una partida', icon: 'game', detail: 'Usa imágenes para explicar qué se puede tocar, dónde va cada pieza y qué meta tiene la partida. En un tren, un vagón puede representar una posición que el alumno debe ordenar.', tech: [['javascript','JavaScript']], lessons: ['juegos','ux','dev-js','dev-css'], screen: ['Ver las apps','apps'] },
      { id: 'revision', title: 'Compruebas la corrección', verb: 'Ensayas aciertos y errores', icon: 'check', detail: 'Prueba soluciones, variantes válidas, instrucciones y feedback. Recorre una partida en escritorio y móvil con datos ficticios.', tech: [['playwright','Playwright']], lessons: ['pruebas','dev-tests','ensayo'], screen: ['Ver Encargos','chat'] },
      { id: 'progreso', title: 'El alumno puede retomar', verb: 'Conservas su avance', icon: 'history', detail: 'Decide qué se guarda al acertar, terminar o repetir. Tras recargar, el resultado y la recompensa deben corresponder al avance registrado.', tech: [['postgres','PostgreSQL']], lessons: ['estado','dev-persistence','dev-project-verify'], screen: ['Ver las apps','apps'] },
    ],
  },
  {
    id: 'marketing', title: 'De la demo a medir resultados', icon: 'chart',
    description: 'Sigue una función real desde el vídeo hasta las visitas y las primeras partidas.',
    image: ['/teoria/imagen/ingles', 'Ilustración del espacio de Inglés para preparar una demostración del producto.'],
    stages: [
      { id: 'grabar', title: 'Muestras una función real', verb: 'Grabas y montas una pieza', icon: 'video', detail: 'Graba un recorrido corto con un resultado visible. Corta el clip, revisa los subtítulos y comprueba el formato de móvil antes de preparar la publicación.', tech: [['ffmpeg','ffmpeg']], lessons: ['video','herramientas-google'], screen: ['Abrir Vídeo','video'] },
      { id: 'programar', title: 'Eliges el perfil de la app', verb: 'Preparas y programas', icon: 'send', detail: 'Postiz organiza perfiles y piezas. Revisa el destino, el formato y el estado devuelto por esa red antes de comprobar dónde se ve la publicación.', tech: [['postiz','Postiz'],['instagram','Instagram'],['facebook','Facebook'],['tiktok','TikTok'],['youtube','YouTube']], lessons: ['redes','seguridad-ia'], screen: ['Abrir Publicar','publicar'] },
      { id: 'medir', title: 'Mides y decides', verb: 'Relacionas visitas y uso', icon: 'chart', detail: 'Search Console mide rendimiento en Google. Con eventos de Analytics y enlaces etiquetados puedes seguir visitas, altas y primeras partidas de una campaña cuando tengas las propiedades conectadas.', tech: [['searchconsole','Search Console'],['analytics','Analytics']], lessons: ['seo','embudo'], screen: ['Ver Estadísticas','estadisticas'] },
    ],
  },
];

export const ecosystemBridges = {
  'juegos/objetivo': [['marketing', 'grabar', 'Enseña esa destreza en un vídeo']],
  'marketing/grabar': [['juegos', 'mecanica', 'Diseña la partida que vas a mostrar']],
  'marketing/medir': [['juegos', 'progreso', 'Define qué avance quieres medir']],
  'ia/contexto': [['cambios', 'idea', 'De la idea al primer encargo']],
};
