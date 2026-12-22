# Guía para conectar tus redes

Para que LA TERRAZA publique por ti, Instagram, Facebook, YouTube y TikTok te piden crear una vez una «app de desarrollador». Es solo un permiso: te da dos claves, un identificador y un secreto, que pegas en LA TERRAZA. No hay que programar nada y es gratis.

**Pega las claves solo en LA TERRAZA.** No las envíes por el chat ni las guardes en un documento del proyecto.

| Orden | Red | Primera pieza prevista | Qué te puede retrasar |
| --- | --- | --- | --- |
| 1 | Instagram y Facebook (Meta) | 11 de enero | Meta puede pedirte verificar tu negocio con documentos |
| 2 | YouTube (Google) | 14 de enero | Nada conocido: no pide revisión para uso personal |
| 3 | TikTok | 17 de febrero | Hay que comprobar que su modo de pruebas permite el envío |

Pasos consultados en las páginas oficiales el 22-12-2026. Los he leído, pero no he podido recorrerlos con tu cuenta: si un botón se llama distinto, haz una captura **sin las claves** y pregúntame.

## Antes de empezar

1. Abre **LA TERRAZA** desde el icono del escritorio y entra en **Conexiones → Redes sociales**.
2. Pulsa **Conectar Postiz de Hostinger**. Si ya pone «Conectado», sigue.
3. Comprueba que tienes estos perfiles. Para empezar bastan los de Profesor y el canal de YouTube:
   - Una **página de Facebook** de Profesor Particular que administres tú.
   - Un **Instagram** de Profesor Particular, público y de tipo **profesional** (empresa o creador). Se cambia gratis en los ajustes de Instagram.
   - Un **canal de YouTube** para Educame.

Más adelante harán falta la página de Facebook y el Instagram de ESO, el Instagram de Inglés y un TikTok. Las apps de Meta, Google y TikTok sirven para todas tus apps: no hay que repetirlas.

## 1. Meta: crear la app

