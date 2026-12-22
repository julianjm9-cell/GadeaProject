# Redes por aplicación

## Postiz en Hostinger

La instancia propia está en `https://srv1966580.hstgr.cloud`, el nombre técnico que Hostinger asignó al VPS. Usa Postiz **v2.30.1** (actualizado el 22-12-2026 con el sí de Julian; copia previa `20261222T180508Z`, restaurada en una base de prueba), Compose oficial fijado en `dd4969e5e694cd009619a0d53cff14c21104580b`, PostgreSQL y Redis propios y Temporal. `/opt/postiz` conserva su configuración privada; los volúmenes del proyecto `educame_social` son independientes de las apps. Los puertos de Postiz y Temporal se publican solo en loopback. Caddy ofrece HTTPS y las altas están desactivadas después de crear la cuenta privada de Educame. Los tokens de canales se cifran con el proveedor local de Postiz y su clave de 32 bytes.

**LA TERRAZA → Conexiones → Redes sociales** conecta la instancia mediante el acceso SSH existente. El botón Conectar Postiz de Hostinger recupera la clave de la organización sin mostrarla y la guarda en el almacén cifrado local. No requiere una clave de Buffer. Configuración inicial de cada red guarda sus credenciales en el VPS por SSH y recrea únicamente el contenedor Postiz. El servidor puede tardar un minuto en quedar disponible después de guardar. La tarjeta conserva la configuración y muestra un fallo de conexión real durante ese intervalo.

1. Abrir Configuración inicial de Instagram, Facebook, TikTok o YouTube y registrar la URL de retorno que aparece. Sus paneles oficiales siguen requiriendo la aplicación de desarrollador y los permisos. Copiar identificador y secreto en la tarjeta de LA TERRAZA. No compartirlos en chats ni versionarlos. Pasos para el propietario en la [guía para conectar las redes](marketing/guia-conectar-redes.md).
2. Elegir la app de Educame, pulsar Conectar y aceptar los permisos oficiales. Postiz muestra una página de consentimiento antes de abrir la red. Una autorización abierta bloquea solo otra autorización; puede cancelarse desde la tarjeta.
3. El retorno lleva un estado aleatorio, de un solo uso, ligado al origen local y conservado en disco. Si aparece exactamente un perfil nuevo de esa red, se asigna a la app elegida. En reconexiones o si aparecen varias páginas, revisar App del perfil. Las asignaciones son locales, cifradas, comprobadas en el servidor y sobreviven al reinicio. No se asignan todos los canales a la última app autorizada.
4. Publicar permite Ahora o Programar con fecha y hora locales. La programación se envía al VPS en UTC; no depende del ordenador encendido. Cada destino conserva un recibo antes de contactar con el proveedor. Un reenvío del mismo identificador tras recargar o reiniciar devuelve ese recibo sin repetir la publicación. Una respuesta incierta exige comprobar el calendario antes de iniciar otro envío.
5. **Envío preparado** carga un envío de `marketing/piezas/programacion/*.json`. El navegador manda solo el identificador; el servidor toma los archivos de `marketing/renders/`, comprueba que la pieza sigue aprobada y los sube con `POST /public/v1/upload`, disponible en Postiz v2.26.0. Si falla la subida, el envío queda como rechazado y se puede repetir, porque la publicación se crea después.

TikTok se envía expresamente a la bandeja mediante `content_posting_method=UPLOAD`. La persona termina la publicación en TikTok; no se anuncia como publicación pública automática. El conector de Postiz solicita los permisos que se enumeran en Configuración inicial, incluidos los de estadísticas. Las autorizaciones de plataformas y revisiones oficiales siguen siendo necesarias. YouTube exige elegir visibilidad y si el vídeo está dirigido a niños. Las estadísticas conservan las series devueltas por la red sin inventar totales.

**Mantenimiento.** `infra/install-postiz.py` instala o actualiza solo esta instancia conservando sus secretos; no actualiza la versión de Postiz implícitamente. `infra/postiz-control.py` se instala como `/opt/postiz/control.py` y atiende bootstrap/configure a través de SSH, con secretos por stdin. `infra/postiz-backup.sh` crea una copia SQL verificada y de uploads, junto con la configuración privada. El cron `/etc/cron.d/educame-postiz-backup` la ejecuta cada día a las 04:15 del VPS y conserva catorce días. No publicar esas copias. Para actualizar Postiz, revisar la versión, guardar una copia y cambiar la etiqueta fijada, tanto en `/opt/postiz/compose.override.yaml` como en `infra/install-postiz.py`. Antes de proponer una versión, comprobar cuál es la última publicada; cada actualización requiere la confirmación del propietario. Tras arrancar, esperar a que responda `/api/auth/can-register`: el estado `healthy` del contenedor solo mira la web y puede adelantarse a la API; las actualizaciones de Educame no eliminan este proyecto ni sus volúmenes.

La integración se prueba con respuestas simuladas de OAuth/publicaciones, aislamiento de apps, conflictos, respuesta incierta y recuperación, y con Chromium/WebKit. La conexión HTTP y la clave de organización se comprueban contra la instancia real. Las publicaciones en redes quedan pendientes de la autorización del propietario.

