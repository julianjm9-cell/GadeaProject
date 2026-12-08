---
name: performance-web
description: Mide y mejora tiempos de carga, fluidez y estabilidad visual en las webs de Educame. Úsala para juegos o landings lentos, imágenes pesadas y paridad móvil.
---

# Rendimiento web

1. Elige una página o juego, la ruta de entrada, viewport y red. Conserva una medición de base con las mismas condiciones que usarás después.
2. Usa Lighthouse, Playwright o una traza de DevTools según estén disponibles. Distingue LCP y CLS medidos en laboratorio de los datos de usuarios reales cuando existan. Examina imágenes, peticiones, JavaScript y tareas largas para localizar el mayor coste.
3. Cambia la causa comprobada. Repite con las mismas condiciones y comprueba la función afectada en Chromium y WebKit. En juegos conserva el tablero, su legibilidad y el progreso al cambiar recursos.

Adaptada de [Web Quality Skills](https://github.com/addyosmani/web-quality-skills).
