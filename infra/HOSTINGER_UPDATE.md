# Actualizar la suite en Hostinger

## Correo de cuentas

Tras desplegar la versión que incorpora `infra/activar-correo-gmail.py`, verifica el remitente con el propietario del buzón educamesuite@gmail.com. Usa la verificación en dos pasos y una [contraseña de aplicación de Google](https://support.google.com/accounts/answer/185833?hl=es) creada para Educame. Si Google no ofrece esa opción, deja el envío desactivado hasta acordar otra vía. No copies credenciales en mensajes, argumentos, capturas ni documentos.

Desde PowerShell, con el alias SSH habitual, ejecuta

```powershell
ssh -t educame-terraza "cd /opt/educa-suite && python3 infra/activar-correo-gmail.py"
```

Introduce la contraseña de aplicación solo en la entrada oculta. La prueba envía un código al propio buzón. Verifica que llega, teclea el código en esa terminal y escribe `ACTIVAR` para recrear solo el backend. Cancelar antes conserva la instalación. Comprueba que `/auth/account/status` devuelve `email_enabled` activo. Eso acredita la configuración, la entrega real de enlaces se prueba por separado.

Usa una dirección de ensayo autorizada sin cuenta previa. Prueba [alta y recuperación](../docs/PILOTO-PROFESOR.md) y registra solo el resultado. Nunca restablezcas una cuenta de administración para ensayar. La configuración privada queda en `.env.account-mail` con permisos 0600. El despliegue la incluye en la copia privada como `account-mail.env`. Para revertir el alta del remitente, retira ese archivo de configuración a un lugar privado fuera de la instalación, recrea el backend con `docker compose up -d --no-deps --no-build --force-recreate --wait backend`, verifica el estado y revoca la contraseña de aplicación en Google. No compartas copias ni vuelques variables de entorno.

## Actualización del servidor

Desde la carpeta donde está instalado este repositorio en el VPS, con Docker Compose v2 y la configuración `.env` existente:

```bash
git pull --ff-only origin main && bash infra/deploy-hostinger.sh
```

Si prefieres subir el ZIP de entrega, descomprímelo **dentro de la carpeta de la instalación existente** (por ejemplo, `/opt/educa-suite`), conservando el `.env` y los volúmenes Docker, y ejecuta `bash infra/deploy-hostinger.sh`. El ZIP no contiene `.env`, contraseñas ni datos de usuarios. No descomprimas el paquete en una subcarpeta anidada dentro de `educa-suite`.

El script construye primero la imagen, espera a PostgreSQL, guarda una copia verificada de la base de datos y del `.env` en `backups/`, ejecuta las migraciones, actualiza los contenedores y comprueba las rutas públicas, el acceso privado, el dashboard y la configuración de Caddy. Un error detiene el proceso: no continúa con los pasos siguientes ni anuncia éxito.

La imagen incorpora la revisión Git usada al construirla. Solo al terminar todas
las comprobaciones, el script registra esa revisión como despliegue verificado.
`/api/public/release` informa de la imagen en ejecución y de ese recibo, sin
credenciales y sin caché. LA TERRAZA compara estos datos con `main` consultado en
GitHub: **Sincronizado**, **Pendiente** o **Sin verificar**, con la fecha de consulta.
No necesita SSH para leer este estado; SSH sigue siendo necesario para desplegar
desde el panel. Un `git pull`, generar un comando o una entrega subida a GitHub
no acredita el despliegue. La primera actualización de una instalación antigua
activa esta identificación; hasta entonces debe mostrarse Sin verificar. Un ZIP
sin revisión comprobable o un checkout modificado puede desplegarse, pero su
revisión queda sin identificar y no se anuncia como sincronizada.

También compara el contenido de los escritorios de Profesor Particular antes y
después de migrar. Una alteración detiene el despliegue y conserva la copia previa
para revisarla; no restaura automáticamente datos encima del trabajo actual.
La migración 0020 añade el historial recuperable por cuenta. Tras actualizar,
recarga las pestañas de Profesor Particular para activar el guardado con revisión.
Las pestañas antiguas no pueden sobrescribir datos existentes sin esa protección.
Consulta `docs/profesor-historial-recuperacion.md`.

No ejecuta `bootstrap`, no cambia contraseñas, no elimina volúmenes y no sobrescribe `.env`. Los usuarios, licencias y contenidos existentes se conservan. Las claves de IA y OAuth siguen siendo las configuradas en el servidor. Este es un procedimiento de actualización, no de instalación inicial.

El acceso SSH de LA TERRAZA conserva permisos privados para sus recibos, copias y configuración. La actualización Git usa permisos normales para el código público y el script restablece la lectura de `admin/` para Nginx. Esto evita un 403 del dashboard de respaldo cuando un archivo se creó bajo una máscara restrictiva; no cambia permisos del `.env` ni de las copias.

Los documentos se conservan en el volumen `educa_suite_documents`. Si el backend está en marcha, el script también guarda sus documentos en `documents.tar`; al incorporar por primera vez un volumen vacío, recupera ahí los archivos existentes antes de actualizar el contenedor.

Profesor Particular queda disponible en `/profesor`, `/profesor/login`, `/profesor/demo` y `/profesor-particular`. El dashboard sigue en `/admin-dashboard/`. La imagen incluye el código de la app, su landing y la captura de presentación; el dashboard usa el directorio `admin/` del repositorio.

La política de privacidad pública está en `https://educame.tech/privacidad` y aparece enlazada desde la portada y el acceso a Profesor Particular. Tras el despliegue, comprueba que la URL abre sin iniciar sesión antes de añadirla en Google Auth Platform → Información de la marca.

El registro inicial utiliza el plan `PROFESOR_FREE` por defecto. Los días de acceso y créditos iniciales se configuran con `PROFESOR_SIGNUP_DAYS` y `PROFESOR_SIGNUP_CREDITS`; consulta sus valores efectivos en la configuración del servidor. También puedes configurar `PROFESOR_SIGNUP_ENABLED` y `PROFESOR_SIGNUP_PLAN`. Cambiar estos valores afecta solo a altas futuras: no cambia ni renueva las cuentas existentes. Tras desplegar, comprueba `/auth/profesor/signup-settings` para verificar el plan anunciado en la landing.

Si Git informa de cambios locales o divergencia, no uses `reset --hard`: revisa esos cambios antes de actualizar. Si falla Docker, consulta `docker compose logs --tail=80 backend reverse-proxy`. Una migración fallida requiere revisar el error antes de repetir; no se restaura automáticamente una copia sobre la base de datos activa.

Las comprobaciones del script se ejecutan dentro de la red Docker. Tras completarlo, abre la portada y `/profesor/login` usando el dominio o la IP habituales para confirmar también el acceso público, DNS y HTTPS.

Las secciones de GADEOS se gestionan desde LA TERRAZA, en **Apps → GADEOS → Editar contenido → Accesos por sección**. Si se fijó `GADEOS_HOME_ONLY=true` en el `.env` del VPS, establece `GADEOS_HOME_ONLY=false` al actualizar para habilitar los desbloqueos por sección. El valor predeterminado es `false`.
