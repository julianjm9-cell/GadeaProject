# HazloTú: una sola contraseña administrada desde LA TERRAZA

Estado: cerrado

Base: `f4c037e`, desplegada y verificada. El propietario pide retirar la doble contraseña, poder editarla desde LA TERRAZA y fijar una nueva clave. Su valor no se incluye en Git.

## Cambio

El registro de aplicaciones es la única fuente de la contraseña. Las dos versiones y las citas aceptan la misma cookie de acceso. El antiguo editor `/admin/hazlotu-access` actualiza ese mismo registro; acepta claves de 6 a 72 caracteres, igual que Apps, y actualiza el catálogo visible. El formulario antiguo de desbloqueo queda como alias compatible que emite la misma cookie, sin pedir otra clave.

Las instalaciones que solo tienen el hash antiguo lo adoptan sin abrir la web al público. Al guardar HazloTú, el hash se incorpora al registro y se elimina la configuración duplicada. La rotación invalida las sesiones anteriores. La comprobación de origen sigue rechazando `null` y dominios ajenos.

## Validación

- 282 pruebas unitarias aprobadas con `npm.cmd test`.
- 164 pruebas backend de control de acceso y apps privadas aprobadas con SQLite aislada.
- Cuatro recorridos aprobados en Chromium de escritorio y WebKit móvil: contraseña errónea y correcta, entrada única, recarga, dos versiones y rotación. Acceso contra FastAPI real de ensayo; citas con datos ficticios y red simulada en el recorrido de reintento.
- La prueba backend conserva citas sin duplicados y comprueba la adopción del hash antiguo.

## Publicación y siguiente paso

Publicado el 10/12/2026 tras aprobación y CI verde. Recibo `7e78ecb4-e680-4eba-a773-91fd9aeec69a`, revisión `d0b97b9`, etiqueta `hazlotu-clave-unica-publicada-2026-12-10`. Revalidado el 13/12. En producción se comprobaron clave incorrecta y correcta, acceso único, recarga, ambas versiones y calendario en Chromium de escritorio y WebKit móvil. Se conservaron cuentas, licencias, progreso, documentos y citas.

La clave ya está configurada. Para cambios futuros usar LA TERRAZA. No repetir el despliegue ni la rotación por este relevo.
