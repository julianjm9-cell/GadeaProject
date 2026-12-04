# Rediseño de LA TERRAZA: checklist de paridad

> En el checkpoint del 4 de diciembre esta lista sigue sin una revisión formal registrada. Las pruebas automatizadas cubren parte de sus recorridos, pero no se marcan aquí como revisados sin evidencia por pantalla. Al ejecutarla, contrastar nombres y flujos con la interfaz vigente: hay referencias históricas a Buffer y pasos de publicación. Véase [FASE2-CHECKPOINT.md](FASE2-CHECKPOINT.md).

Objetivo: el rediseño no puede perder ninguna función actual. Cada pantalla se
revisa en el navegador contra esta lista antes de darla por buena.
Estado inicial: funciones tomadas del código (`scripts/educame-dashboard/*.js`),
todavía sin verificar en navegador.

## Inicio (`#inicio`)
- [ ] Saludo y acceso rápido a crear encargo.
- [ ] Estado de conexiones (Codex, Hostinger, uso) en la cabecera.
- [ ] Trabajo reciente con estado (integrado, completado, pendiente).
- [ ] Accesos rápidos: Revisar cambios, Preparar publicación, Crear vídeo, Consultar estadísticas.
- [ ] Tus apps con enlace a cada una.

## Encargos (`#chat`, `#agentes/cola`)
- [ ] Crear encargo (mensaje, adjuntos, motor: Codex / OpenAI / Claude).
- [ ] Cola: en cola, en curso, subiendo a GitHub, necesita respuesta, atención, completado, deshecho.
- [ ] Responder a preguntas del agente; pedir ajuste; reintentar; retomar lote.
- [ ] Ver resultado y comprobaciones de cada encargo.
- [ ] Cancelar ajuste o respuesta en curso.
- [ ] Deshacer la última subida (publication.js).

## Apps (`#apps`)
- [ ] Catálogo de apps con estado (activa, en pausa, privada).
- [ ] Crear aplicación; actualizar; accesos por sección.
- [ ] Editar contenido y recorrido de la app; revisar contenido; gestionar imágenes.
- [ ] Cambiar contraseña y conectar administración de la app.

## Contenido (`#contenido`)
- [ ] Editor de contenido con borrador local y versión actual.
- [ ] Aviso de borrador sin guardar y recuperación (management-recovery.js).

## Gestión (`#gestion`)
- [ ] Vista embebida de administración con datos.

## Cambios (`#cambios`)
- [ ] Revisar cambios pendientes y su diff.
- [ ] Subir o revisar entregas (work-progress.js).

## Operación (`#control`)
- [ ] Estado de GitHub, Hostinger y administración (operation-github/hostinger/admin).
- [ ] Continuar a Hostinger; fusionar en main (operations.js).

## Publicar (`#publicar`)
- [ ] Borrador de publicación por red (texto y vídeo) y elección de perfiles.
- [ ] Enviar ahora o añadir a cola de Buffer; ver estado de cada envío.
- [ ] Actualizar estado de publicaciones.

## Vídeo (`#video`)
- [ ] Generación de clips con Runway: estados (en cola, generando, listo, sin confirmar).
- [ ] Volver a consultar estado; reintentar solo si el envío no está confirmado.

## Estadísticas (`#estadisticas`)
- [ ] Métricas de entregas de agentes y uso.

## Conexiones (`#conexiones`)
- [ ] Codex, OpenAI y Claude: estado y configuración.
- [ ] Búsqueda y canales conectados (channels, properties).
- [ ] Buffer y otros servicios.

## Memoria (`#memoria`)
- [ ] Propuestas de aprendizaje: aceptar o descartar.
- [ ] Editar perfiles de agente; importar memoria.

## Teoría (`#teoria`)
- [ ] Biblioteca de temas con progreso guardado en el navegador.
- [ ] Práctica y enlaces a cada pantalla.

## Transversal
- [ ] Navegación por teclado y foco visible.
- [ ] Modo móvil (menú plegable).
- [ ] Movimiento reducido respetado.
- [ ] Mensajes de error y estados vacíos claros.
