---
name: verificar-publicacion
description: Verifica una entrega, reversión o despliegue de Educame con recibos, revisiones Git y persistencia de los datos afectados. Úsala para saber si LA TERRAZA, GitHub y Hostinger están sincronizados.
---

# Verificación de publicaciones

1. Anota el ID de la entrega y los cambios esperados. Consulta la revisión que muestra LA TERRAZA y contrástala con `main` en GitHub. Comprueba el diff y las pruebas del recibo.
2. Si se pidió verificar Hostinger, usa su estado de despliegue y comprobación de salud. Mantén por separado las revisiones en el panel, GitHub y producción. Aplica la guía `infra/HOSTINGER_UPDATE.md` para un despliegue autorizado.
3. Antes de deshacer una entrega autorizada, confirma que es la última y que su recibo y revisión coinciden con el remoto. Al terminar comprueba el recibo de Deshacer, el nuevo commit y que su árbol restaura la base exacta. Si hay una subida posterior, conserva esa entrega y revisa el alcance.
4. Para progreso de Teoría o de una app, usa una sesión de ensayo con datos conocidos. Comprueba al recargar antes y después de la operación. Distingue esa evidencia del estado personal del propietario.
