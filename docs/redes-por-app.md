# Redes por aplicación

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

Cada perfil tiene un selector de app. La asignación se guarda cifrada en el equipo junto con las conexiones y sobrevive al reinicio. El filtro de app permite revisar sus perfiles. Publicar filtra los destinos según la app del contenido y borra la selección de destinos al cambiar de app. El servidor comprueba también las asignaciones al enviar.

En instalaciones anteriores, los canales siguen disponibles hasta crear las asignaciones. Los perfiles sin asignar permanecen en la vista de todas las apps.

Buffer Free permite hasta tres canales por organización. La agrupación local por apps conserva ese límite. Se puede ampliar el plan de Buffer para incorporar más canales. Integrar directamente cada red requiere sus propios clientes OAuth, permisos, almacenamiento de tokens y comprobación del recibo de publicación. La cuenta de Buffer conectada comparte sus permisos y límites entre las apps.

[Planes y límites oficiales de Buffer](https://support.buffer.com/en-us/articles/buffer-pricing-and-features-6pJrOPuzIt)
