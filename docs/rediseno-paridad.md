# Rediseño de LA TERRAZA: checklist de paridad

Objetivo: el rediseño no puede perder ninguna función actual. Cada pantalla se revisa en el navegador contra esta lista.

## HazloTú · Portafolio V2 · 21 de diciembre de 2026

Se probó `/hazlo-tu/v2` en Chromium a 1440 px y WebKit a 375 px, con movimiento reducido y datos ficticios. Las capturas de escritorio y móvil acompañan a la entrega local.

- [x] Acceso con una sola contraseña, recarga, cambio de versión con el logo y revocación tras cambiar la clave. Se usó el servidor local con SQLite temporal.
- [x] Portada con capturas de Inglés, ESO Adultos y Profesor Particular. Se comprobó la navegación en ambos sentidos, la carga de las seis imágenes y el destino de cada enlace.
- [x] Menú móvil, foco de teclado, cambio entre particulares y empresas, ejemplos de servicios, cierre con Escape y salto a la cita. Se comprobó el asunto del enlace de correo sin enviar mensajes.
- [x] Filtros de proyectos, despliegue de los doce trabajos, preguntas frecuentes e impresión del perfil completo con un filtro activo. Juegos del Hambre conserva su ficha sin enlazar a la página pausada.
- [x] Fecha, hora, modalidad y contacto. Se simuló un fallo de red y se comprobó que el reintento conserva la solicitud y anuncia que queda pendiente de confirmación.

Pruebas reproducibles en `tests/hazlotu-access-browser.test.cjs`, `tests/hazlotu-browser.test.cjs`, `tests/hazlotu-form.test.cjs` y los cinco casos de HazloTú en `backend/tests/test_access_control.py`. Se mantiene el acceso privado. Esta revisión no incluye despliegue.

## LA TERRAZA

**Revisión del 4 de diciembre de 2026 (Claude, F1-07 del [checkpoint](FASE2-CHECKPOINT.md)).** Panel local en `39309d7`, navegador del escritorio (Chromium) con datos reales de la cola local, sin enviar encargos ni publicar. Método: se abrió cada ruta y se registraron los controles visibles. Las funciones que solo aparecen en un estado concreto (una pregunta del agente, un ajuste en curso, un borrador sin guardar) se marcan **(código)**: se comprobó que la interfaz las implementa, pero no se provocó ese estado. Las pruebas automatizadas de `tests/educame-dashboard-browser.test.cjs`, `educame-queue-browser` y `educame-management-browser` cubren esos recorridos en Chromium y WebKit, y pasaron en el [CI del 4 de diciembre](relevos/ci-linux-cierre.md).

Leyenda: `[x]` comprobado en pantalla · `[x] (código)` presente en la interfaz y cubierto por pruebas, sin provocar el estado · `[ ]` pendiente.

**Regresión de Encargos (Codex).** `[x]` Responder con catálogo de modelos temporalmente caído, conservar el borrador al recargar, recuperar un envío cuya respuesta de red se pierde y mostrar una sola tarjeta con la petición original. `tests/educame-queue-browser.test.cjs`: 4/4 en Chromium de escritorio y WebKit móvil, con movimiento reducido y datos ficticios. Capturas locales `encargos-respuesta-chromium.png` y `encargos-respuesta-webkit.png` en `.educame-agents/`. Una primera ejecución concurrente agotó el tiempo de una prueba de WebKit; la repetición aislada aprobó los cuatro recorridos.

**Cierre de Encargos · 10 de diciembre (Codex).** `[x]` Historial completo y una sola tarjeta por objetivo tras 16 ajustes; publicación y reversión conservadas, mensajes originales reconciliados con recibos. `[x]` Motor efectivo, agente cuando consta y consumo medido, con «Sin datos» para históricos sin medición. `[x]` Disponible/Trabajando y recuperación de consultas tras una desconexión. 282 unitarias; los recorridos de Encargos y del panel aprobaron en Chromium y WebKit. En la pasada completa de gestión falló una espera de confirmación de aviso en WebKit; pasó al repetir ese recorrido solo. `[x]` Las 14 rutas de la skill comprobadas en el panel real a 1440 y 375 px, con Tab, foco visible y movimiento reducido; sin errores JavaScript ni desbordamientos. Capturas privadas: `.educame-agents/repair-evidence/encargos-{chromium,webkit}.png`, `inicio-{chromium,webkit}.png` y `ui-check.json`. El aviso de despliegue pendiente de Hostinger sigue siendo válido. [Relevo común](relevos/terraza-alineacion-2026-12-10.md).

