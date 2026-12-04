---
name: ux-paridad
description: Revisa que un cambio de interfaz no pierda funciones y que funcione en escritorio y móvil, con teclado, foco visible y movimiento reducido. Úsala tras un rediseño o un cambio visual en LA TERRAZA o en una app, y para mantener al día docs/rediseno-paridad.md.
---

# UX y paridad

1. Antes del cambio, lista las funciones de la pantalla desde el código (`scripts/educame-dashboard/*.js` o la app) y desde `docs/rediseno-paridad.md`.
2. Después, abre cada ruta afectada en el navegador y comprueba que cada función sigue accesible. En LA TERRAZA las rutas son `#inicio`, `#chat`, `#agentes/cola`, `#apps`, `#contenido`, `#gestion`, `#cambios`, `#control`, `#publicar`, `#video`, `#estadisticas`, `#conexiones`, `#memoria` y `#teoria`.
3. Transversal: 375 px y escritorio, Chromium y WebKit, navegación con Tab y foco visible, `prefers-reduced-motion`, mensajes de error y estados vacíos.
4. Separa una mejora visual de cambios en reglas, permisos, progreso y licencias: si aparecen, son otro encargo.
5. Ejecuta `node tests/run-browser.cjs gestion` (panel) o la prueba de la app, y `npm.cmd test`.

## Entrega

Actualiza `docs/rediseno-paridad.md`: `[x]` solo con evidencia en pantalla, `[x] (código)` si la función depende de un estado que no provocaste y `[ ]` con el motivo si falta. Adjunta capturas de escritorio y móvil.
