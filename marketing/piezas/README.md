# Piezas de redes por app

Aquí se guardan las fuentes y las piezas aprobadas de cada app. Cómo se ordenan y por qué: [inventario audiovisual](../../docs/marketing/inventario-audiovisual.md#estructura-propuesta).

```
<app>/                 profesor, eso, ingles, diplomator, universidad, facturas, hazlotu
  capturas/            capturas reales con datos ficticios: movil-NN-que-muestra.png, escritorio-NN-....png
  guiones/<campaña>/   guiones JSON para marketing/plantillas-video/generar.cjs
  post-1x1/ post-4x5/ story-9x16/   imágenes aprobadas para publicar
  ilustraciones/       arte propio de redes
  archivo/<fecha>-…/   piezas retiradas
```

- Los vídeos no se guardan aquí: se regeneran desde su guion en `marketing/renders/` (ignorado por Git).
- En los guiones, escribe las rutas de las capturas desde la raíz del proyecto (`marketing/piezas/profesor/capturas/movil-01-juegos.png`). Así funcionan desde cualquier carpeta.
- GADEOS no tiene carpeta: es privada.
- Antes de usar una captura en una campaña, comprueba que coincide con la versión publicada y que no muestra datos reales ni códigos de sesión activos.
