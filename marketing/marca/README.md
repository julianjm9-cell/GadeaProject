# Marca: material reutilizable por app

Todo lo que se repite en cada pieza está aquí, para no buscarlo ni redibujarlo. [muestra.png](muestra.png) enseña el conjunto de un vistazo.

| Carpeta o archivo | Qué contiene | Cuándo usarlo |
| --- | --- | --- |
| `<app>/logos/simbolo.png` | Símbolo sin márgenes, fondo transparente | Cabeceras y cierres. Sobre fondo oscuro, dentro de un recuadro blanco |
| `<app>/logos/completo.png` | Símbolo con el nombre | Fondos claros |
| `<app>/logos/simbolo-blanco.png` | Silueta blanca (Profesor, ESO y Diplomator) | Encima de fotos, vídeos o fondos oscuros |
| `<app>/titulos/*.png` | Ganchos aprobados con la letra y el color de la app, fondo transparente | Encima de una grabación o una imagen |
| `<app>/cierres/cierre-*.png` | Pantalla final en 9:16, 4:5, 1:1 y 16:9 | Final de un vídeo grabado o última imagen de un carrusel |
| `<app>/textos.json` | Promesa, ganchos, cierres, avisos, etiquetas y moldes de título de YouTube | Al escribir cualquier pieza |
| `letras/` | DM Sans 400, 700 y 800, con su licencia libre (OFL) | Letra de los títulos, los cierres y las piezas nuevas |

Los colores, la dirección y el destino de cada app siguen en [marcas.json](../plantillas-video/marcas.json). Las capturas están en `marketing/piezas/<app>/capturas/`.

## Órdenes

```powershell
node marketing/marca/marca.cjs guion profesor reto 1:1 mi-reto profesor-2027-02 --gancho reto-to-be
```

Crea el borrador de una pieza con el gancho, el cierre, el destino y las etiquetas ya puestos. Lo que falta queda marcado como `RELLENAR` y el generador no lo acepta hasta completarlo.

```powershell
node marketing/marca/marca.cjs titulo eso "¿Tienes 15 minutos?" marketing/renders/titulo.png
```

Crea un título suelto con fondo transparente.

```powershell
node marketing/marca/marca.cjs kit
```

Regenera los logos, títulos, cierres y la muestra. Úsala después de cambiar un logo, un color o `textos.json`. Con `kit eso` rehace solo una app.

## Reglas

- **No edites los PNG a mano:** se sobrescriben. Los logos originales están en `marketing/app_landings_demo/assets/brand/`.
- **`aprobado` y `propuesto`:** una frase aprobada sale en una pieza que aprobó Julian. Una propuesta necesita su sí; el campo `falta` indica qué hay que preparar antes. Que una frase esté aprobada no autoriza a publicar una pieza nueva.
- **`"kit": true`** en un guion usa esta letra y estos logos. Las 18 piezas aprobadas en diciembre de 2026 no lo llevan y conservan su aspecto.
- Universidad +25, Lector de facturas y HazloTú solo tienen logos, porque no se promocionan. GADEOS es privada y no tiene carpeta.

## Qué falta

- **Educame** no tiene logotipo propio. `educame/icono-1024.png` reproduce la insignia «ET» de la web y sirve para las altas en Meta y TikTok.
- **Inglés y Universidad +25** solo tienen el símbolo a 264 px. Sirve para cabeceras y cierres; ampliado para una foto de perfil se vería borroso.
- El logo completo de **Inglés** dice «Título de inglés» y no el nombre público, «Inglés B2 · C1 · C2». Usa el símbolo hasta que se decida.