## Inicio (`#inicio`)
Rehecho el 8 de diciembre de 2026 (Claude): solo lo que sirve para actuar. Se retiraron la foto, los accesos rápidos (la barra lateral ya los tiene) y el enlace «Aprender» (Teoría está en la barra lateral).
- [x] Fecha, saludo y resumen («N encargos en marcha · N cosas necesitan tu atención» o «Todo al día»).
- [x] Pedir algo desde Inicio: texto, **Para** (cualquier app o una concreta) y **Enviar a Encargos**; sin app va a la conversación general. Ctrl+Enter envía; el borrador se conserva al recargar.
- [x] **Necesita tu atención**: preguntas de agentes y encargos con problemas (misma cola que Encargos, `queue-view.js`) y cambios en GitHub sin publicar en Hostinger, cada uno con su acción.
- [x] **En marcha**: encargos en curso, subiendo, resolviéndose solos o en cola.
- [x] **Terminado hace poco**: los 5 últimos completados con su fecha; enlace a Cambios.
- [x] Cabecera con Hostinger, uso de Codex, Codex conectado y Claude (sin cambios).
- [x] **Tus apps**: cada app abre su ficha en Apps (`#apps/{id}`) y el enlace ↗ abre la web publicada.

## Encargos (`#chat`, `#agentes/cola`)
- [x] Crear encargo: mensaje, **Adjuntar imágenes**, **Motor y modelo** (Reparto automático, Codex local, Claude Code; OpenAI y Claude API cuando se configuran).
- [x] (código) Cola con estados: En cola, Completado (vistos); Subiendo a GitHub, Necesita atención, pregunta del agente y deshecho en `queue-view.js` y `panel.js`.
- [x] Responder a preguntas del agente, **Pedir ajuste** y **Retomar** visibles; Reintentar (código).
- [x] **Resultado y comprobaciones** de cada encargo.
- [x] (código) Cancelar ajuste (`chat.js`).
- [x] **Deshacer última subida**.

## Agentes y skills (`#equipo`)
- [x] Chromium y WebKit comprueban el editor existente, la creación de agentes, las fichas y filtros del catálogo y la incorporación de una skill al borrador conservando lo escrito.

## Apps (`#apps`, `#apps/{id}`)
Rehecha el 8 de diciembre de 2026 (Claude): lista de apps a la izquierda (fila de fichas desplazable en móvil) y ficha de la app elegida con dirección propia.
- [x] Lista con logo, acceso real del servidor y trabajo en marcha por app; la elección se conserva al recargar.
- [x] **Pedir un cambio**: App / Landing / Redes sociales (solo App en apps personales) y **Enviar a Encargos**, que lo añade a la cola de esa conversación en un paso; **Ver la conversación de …** abre el subchat con su borrador.
- [x] **Trabajo reciente** de la app (una fila por encargo, con sus iteraciones automáticas agrupadas).
- [x] Acceso **Pública / Privada / Pausada** con el estado del servidor; cambiar contraseña.
- [x] **Crear aplicación**, **Actualizar**, **Conectar administración**, **Accesos guardados**, **Abrir app ↗**, **Ver landing ↗**.
- [x] **Revisar contenido**, **Gestionar usuarios** y **Editar contenido** (GADEOS) con su editor de imágenes.
- [x] `tests/educame-app-catalog-browser.test.cjs` en Chromium (escritorio) y WebKit (móvil), con datos ficticios.

## Contenido (`#contenido`, `#contenido/{id}`)
Rehecha el 8 de diciembre de 2026 (Claude), con el mismo patrón que Apps: apps a la izquierda, piezas de la app y editor al lado (en pantallas estrechas el editor sustituye a la lista).
- [x] Apps con su número de piezas, tipos (Todo, Temario, Juegos, Interfaz, Landing) con recuento y buscador; filtro recordado al recargar.
- [x] Sin búsqueda se exploran las piezas principales (temas, juegos, pantallas) con las piezas que contienen; con búsqueda aparece cualquier pieza. **Mostrar más** pasa de 80 en 80.
- [x] Editor en la página con dirección propia: campos marcados al cambiarlos, «Ver texto actual», pieza padre e hijas, borrador automático (navegador y LA TERRAZA), **Aplicar correcciones** y **Mejorar esta pieza con un agente**.
- [x] Recarga en `#contenido/{id}` reabre la pieza con su borrador; **Editar planning y pruebas guardados** en GADEOS; revisión pendiente del agente.
- [x] `tests/educame-content-browser.test.cjs` en Chromium y WebKit con datos ficticios.

## Software interesante (`#software`, `#software/{id}`)
Rehecha el 8 de diciembre de 2026 (Claude): biblioteca de herramientas con lista y ficha.
- [x] Lista con buscador y estados **Todas / Por probar / La uso / Descartada** (con recuento); la elección se recuerda.
- [x] Ficha con **Abrir ↗**, estado con un clic, resumen, usos y categoría; **Editar** en la propia ficha; **Borrar** con confirmación en la ficha.
- [x] **Añadir herramienta**: el nombre se propone a partir del enlace; validación de campos y de enlaces `http(s)`.
- [x] **Encargar una prueba en Educame** deja el encargo escrito en Encargos, sin enviarlo.
- [x] Las fichas guardadas sin estado se muestran como «Por probar». `tests/educame-dashboard-browser.test.cjs` (Chromium escritorio y WebKit móvil) y `tests/educame-software.test.cjs`.

