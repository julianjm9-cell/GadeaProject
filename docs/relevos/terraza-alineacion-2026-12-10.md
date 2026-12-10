# LA TERRAZA: recuperación y estado común · 10 de diciembre de 2026

Estado: cerrado

Encargo del propietario: resolver trabajos a medias y fallos del panel, y dejar un punto común para Codex y Claude. Base: `d8f5f8e`, igual a `origin/main` al empezar; copia principal limpia.

## Qué se recupera

La entrega `126f957` (objetivo original `terraza-884bb05d-c07a-43db-8748-86d25b4c195e-1`, ajustes hasta `auto-c678d3d2-2aba-47d1-a3ad-e695bc5b0877`) conservaba la atribución de motor/agente, el consumo por ejecución y las etiquetas Disponible/Trabajando, pero no estaba integrada. Se reúne con el código posterior de Claude, conservando Inicio, Apps, Contenido, Software, Teoría, skills y el piloto automático.

El panel solo enviaba los doce últimos lotes al navegador. Tras varios ajustes, perdía la relación con los mensajes originales y volvía a mostrar errores ya resueltos. Ahora consulta el historial completo, sigue `continuar` hasta el resultado vigente y conserva una sola tarjeta con el objetivo. Chat y Dots reconocen el recibo del ajuste final y la reversión. Una pregunta contestada no vuelve a pedir respuesta. No se convierte un fallo sin recibo en éxito.

Se añade una reconciliación local que exige una entrega verificada, pertenencia al mismo objetivo y confirmación de su commit en `origin/main` consultado por Git. No admite otro objetivo, trabajo en curso ni una subida deshecha. Conserva el error anterior y las copias; no ejecuta al modelo ni despliega.

## IDs existentes que hay que consultar

- HazloTú: `89efb54a-727b-4369-8436-eca737fdd6da`, continuado y publicado por `auto-fc79611e-ec7f-4293-bb70-bb1ddb233e0d`. Los relevos de HazloTú anteriores describen cortes intermedios; no son nuevos encargos.
- Selector de motor/modelo: `2659564d-c786-4cec-9520-889f4d781d13`, publicado por `auto-2ea4cbe0-cc19-4a80-bb27-a4d423e689cd`.
- Motor/agente y consumo: `884bb05d-c07a-43db-8748-86d25b4c195e`, recuperado en esta entrega. El último intento `auto-3ca0ad74-d97d-4f53-8b2f-d581c9d8fffb` se interrumpió; se reconcilia con la entrega verificada anterior después de integrar y consultar GitHub.
- Prueba reversible: `edca83c3-43ad-44d8-b856-45cdd9890820`, publicada por `ajuste-6c5ccdfb-22cc-4f32-ac4d-152c220dc166` y deshecha en `fc8f6a3`. No volver a añadir el párrafo ni publicar otra prueba.

## Límites

Pendientes contiene propuestas de evolución y conexiones que requieren cuentas o decisiones del propietario. No se marcan como fallos del panel ni se instalan por esta reparación. La revisión de Hostinger observada al empezar era `aea678b`, distinta de GitHub. Este encargo no despliega, no publica en redes y no cambia datos de las apps.

## Evidencia y cierre operativo

- Código recuperado y subido: `77aaa2e`, integración histórica `900f291`. El segundo commit enlaza `126f957` como ancestro, después de resolver el código en el primero; conserva las mejoras posteriores de Claude.
- `npm.cmd test`: 282/282 aprobadas en Windows. La primera ejecución durante el desarrollo detectó tres incompatibilidades del nuevo cálculo con los dobles de prueba y el título contextual; se corrigieron y la batería completa pasó. Una repetición posterior detectó una carrera al leer el último resultado antes de observar el lote terminado: se captura el estado del lote antes de leer los archivos y una regresión reproduce la lectura concurrente. La batería final de 282 pruebas pasa sin omisiones ni cancelaciones.
- Navegador de gestión: los diez archivos se ejecutaron con datos ficticios y API de ensayo. Pasaron 53 de 54 recorridos en la pasada conjunta; el de notificaciones de Gestión en WebKit agotó la espera del botón de confirmación. Repitiendo ese recorrido solo pasó (1/1). No se oculta la primera ejecución fallida.
- Prueba del cierre contra un remoto Git de ensayo: rechaza otro objetivo, ausencia de Origin y commit aún fuera de main; acepta el commit integrado y es idempotente. Pasó también después del ajuste final de texto y limpieza de la pregunta.
- Panel real: 14 secciones en Chromium 1440 px y WebKit 375 px, movimiento reducido, foco de Tab visible, sin errores JavaScript ni desbordamiento. No se enviaron notificaciones ni se editaron cuentas reales. Evidencia privada en `.educame-agents/repair-evidence/` de la instalación principal.
- Reconciliación real: HTTP 200 para `auto-3ca0ad74-d97d-4f53-8b2f-d581c9d8fffb`, fuente `auto-c678d3d2-2aba-47d1-a3ad-e695bc5b0877`, commit `126f957`, confirmado en main `900f291`. No se reenvió el encargo al modelo. El error y todas las copias se conservan.
- Cola real observada tras reconciliar: 35 completados, 1 deshecho, 3 retirados; cero en cola, en curso o que necesiten atención. Inicio conserva únicamente el aviso de Hostinger anterior.
- La primera CI Linux [48616946440](https://github.com/julianjm9-cell/GadeaProject/actions/runs/48616946440) aprobó unitarias y backend/seguridad, pero detectó desbordamiento de Inicio en WebKit al cambiar el nombre del entorno. Se reprodujo con una opción larga del selector nativo, que propagaba ancho aunque el control se viera recortado. Se contiene ese desbordamiento dejando espacio al foco; el caso ampliado pasa en Chromium y WebKit. Consultar la CI de la revisión final antes de desplegar.
- La CI de `ae71837` aprobó el caso móvil corregido, unitarias y backend/seguridad; encontró después que el ensayo de la etiqueta de Claude dependía de tener su cliente instalado. El ensayo ahora simula esa disponibilidad por HTTP, igual en Windows y Linux, sin presentar un motor no instalado como disponible en el producto. Las cuatro pruebas de Encargos repitieron con ese proveedor simulado y pasaron (4/4).
- Vídeos de la abuela: 2/2 recorridos adicionales aprobados con archivos y ejecutor ficticios, escritorio y móvil.
- Pendientes: Fábrica fiable y Dos motores marcados como completados mediante su API con revisión; las propuestas restantes no se borran ni se dan por hechas.

## Siguiente paso común

Codex y Claude deben partir de `main`, ejecutar fetch y bitácora y consultar este cierre. No reabrir HazloTú, el selector, el consumo ni la prueba reversible por mensajes de error históricos. La bitácora reconoce `Estado: cerrado` sin borrar los relevos. Los nuevos trabajos se piden como objetivos nuevos en Encargos. El despliegue y las ideas de Pendientes siguen su propio proceso.
