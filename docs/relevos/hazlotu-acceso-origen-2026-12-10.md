# HazloTú: error «Origen no permitido» al entrar

Estado: cerrado

Base: `284fff6`, desplegada en Hostinger mediante el recibo `6798d041-3080-4fdc-b71a-b8c65532bcc3`. El propietario comunica el error de `/hazlo-tu/unlock` con una captura y pide corregirlo.

## Causa reproducida

Con HazloTú privada en el catálogo, la respuesta usa `Referrer-Policy: no-referrer`. Después de la primera puerta de acceso, el formulario nativo de HazloTú envía `Origin: null` en Chromium. La cookie `educame_gate_hazlotu` activa la comprobación de origen y el servidor devuelve 403 antes de comprobar la contraseña. Las pruebas anteriores de contraseña usaban el cliente HTTP sin un navegador y no reproducían esa combinación.

La prueba nueva usa FastAPI, SQLite temporal y dos contraseñas ficticias; no lee credenciales ni datos del VPS. Antes del cambio, Chromium falla con el mismo 403 y registra `Origin: null`.

## Corrección

Solo las respuestas privadas de `/hazlo-tu` y `/hazlo-tu/v2` usan `Referrer-Policy: same-origin`: el navegador conserva el origen en el formulario y sigue omitiendo el referente hacia otras webs. La validación CSRF permanece igual y rechaza `null` y dominios ajenos. No se cambia ninguna contraseña, cookie, visibilidad, licencia, cita ni contenido de las dos versiones.

## Evidencia

- Cuatro recorridos de HazloTú aprobados en Chromium de escritorio y WebKit móvil: entrada privada real, contraseña incorrecta/correcta, recarga, alternancia de versiones y reintento de citas sin duplicados. Red de las citas simulada; acceso probado contra FastAPI real de ensayo.
- `npm.cmd test`: 282/282 aprobadas.
- Backend: 163/163 pruebas de control de acceso y apps privadas aprobadas con SQLite de ensayo.
- El acceso real entra en el grupo `gestion` de CI mediante `hazlotu-access-browser.test.cjs`.
- Capturas privadas de la corrección: `.educame-agents/repair-evidence/hazlotu/` de la instalación principal.

## Publicación

La corrección se prepara y sube con su CI. El despliegue conserva la aprobación para su revisión concreta, según la guía. El permiso anterior correspondía a `284fff6`; ese despliegue sí terminó sincronizado. Este relevo no da por reparada la página pública antes de desplegar la corrección.

Desplegado `f4c037e` con CI verde y autorización explícita: recibo `1c38db2a-e738-44bf-9f66-68615fca7afa`, etiqueta `hazlotu-acceso-publicado-2026-12-10`. Local, GitHub y revisión pública/verificada coincidieron; Chromium y WebKit enviaron el origen correcto. El encargo posterior de contraseña única tiene su propio relevo.