## Gestión (`#gestion`)
- [x] Sesión administrativa activa con Resumen, Modelos de IA y Anuncios por app (vista embebida de la administración).

## Cambios (`#cambios`)
- [x] Historial Git con filtros de app y origen, archivos por commit y paginación; **Consultar GitHub**, **Comprobar Hostinger**, **Generar comando**.
- [x] (código) Subir o revisar entregas (`work-progress.js`).

## Operación (`#control`)
- [x] Pestañas GitHub, Hostinger y Gestión de apps; Solicitudes de cambios.
- [x] Despliegue a Hostinger con plan, código de confirmación y recibo: usado de verdad el 4 de diciembre (`39309d7`, recibo `5c2799cb`). Fusionar en main (código).

## Publicar (`#publicar`)
- [x] Publicación por app con texto, formato (texto, imagen, vídeo) y elección de perfiles.
- [x] **Carrusel (2 a 10 imágenes)**, una URL por línea, para Instagram y Facebook, y **Dónde en Instagram** (Publicación o Story). Los dos van por Postiz; Buffer y las conexiones directas los rechazan. Comprobado en Chromium escritorio y WebKit móvil el 22-12-2026 (`04b4158`).
- [x] **Envío preparado**: rellena el formulario con un envío de `marketing/piezas/programacion/` y sube sus archivos desde este equipo mediante Postiz. Al cambiar la app, el formato o el lugar vuelve al formulario manual. Comprobado en Chromium escritorio y WebKit móvil el 22-12-2026.
- [x] Cuándo: Ahora, **Programar con Postiz** o Cola de Buffer; **Revisar envío**, vista previa e **Historial de envíos**.
- [ ] Publicación real en cada red: pendiente de autorizar perfiles (F1-06).

## Vídeo (`#video`)
- [x] Generación con Runway (descripción, formato 9:16 o 16:9, **Generar vídeo**, vídeos recientes); estados y reintento solo si no está confirmado (código).
- [ ] Generación real: Runway sin configurar en Conexiones.

## Estadísticas (`#estadisticas`)
- [x] Google, Redes y Actividad local; propiedad, app y periodo.
- [ ] Datos reales de Google: Search Console sin autorizar (F1-11).

## Conexiones (`#conexiones`)
- [x] Agentes e IA (Codex, Claude Code, OpenAI y Claude API).
- [x] Postiz por app, conexiones directas (Instagram, Facebook, TikTok, YouTube) con URL de retorno, perfiles conectados y estadísticas.
- [x] Buffer y generadores de vídeo.

## Memoria (`#memoria`)
- [x] Ficha del producto, criterios confirmados, **Añadir criterio**, archivados y contexto actualizado.
- [x] Copiar, descargar e **Importar tu memoria de otro equipo**. Los perfiles de agente se editan en Encargos → **Gestionar agentes**.

## Teoría (`#teoria`)
- [x] Guía de Educame y Ruta de desarrollo; temas con **Marcar como aprendida** (progreso en el navegador).
- [x] Práctica y enlace a la pantalla de cada lección.
- [x] Portada ilustrada, ampliaciones por lección, diagramas y vistas de apps. Chromium y WebKit comprueban carga de imágenes, teclado, búsqueda, navegación entre rutas y progreso tras recargar en `Centro de mando`.
- [x] Mapa de Educame con cinco recorridos, tecnologías enlazadas con sus lecciones y enlaces de vuelta a las etapas. `Centro de mando` comprueba apertura con teclado, enlaces entre mapas, historial del navegador, recarga y retorno a Encargos en Chromium y WebKit.
- [x] La entrada a Teoría muestra la arquitectura general. Los doce componentes enlazan a pantallas, recorridos y lecciones, con ejemplos y capturas de ensayo. La prueba `Centro de mando` verifica el ida y vuelta y que marcar una lección actualiza el mapa y la siguiente recomendación.

## Pendientes (`#pendientes`, 6 de diciembre)
- [x] Las 25 líneas del plan se cargan una vez; nuevas ideas y edición con bloque y estado.
- [x] Consulta del informe, herramientas y seis meses mediante desplegables; enlaces externos seguros.
- [x] Búsqueda, filtros y estado guardado tras recarga en Chromium escritorio y WebKit móvil (390 px), sin desbordamiento, con movimiento reducido.
- [x] Reinicio del almacén sin duplicar ni pisar ediciones más recientes: `educame-pending.test.cjs`. No ejecuta encargos ni publica.

## Transversal
- [x] Foco visible (`:focus-visible` en las hojas de estilo).
- [x] Modo móvil con botón **Menú** (comprobado en 375 px el 3 de diciembre).
- [x] Movimiento reducido (`prefers-reduced-motion`).
- [x] Estados vacíos y errores con mensaje (avisos y `role="alert"`); revisar caso a caso cuando aparezcan.

**Resultado:** no se ha encontrado ninguna función perdida en el rediseño. Las tres casillas abiertas dependen de credenciales del propietario (redes, Runway, Search Console), no de la interfaz.
