---
name: playwright-educame
description: Explora recorridos reales de Educame con Playwright, deja capturas útiles y convierte un fallo reproducible en una regresión. Úsala cuando se pidan comprobaciones de navegador, capturas comparables o un recorrido completo.
---

# Playwright para Educame

1. Localiza el recorrido y la prueba en `tests/edu*` o en las pruebas de la app. Usa URL local, un perfil limpio y datos ficticios.
2. Para explorar, usa el Playwright instalado o el CLI de Microsoft si el trabajador lo tiene. Comprueba los controles por nombre accesible. Captura el mismo estado y tamaño antes y después. Guarda las capturas fuera del código salvo que sean un entregable.
3. En juegos reutiliza `qa-juegos`. En cualquier flujo insistente, prueba el error, la recuperación y la recarga. Compara Chromium de escritorio y WebKit móvil para cambios de interfaz.
4. Si el navegador está limitado en la sesión, ejecuta la prueba desde el entorno de verificación de LA TERRAZA cuando el flujo lo permita y registra qué motor pasó. Usa las pruebas existentes como primera opción.

[CLI de Microsoft Playwright](https://github.com/microsoft/playwright-cli)
