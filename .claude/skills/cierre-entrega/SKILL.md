---
name: cierre-entrega
description: Cierra un encargo de Educame con evidencia comprobable, commit firmado, relevo y siguiente paso, sin declarar hecho lo que no se ha verificado. Úsala al terminar cualquier cambio, antes de decir «listo» al propietario o de pasar trabajo al otro agente.
---

# Cierre de una entrega

1. **Sincroniza**: `git fetch origin`, `npm run bitacora`. Si el otro agente ha subido cambios en tus archivos, intégralos y vuelve a probar.
2. **Prueba**: `npm.cmd test` y las pruebas de navegador o backend relacionadas. Si una falla por carga, repítela sola y dilo; no la ocultes.
3. **Commit** solo con tus archivos, mensaje en español y trailers:
   ```
   Agente: Claude   (o Agente: Codex)
   Co-Authored-By: ...   (si tu cliente lo usa)
   ```
   Escribe el mensaje en un archivo UTF-8 **sin BOM** y usa `git commit -F`.
4. **Subida**: `git push origin HEAD:main HEAD:terraza/rediseno` cuando el propietario trabaja así; la cola de LA TERRAZA sube sus propias entregas.
5. **Despliegue**: no forma parte del cierre. Solo con el sí del propietario para esa revisión y con el CI en verde (regla de la guía). Se hace desde Operación → Hostinger y se cita el recibo.
6. **Relevo**: si el trabajo pasa al otro agente o queda algo abierto, escribe o actualiza `docs/relevos/<id>.md` con base Git, archivos, resultado, pruebas y siguiente paso. Si cambia el estado general, actualiza `docs/FASE2-CHECKPOINT.md`.

## Mensaje al propietario

Qué cambió (visible), dónde verlo, qué se probó y con qué datos (ficticios, API de ensayo o producción), qué queda pendiente y quién lo tiene. Una decisión por pregunta.
