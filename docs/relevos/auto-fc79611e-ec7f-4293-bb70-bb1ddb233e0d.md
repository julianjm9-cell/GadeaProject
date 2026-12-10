# Relevo auto-fc79611e: pruebas de publicación de la entrega de HazloTú

Estado: cerrado

Cierre contrastado el 10/12/2026: [estado común y recibos](terraza-alineacion-2026-12-10.md). El contenido siguiente conserva el corte histórico; no es una orden de repetir estos encargos.

## Resultado

La v2 de HazloTú rehecha con Claude Code se conserva sin cambios.

La iteración anterior no se subió porque falló `tests/educame-publication.test.cjs`. No había diagnóstico disponible. Por lectura se ven dos límites sensibles a un equipo cargado: los nueve casos con Git corrían en serie dentro de los 180 s que LA TERRAZA da al archivo, y la espera interna se agotaba a los 18 s. Ahora los casos corren de tres en tres y la espera dura hasta 90 s. Las comprobaciones no cambian.

## Evidencia

LA TERRAZA ejecutó fuera del sandbox, y pasaron:

- `npm.cmd test`
- `node --test tests/educame-publication.test.cjs`
- `node --test --test-isolation=none tests/educame-publication.test.cjs`
- `node --test --test-isolation=none tests/hazlotu-browser.test.cjs`
- `python -m pytest backend/tests/test_access_control.py -q -k hazlotu`

La revisión independiente leyó la v2, el servicio de citas, las rutas y la sección del cuadro de mando. `origin/main` (5929046) no modifica los mismos archivos de código y pruebas que esta entrega. No se probó la mezcla con `main` ni el entorno publicado.

## Siguiente paso

La cola sube la entrega a GitHub. El despliegue es un paso aparte del propietario.
