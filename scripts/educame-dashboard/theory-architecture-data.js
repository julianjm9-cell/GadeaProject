// Las etapas y las lecciones comparten los identificadores de los mapas detallados.
export const architecture = [
  {
    title: 'En tu ordenador', color: 'green',
    connection: 'El cambio se comprueba y llega a GitHub como una versión identificable.',
    components: [
      {
        id: 'terraza', title: 'LA TERRAZA', icon: 'home', stack: 'Node.js · SQLite',
        detail: 'Desde el acceso directo abres el panel local. Pendientes reúne ideas y Encargos guarda el trabajo, sus preguntas y sus entregas. Dots puede consultar la misma cola mediante el ordenador conectado.',
        lessons: ['local', 'sistemas', 'agentes', 'automatizar', 'dev-worker'],
        links: [['Pendientes', 'pendientes'], ['Encargos', 'chat'], ['Memoria', 'memoria']],
        maps: [['cambios', 'idea', 'De la idea al primer encargo']],
        example: {
          title: 'Convierte una idea en un encargo comprobable',
          steps: ['Elige una idea de Pendientes y aclara a qué app pertenece.', 'Escribe qué debe cambiar y qué dos casos comprobarás.', 'Cuando llegue la entrega, compara el resultado con esos casos.'],
          image: ['/theory-ui-encargo.webp', 'Captura de Encargos con una petición ficticia que especifica el cambio y su comprobación.'],
        },
      },
      {
        id: 'motores', title: 'Motores y herramientas', icon: 'sparkles', stack: 'Codex · Claude · MCP',
        detail: 'El motor ejecuta el encargo con el contexto de la app. Las skills indican el procedimiento y los conectores permiten consultar servicios autorizados. El trabajo de código parte de una copia aislada.',
        lessons: ['modelos', 'perfiles', 'skills', 'conectores', 'seguridad-ia'],
        links: [['Conexiones', 'conexiones'], ['Software interesante', 'software']],
        maps: [['ia', 'motor', 'Cómo trabajan tus agentes'], ['ia', 'herramientas', 'Skills y conectores']],
        example: { title: 'Comprueba una capacidad del agente', steps: ['Elige una tarea breve que requiera leer documentación o usar un navegador.', 'Comprueba si el agente usa la herramienta desde Encargos.', 'Guarda el resultado y el motor que lo ejecutó para poder comparar.'] },
      },
      {
        id: 'producto', title: 'Contenido y juegos', icon: 'game', stack: 'Temario · Mecánicas · Diseño',
        detail: 'Los temas y juegos organizan lo que se enseña, cómo se practica y cómo se muestra el resultado. Contenido permite encontrar materiales y preparar correcciones vinculadas a la app correcta.',
        lessons: ['profesor', 'eso', 'ingles', 'juegos', 'ux', 'pruebas'],
        links: [['Contenido', 'contenido'], ['Apps', 'apps']],
        maps: [['juegos', 'objetivo', 'Cómo nace un juego educativo']],
        example: { title: 'Sigue una pregunta de fracciones', steps: ['Identifica qué quiere aprender el alumno.', 'Comprueba una respuesta correcta, una alternativa válida y un error.', 'Recarga la partida y verifica que el avance refleje lo que hiciste.'], image: ['/teoria/imagen/profesor', 'Vista de recursos y gestión en Profesor Particular.'] },
      },
    ],
  },
  {
    title: 'Versiones y calidad', color: 'violet',
    connection: 'La revisión que pasó las pruebas puede desplegarse a Hostinger.',
    components: [
      {
        id: 'repositorio', title: 'Git y GitHub', icon: 'github', stack: 'Ramas · Commits · Relevos',
        detail: 'Git identifica cambios en una copia de trabajo y GitHub conserva las versiones compartidas. El registro de Cambios relaciona el trabajo local, la versión remota y lo que está publicado.',
        lessons: ['entornos', 'git', 'sincronizar', 'dev-git'],
        links: [['Cambios', 'cambios']], maps: [['cambios', 'github', 'Identifica la versión de un cambio']],
        example: { title: 'Localiza una corrección concreta', steps: ['En Cambios, selecciona una revisión y lee qué archivos incluye.', 'Compara el identificador de GitHub con el de Hostinger.', 'Busca el recibo que vincula la revisión con el entorno en el que se probó.'] },
      },
      {
        id: 'verificacion', title: 'Revisión y pruebas', icon: 'check', stack: 'Playwright · pytest · Actions',
        detail: 'Las pruebas verifican reglas y recorridos completos. Una revisión de código cubre además contenido, accesibilidad y guardado. CI publica un resultado asociado a una revisión.',
        lessons: ['dev-tests', 'ensayo', 'dev-project-verify', 'pruebas'],
        links: [['Encargos', 'chat'], ['Cambios', 'cambios']], maps: [['juegos', 'revision', 'Comprueba una partida']],
        example: { title: 'De una corrección a una regresión reproducible', steps: ['Anota el paso exacto que falla y el resultado que esperas.', 'Repite el caso tras el cambio en escritorio y móvil.', 'Comprueba que quede guardado tras recargar y anota la revisión ensayada.'] },
      },
      {
        id: 'despliegue', title: 'Despliegue y copias', icon: 'hostinger', stack: 'Hostinger · Docker · Copias',
        detail: 'El despliegue actualiza servicios. Las copias protegen el estado previo y la restauración de ensayo acredita que se puede recuperar. En Operación puedes distinguir una versión nueva de una comprobación terminada.',
        lessons: ['desplegar', 'dev-docker', 'dev-logs', 'backups'],
        links: [['Hostinger en Operación', 'control/hostinger'], ['Cambios', 'cambios']], maps: [['cambios', 'publica', 'De GitHub al servidor']],
        example: { title: 'Comprueba una actualización por su recibo', steps: ['Identifica qué versión se decidió publicar.', 'Comprueba la salud de los servicios y la revisión que responde online.', 'Localiza la copia que recuperarías si la verificación no saliese como esperas.'], image: ['/theory-ui-despliegue.webp', 'Captura del recorrido de cambios con la etapa de despliegue seleccionada.'] },
      },
    ],
  },
  {
    title: 'Lo que funciona online', color: 'blue',
    connection: 'El uso de las apps y las campañas aporta datos para elegir qué mejorar.',
    components: [
      {
        id: 'apps', title: 'Apps y landings', icon: 'apps', stack: 'Pantallas · Juegos · Acceso',
        detail: 'Las landings explican cada producto. Las apps sirven contenidos, actividades y herramientas. Profesor Particular, ESO Adultos e Inglés son las principales rutas educativas del proyecto.',
        lessons: ['profesor', 'eso', 'ingles', 'diplomator', 'universidad', 'facturas', 'hazlotu', 'gadeos-teoria'],
        links: [['Catálogo de Apps', 'apps'], ['Editor de Contenido', 'contenido']], maps: [['web', 'pantalla', 'La interfaz que usa el alumno']],
        example: { title: 'Sigue una misión en Inglés', steps: ['Localiza la destreza que muestra la landing.', 'En la app, abre su tema y explica qué acción hace el jugador.', 'Identifica qué se guarda al terminar y cómo retomas el avance.'], image: ['/teoria/imagen/ingles', 'Ilustración del espacio de práctica de Inglés.'] },
      },
      {
        id: 'api', title: 'Red y backend', icon: 'brand-fastapi', stack: 'HTTPS · Caddy · Python',
        detail: 'El navegador consulta el servidor mediante HTTPS. Caddy recibe las peticiones y FastAPI administra operaciones como guardar progreso o comprobar una sesión.',
        lessons: ['frontend', 'http', 'dev-network', 'dev-fastapi', 'dev-contract'],
        links: [['Operación', 'control'], ['Apps', 'apps']], maps: [['web', 'entrada', 'Viaje de una petición']],
        example: { title: 'Observa qué ocurre al pulsar Guardar', steps: ['Abre Red en las herramientas del navegador de una vista de ensayo.', 'Identifica la ruta, método y respuesta tras guardar.', 'Comprueba con una recarga qué valor devuelve el servidor.'] },
      },
      {
        id: 'datos', title: 'Datos y administración', icon: 'brand-postgresql', stack: 'PostgreSQL · Sesiones · Licencias',
        detail: 'PostgreSQL guarda las cuentas y el progreso de las apps. Gestión muestra acciones administrativas con la sesión autorizada. El estado local de Teoría se guarda en el navegador de LA TERRAZA.',
        lessons: ['estado', 'sesion', 'dev-sql', 'dev-persistence', 'dev-config'],
        links: [['Gestión', 'gestion'], ['Dashboard de respaldo', 'control/admin']], maps: [['web', 'datos', 'Cómo se conserva el progreso']],
        example: { title: 'Distingue cuenta, permiso y avance', steps: ['Revisa en una cuenta de ensayo qué producto puede abrir.', 'Completa una actividad y comprueba la recarga.', 'Anota qué dato pertenece a la cuenta y cuál se guarda en tu navegador.'] },
      },
    ],
  },
  {
    title: 'Difusión, medición y aprendizaje', color: 'coral',
    connection: 'Las observaciones vuelven a Pendientes y se convierten en nuevos encargos.',
    components: [
      {
        id: 'campanas', title: 'Vídeo, Postiz y redes', icon: 'brand-postiz', stack: 'ffmpeg · Reels · Shorts',
        detail: 'La fábrica toma una función comprobada, prepara una pieza y elige su perfil de destino por app. Vídeo ayuda con el montaje y Publicar gestiona los destinos y estados.',
        lessons: ['video', 'redes', 'herramientas-google'],
        links: [['Vídeo', 'video'], ['Publicar', 'publicar'], ['Vídeos de la abuela', 'abuela']], maps: [['marketing', 'grabar', 'De una demostración a una campaña']],
        example: { title: 'Explica un juego en veinte segundos', steps: ['Muestra el objetivo en la primera pantalla.', 'Graba al menos una decisión y el feedback del juego.', 'Prepara el formato de móvil y comprueba el perfil de destino.'] },
      },
      {
        id: 'medicion', title: 'Búsqueda y métricas', icon: 'brand-googlesearchconsole', stack: 'Search Console · Analytics · UTM',
        detail: 'Las propiedades autorizadas muestran qué páginas reciben atención y permiten seguir qué acciones hacen las personas. Usa datos de la misma app y periodo al comparar una mejora.',
        lessons: ['seo', 'embudo', 'comparar-apis'],
        links: [['Estadísticas', 'estadisticas'], ['Conexiones', 'conexiones']], maps: [['marketing', 'medir', 'Del clic a una decisión']],
        example: { title: 'Compara visitas, altas y primeras partidas', steps: ['Define qué acción representa una primera partida.', 'Compara tasas del mismo periodo por app y por campaña.', 'Pasa a Pendientes una hipótesis concreta que puedas comprobar.'] },
      },
      {
        id: 'aprendizaje', title: 'Pendientes y aprendizaje', icon: 'graduation', stack: 'Teoría · Carrera · Software',
        detail: 'Las ideas de producto y las herramientas que quieres investigar se guardan en Pendientes. Teoría explica sus conexiones y Carrera universitaria permite explorar fundamentos técnicos con más recorrido.',
        lessons: ['dev-workspace', 'dev-project-plan', 'dev-project-code', 'dev-project-verify', 'herramientas-google'],
        links: [['Pendientes', 'pendientes'], ['Carrera universitaria', 'carrera'], ['Software interesante', 'software']], maps: [['ia', 'contexto', 'Lleva lo aprendido al próximo encargo']],
        example: { title: 'De una referencia al siguiente experimento', steps: ['Resume qué te interesa de una herramienta y qué harías con ella.', 'Guarda la hipótesis en Pendientes y enlaza su lección.', 'Prueba con contenido ficticio y documenta qué resultado merece incorporarse.'], image: ['/theory-ui-pendientes.webp', 'Captura de Pendientes en el entorno de ensayo.'] },
      },
    ],
  },
];
