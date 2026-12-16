# Piloto y cuentas · 14 de diciembre

## Resultado del 16 de diciembre

Se interpretó «sigue» tras concretar la revisión como confirmación para la publicación de `14b949f`. Recibo de Operación `bfb1ae0b-31b9-4a42-a642-3975afd0a642`. [CI previa](https://github.com/julianjm9-cell/GadeaProject/actions/runs/49274831851) y [CI de main](https://github.com/julianjm9-cell/GadeaProject/actions/runs/49759348786) aprobadas. El panel, las ramas de publicación y Hostinger coincidieron. Se comprobó el acceso en Chromium y WebKit tras un 502 durante el reinicio.

Se restauraron las copias del 13 y del 16 de diciembre en una base temporal, se comprobaron las 35 versiones de escritorios y se recuperaron los 19 archivos en un directorio aislado. Las huellas de los archivos coincidieron. Se retiraron los datos temporales y se verificó la integridad de producción. El recibo completo está en la etiqueta `piloto-cuentas-2026-12-14-publicada-2026-12-16`.

El propietario aplazó Gmail. No se envió ningún correo. El alias SSH del panel no concede una consola remota interactiva. Cuando se retome, usar el asistente privado de Windows con entrada local oculta o la consola interactiva del VPS. Sigue pendiente el [piloto con docente](../PILOTO-PROFESOR.md).

## Situación inicial

Base publicada al iniciar el trabajo, `dcd764b`. Rama de preparación `codex/educame-cuentas`. El estado de producción se comprueba en Operación y en `/api/public/release`.

- [Prueba con un docente](../PILOTO-PROFESOR.md) preparada para dos días. El docente puede empezar en la demo sin esperar al correo. Faltan una persona voluntaria y sus observaciones anónimas. No se ha enviado ninguna invitación.
- Alta de Profesor Particular y ESO con nombre y correo, contraseña al activar y vuelta al producto correcto. Sesiones previas revocadas al recuperar. Verificado en local con datos ficticios, API, SMTP de ensayo y navegadores. Se cubren enlaces usados, caducados y el fallo de reenvío.
- Hostinger pudo conectar por TLS con Gmail. El propietario eligió educamesuite@gmail.com. Falta [autorizar el envío](../../infra/HOSTINGER_UPDATE.md#correo-de-cuentas) después de publicar y comprobar la recepción y el acceso de extremo a extremo con un buzón de ensayo autorizado. No registrar enlaces de acceso ni datos personales.
- Dejar el resultado bajo este mismo identificador. Antes de ampliar el piloto sigue pendiente el simulacro de restauración aislado del [plan](../PLAN-EDUCAME.md).