[Instalación oficial](https://docs.postiz.com/self-host/installation/docker-compose) · [API](https://docs.postiz.com/public-api/introduction) · [TikTok](https://docs.postiz.com/self-host/providers/tiktok)

## Conexiones directas

En **Conexiones → Redes sociales → Conexiones directas**, elige la app y conecta Instagram, Facebook, TikTok o YouTube. La configuración de desarrollador se hace una vez por red y puede utilizarse para los perfiles de todas las apps. El consentimiento se completa en la web oficial de cada proveedor. Los clientes, códigos pendientes y tokens se guardan cifrados en el equipo. Las cuentas se asignan por su identificador real, conservando el acceso de otras apps al reconectar el mismo perfil.

Las URL de retorno son `https://educame.tech/api/social-oauth/<red>/callback`, donde red es `instagram`, `facebook`, `tiktok` o `youtube`. El servidor devuelve el código temporal al puerto local 4317. LA TERRAZA valida el estado de un solo uso, su origen y su caducidad antes de canjearlo. Mantén abierto el panel en el equipo donde autorizas.

| Red | Preparación en tu cuenta de desarrollador | Uso |
| --- | --- | --- |
| Instagram | En Meta añade Instagram API con Instagram Login, registra el retorno y copia su Instagram App ID y App Secret en Configuración inicial. Añade tu cuenta profesional como cuenta de prueba y acepta su invitación cuando corresponda. | Publicación de imágenes y reels. La red recibe una URL pública del archivo. |
| Facebook | Configura Facebook Login en una app Meta, registra el retorno y habilita los permisos de páginas que indica el panel. Copia App ID y App Secret. | Publicación en las páginas que administras. Si se descubren varias páginas, asigna cada una a su app en Perfiles conectados. |
| TikTok | Crea una app en TikTok for Developers con Login Kit y Content Posting API, solicita `user.info.basic` y `video.upload`, registra el retorno y guarda Client Key y Client Secret. Añade tus usuarios de prueba mientras esté en sandbox. | Envío de vídeo a la bandeja de TikTok. Se termina la publicación desde sus notificaciones. |
| YouTube | Activa YouTube Data API v3 en Google Cloud, configura la pantalla de consentimiento y un cliente OAuth de tipo aplicación web. Registra el retorno y guarda Client ID y Client Secret. Añade tus cuentas de prueba mientras la aplicación esté en pruebas. | Subida de vídeo con visibilidad y público infantil elegidos en el formulario. |

Los vídeos subidos desde una URL a YouTube o TikTok admiten hasta 128 MB. Se descargan desde un destino HTTPS público comprobado y TikTok los recibe en bloques. Instagram y Facebook obtienen el archivo desde su URL pública. El envío directo usa **Ahora**. Los estados de procesamiento se consultan desde el panel, que termina la publicación de los contenedores de Instagram cuando están preparados. Un recibo incierto conserva su estado y requiere comprobar el perfil antes de repetir.

La desconexión elimina el acceso guardado del perfil en LA TERRAZA. Los permisos concedidos también se pueden retirar en la cuenta de la propia red.

La prueba técnica usa respuestas simuladas de los cuatro proveedores y Chromium/WebKit. El acceso real y los permisos de publicación se comprueban después de autorizar las cuentas del propietario.

[Instagram Login](https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/business-login/) · [Facebook Pages](https://developers.facebook.com/docs/pages-api/posts/) · [TikTok Upload](https://developers.tiktok.com/docs/en/content-posting-api-reference-upload-video) · [YouTube OAuth](https://developers.google.com/identity/protocols/oauth2/web-server)

## Perfiles de Buffer

En Conexiones → Redes sociales, Actualizar perfiles consulta las organizaciones y canales de la cuenta autorizada de Buffer. TikTok se obtiene por la misma consulta que Instagram. Un perfil desconectado o sin permisos muestra ese estado.

Cada perfil muestra sus apps y se le pueden marcar varias, por ejemplo cuando un canal de YouTube es común. La asignación se guarda cifrada en el equipo junto con las conexiones y sobrevive al reinicio. El filtro de app permite revisar sus perfiles. Publicar filtra los destinos según la app del contenido y borra la selección de destinos al cambiar de app. El servidor comprueba también las asignaciones al enviar.

En instalaciones anteriores, los canales siguen disponibles hasta crear las asignaciones. Los perfiles sin asignar permanecen en la vista de todas las apps.

Buffer Free permite hasta tres canales por organización. La agrupación local por apps conserva ese límite. Se puede ampliar el plan de Buffer para incorporar más canales. Integrar directamente cada red requiere sus propios clientes OAuth, permisos, almacenamiento de tokens y comprobación del recibo de publicación. La cuenta de Buffer conectada comparte sus permisos y límites entre las apps.

[Planes y límites oficiales de Buffer](https://support.buffer.com/en-us/articles/buffer-pricing-and-features-6pJrOPuzIt)
