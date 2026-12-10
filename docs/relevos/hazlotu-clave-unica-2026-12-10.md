# HazloTú: una sola contraseña administrada desde LA TERRAZA

Estado: pendiente de despliegue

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

Publicar esta revisión solo con aprobación concreta del propietario y CI verde, según la guía. Establecer la clave solicitada con el servicio administrativo del servidor y comprobar la entrada real en producción. Conservar cuentas, datos y copias. El recibo y la revisión pública/verificada se registrarán en una etiqueta operativa de esta misma revisión, sin crear un commit posterior que vuelva a separar local, GitHub y Hostinger.
