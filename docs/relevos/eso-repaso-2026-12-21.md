# ESO Adultos · seguimiento y repaso

## Base

El propietario autorizó `6582647` con CI verde. [Pruebas de GitHub](https://github.com/julianjm9-cell/GadeaProject/actions/runs/50689875067), recibo de Operación `f2678abd-13a3-43ee-bc41-4d4a9c3eda3e` y etiqueta `eso-examenes-publicada-2026-12-20-6582647`. Esa publicación corresponde a los exámenes. La nueva rama de repaso parte de `c957820`, con los contenidos de marketing ya integrados.

## Qué ha cambiado

En `apps/e25/index.html`, Inicio dejaba fuera los fallos si no se había elegido una duración. Tras dos errores de IVA sugería Lengua y, al repetir el test, el cuaderno mostraba cuatro entradas. Ahora se practica desde el resultado, Historial, Inicio y Progreso → Estadísticas. Los fallos de mini retos se incluyen sin convertir un acierto del repaso en una lección aprobada.

El repaso ofrece hasta cinco preguntas por tanda, una explicación y acceso a la lección. El primer acierto programa una confirmación para el día siguiente según la fecha local. Otro acierto a partir de entonces retira la pregunta y un error la devuelve a pendientes. Esta pauta es una decisión de diseño para probar en el piloto. La nota de cada test se conserva. Los 72 enunciados del banco antiguo se asocian por texto y solución, igual que las 520 preguntas actuales. Si falta una coincidencia segura, se conserva la referencia anterior sin evaluarla.

Las sesiones de 15, 30 y 45 minutos parten del repaso prioritario o de una lección pendiente. Los pasos enlazan al ejercicio correspondiente. La prueba final de seis preguntas se autocorrige. Desde una práctica escrita se puede hacer un test de sus temas sin gastar créditos ni perder el borrador. Una respuesta abierta no se clasifica automáticamente como acierto o error.

Estadísticas muestra las lecciones completadas por materia, la media de los intentos, las dos últimas notas, las correcciones y las confirmaciones. Es accesible aunque el servicio del escritorio no responda.

## Pruebas y siguiente paso

- `npm.cmd test` terminó con 301 pruebas superadas y ninguna omitida.
- `tests/eso-review.test.cjs` verifica la asociación de preguntas, la recaída, el paso entre días, la sesión completa, la vuelta a la lección y la conservación del examen. `tests/eso-home.test.cjs` conserva la cobertura de duraciones y reanudación.
- En Chromium de escritorio y WebKit táctil con la API local, se probó una cuenta ficticia sobre SQLite temporal. Se fallaron dos preguntas, se repitió una, se abrió la lección y se completó el plan de 45 minutos. Tras recargar se simuló la fecha de confirmación. Se recuperó también el borrador tras practicar los temas del simulacro de Social.
- Una segunda sesión anticuada recibió el conflicto 409 esperado al intentar sustituir un acierto reciente. La recarga conservó el resultado y la nota de la lección. Sin cuentas reales ni llamadas al proveedor de IA.
- En el piloto de dos días, observar si el alumno llega a Descuentos desde un fallo, comprende por qué se le vuelve a preguntar y distingue entre una lección terminada y un repaso confirmado. Queda por hacer con una persona real.

El despliegue de esta revisión requiere su propia autorización y comprobación de CI.