1. Entra en [Meta for Developers](https://developers.facebook.com/apps/creation/) con el Facebook que administra la página. La primera vez te pedirá registrarte como desarrollador.
2. Ponle nombre, por ejemplo `Educame Redes`, y tu correo de contacto.
3. En los casos de uso, abajo del todo, elige **Other** (Otro) → **Business** (Negocios). Si te ofrece un porfolio comercial, elige el tuyo.
   - Si no aparece «Otro», elige **Manage everything on your Page** y **Manage messaging and content on Instagram**.
4. En **App settings → Basic** (Configuración → Básica) rellena:

| Campo | Qué poner |
| --- | --- |
| Política de privacidad | `https://educame.tech/privacidad` |
| Condiciones del servicio | `https://educame.tech/aviso-legal` |
| Eliminación de datos | `https://educame.tech/privacidad` |
| Icono, si lo pide | [icono-1024.png](../../marketing/marca/educame/icono-1024.png) |

### Facebook

1. En el menú de la app añade **Facebook Login for Business** y abre **Settings**.
2. En **Redirect URI** pega esta dirección y guarda:

```text
https://srv1966580.hstgr.cloud/integrations/social/facebook
```

3. Comprueba que la app tiene estos permisos y añade los que falten: `pages_show_list`, `business_management`, `pages_manage_posts`, `pages_manage_engagement`, `pages_read_engagement` y `read_insights`.
4. Copia **App ID** y **App Secret** de **App settings → Basic**.
5. En LA TERRAZA abre **Facebook → Configuración inicial**, pégalos y pulsa **Guardar acceso**. Espera un minuto: Postiz se reinicia.

### Instagram

1. En la misma app añade **Instagram** y abre **API setup with Instagram login**.
2. Pulsa **Add all required permissions**. Comprueba que están `instagram_business_basic`, `instagram_business_content_publish`, `instagram_business_manage_comments` e `instagram_business_manage_insights`.
3. En **Generate access tokens** pulsa **Add account** y entra con el Instagram de Profesor. No hace falta copiar ningún token.
4. Sáltate **Configure webhooks**: no lo usamos.
5. En **Set up Instagram business login** pulsa **Set up** y pega esta dirección:

```text
https://srv1966580.hstgr.cloud/integrations/social/instagram-standalone
```

6. Copia **Instagram app ID** e **Instagram app secret**. **Son distintos de los de Facebook.**
7. En LA TERRAZA abre **Instagram → Configuración inicial**, pégalos y pulsa **Guardar acceso**.

### Pasar la app a «Activo»

Mientras la app esté en modo **Desarrollo**, lo que publique solo lo ves tú. Cambia el modo a **Live** (Activo) en la barra superior de la app.

- **No necesitas la revisión de Meta** (App Review) para publicar en cuentas que son tuyas: basta el «acceso estándar».
- **Meta puede pedirte la verificación del negocio** antes de activarla. Se hace en su web, con tus datos de autónomo. Es el único paso que puede tardar días: por eso conviene empezar por aquí.

## 2. YouTube

1. Entra con la cuenta de Google **que creó el canal** en el [modo Personal de Google Cloud](https://console.cloud.google.com/auth/overview/personal). Crea un proyecto nuevo, aparte del que usa Educame para entrar con Google.
2. Tipo de aplicación: **Web application**. En las direcciones de retorno pega:

```text
https://srv1966580.hstgr.cloud/integrations/social/youtube
```

3. Acepta las condiciones y pulsa **Continue**. Copia **Client ID** y **Client secret** en ese momento: **el secreto no se vuelve a mostrar**.
4. En ese mismo proyecto pulsa **Enable** (Habilitar) en [YouTube Data API v3](https://console.cloud.google.com/apis/library/youtube.googleapis.com) y en [YouTube Analytics API](https://console.cloud.google.com/apis/library/youtubeanalytics.googleapis.com). Comprueba arriba que está elegido el proyecto nuevo.
5. En LA TERRAZA abre **YouTube → Configuración inicial**, pégalos y pulsa **Guardar acceso**.

**Por qué el modo Personal:** no pide verificación y el permiso no caduca. En el modo «de prueba» caduca cada 7 días y dejarían de salir los vídeos programados.

**Si da el error `client_user_mismatch`:** has entrado con otra cuenta, o el canal es una «cuenta de marca». Google no aclara si el modo Personal admite cuentas de marca. En ese caso crea otro proyecto de tipo **External** y pulsa **Publish app** en **Audience**. Verás un aviso de «app no verificada» al conectar; es tu propia app y puedes continuar.

## 3. TikTok

Julian decidió el 22-12-2026 usar Postiz también para TikTok. Se hace en **Sandbox**, el modo de TikTok para probar con tus propias cuentas (hasta 10) sin pasar revisión.

**No pulses «Submit for review».** TikTok no aprueba apps de uso privado, y la nuestra lo es.

1. Entra en [TikTok for Developers](https://developers.tiktok.com/apps/), crea tu cuenta de desarrollador y pulsa **Connect an app**. Puedes ponerla a tu nombre.
2. Cambia el selector de arriba de **Production** a **Sandbox**, pulsa **Create Sandbox** y ponle nombre, por ejemplo `Educame`.
3. Rellena los datos básicos: el icono ([icono-1024.png](../../marketing/marca/educame/icono-1024.png)), la categoría, la descripción y la plataforma **Web** con `https://educame.tech`. Condiciones: `https://educame.tech/aviso-legal`. Privacidad: `https://educame.tech/privacidad`.
4. En **Add products** añade **Login Kit** y **Content Posting API**, y activa **Direct Post**. En la dirección de retorno (**Redirect URI**) de Login Kit pega:

```text
https://srv1966580.hstgr.cloud/integrations/social/tiktok
```

5. Añade estos permisos (**Scopes**). Postiz los pide todos juntos y, si falta uno, la conexión puede fallar: `user.info.basic`, `user.info.profile`, `user.info.stats`, `video.list`, `video.upload` y `video.publish`.
6. Pulsa **Apply changes**.
7. En **Sandbox settings → Target users** pulsa **Add account** y entra con tu TikTok. Puede tardar hasta una hora en activarse.
8. Con el selector en **Sandbox**, copia **Client key** y **Client secret**. En LA TERRAZA abre **TikTok → Configuración inicial**, pégalos y pulsa **Guardar acceso**.

**Qué pasa al llegar la hora:** Postiz manda el vídeo a tu bandeja de TikTok y tú lo publicas desde el aviso del móvil.

- El vídeo llega **sin el texto**: cópialo de la ficha de la campaña y pégalo.
- En `listening-estacion`, activa tú la etiqueta de **contenido generado con IA**, porque la voz es sintética y ese ajuste tampoco llega.
- Termínalo el mismo día: según Postiz, a las 24 horas se descarta.

**Lo que no está confirmado:** TikTok dice que en Sandbox no se pueden publicar vídeos públicos con su API, pero no aclara si el envío a la bandeja funciona. Lo comprobaremos con una prueba. Si no funciona, esos dos vídeos se suben a mano desde el móvil.

## 4. Autorizar cada perfil

1. En **Conexiones → Redes sociales**, elige **Profesor Particular** en **App del perfil**.
2. Pulsa **Conectar Facebook**, acepta los permisos y elige la página de Profesor.
3. Repite con **Conectar Instagram** y **Conectar YouTube**.
4. En **Perfiles conectados** comprueba que cada uno tiene su app.

Autoriza los perfiles de uno en uno. Si una autorización se queda a medias, pulsa **Cancelar autorización abierta**.

El canal de YouTube es común, y el panel solo deja asignarlo a una app. Déjalo en Profesor en enero y cámbialo cuando toque programar Inglés o Diplomator. Lo ya programado no se pierde. Con TikTok pasa lo mismo si usas una sola cuenta para Inglés y ESO.

## 5. Probar antes de programar el lote

Avísame cuando estén conectados. Antes de programar nada haremos una prueba con **una pieza que tú elijas y con tu sí**: se publica, la miras desde otro móvil sin tu sesión para confirmar que es pública y, si quieres, la borras.

## Si Meta no está lista el 11 de enero

Las piezas están hechas. Se pueden subir a mano desde Meta Business Suite y YouTube Studio, que son gratuitos, o mover las fechas manteniendo el orden.

## Fuentes

- Meta: [crear una app](https://developers.facebook.com/docs/development/create-an-app/) · [app para Instagram](https://developers.facebook.com/documentation/instagram-platform/create-an-instagram-app) · [Instagram](https://developers.facebook.com/documentation/development/create-an-app/instagram-use-case) · [Páginas](https://developers.facebook.com/documentation/development/create-an-app/pages-use-case) · [modos de la app](https://developers.facebook.com/docs/development/build-and-test/app-modes) · [cuentas propias sin revisión](https://developers.facebook.com/docs/instagram-platform/overview)
- Google: [modo Personal](https://support.google.com/cloud/answer/15544987) · [cuándo no hace falta verificar](https://support.google.com/cloud/answer/13464323) · [caducidad a los 7 días](https://developers.google.com/identity/protocols/oauth2#expiration) · [vídeos públicos sin auditoría](https://developers.google.com/youtube/v3/guides/quota_and_compliance_audits)
- TikTok: [crear la app](https://developers.tiktok.com/doc/getting-started-create-an-app) · [Sandbox](https://developers.tiktok.com/doc/add-a-sandbox) · [normas de revisión](https://developers.tiktok.com/doc/app-review-guidelines) · [envío a la bandeja](https://developers.tiktok.com/doc/content-posting-api-get-started-upload-content)
- Postiz: [Facebook](https://docs.postiz.com/self-host/providers/facebook) · [Instagram](https://docs.postiz.com/self-host/providers/instagram) · [YouTube](https://docs.postiz.com/self-host/providers/youtube) · [TikTok](https://docs.postiz.com/self-host/providers/tiktok)
