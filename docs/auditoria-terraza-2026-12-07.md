# Auditoría interna de LA TERRAZA · 7/12/2026

Revisión completa del panel local (puerto 4317): datos, API, páginas y pruebas. Se hizo sobre el panel real (solo lecturas) y sobre una copia en el puerto 4318 para probar cambios. No se ha desplegado nada en Hostinger.

## Resultado

| Área | Estado | Detalle |
| --- | --- | --- |
| Base de datos `panel.sqlite` | Bien | `integrity_check` ok, modo WAL, 0 errores de claves, 20 claves de estado y 34 lotes con JSON válido. |
| Entregas y conexiones | Bien | 31 entregas JSON válidas; `connections-vault` y `dots-client` válidos. |
| Copias de seguridad | **Corregido** | Las últimas copias automáticas eran del 18/11. Ahora el panel hace una copia diaria coherente (`VACUUM INTO`) en `.educame-agents/backups/diaria-AAAA-MM-DD.sqlite` y conserva las 7 últimas. |
| API en vivo | Bien | Todas las lecturas responden 200. Las escrituras sin origen del panel o desde otra web se rechazan con 403. |
| Publicar en Hostinger | **Corregido** | `POST /api/cambios/hostinger` y `/api/cambios/sincronizar` no exigían venir del panel (respondían 400 en vez de 403). Ahora exigen el origen local. |
| Vídeos de la abuela | **Corregido** | Se había perdido el bloqueo de peticiones desde otras webs (`Sec-Fetch-Site: cross-site`). Restaurado en todo `/api/abuela`. |
| Páginas | Bien | 18 secciones visitadas en escritorio (Edge) y móvil (WebKit): sin errores de JavaScript ni desbordamiento horizontal. |
| Gestión online | Aviso | `/api/operacion/admin/*` responde 401 mientras no inicies sesión en la administración online desde Gestión. Es lo esperado. |
| Pruebas unitarias | Bien | 254 pruebas; las 2 que fallaron lo hicieron por el entorno de la terminal (ruta de `sh`) y por el nuevo control de origen; ambas pasan tras ajustar la prueba. |

## Rendimiento

- `/api/content/catalog` tarda unos 5 s (recorre todo el contenido de las apps). Aceptable porque se pide a demanda.
- `/api/panel` pesa unos 400 KB y se pide a menudo. Si el panel se nota lento, el siguiente paso barato es devolver solo los lotes recientes.

## Pendiente de tu decisión (no se ha borrado nada)

- **Copias de trabajo huérfanas**: hay 29 carpetas en `.educame-agents/worktrees` (3,8 GB) pero Git solo registra 17. Unas 12 se pueden borrar para liberar espacio.
- **Archivos antiguos**: registros, capturas y HTML de noviembre en `.educame-agents`. Se pueden archivar.
- **Claude Code**: `claude auth status` seguía sin sesión. Ejecuta `claude auth login` en una terminal para que los encargos puedan usar Claude.

## Cómo comprobarlo

- `node --test tests/educame-store-backup.test.cjs` comprueba la copia diaria y la rotación de 7.
- `node --test tests/educame-dashboard-changes.test.cjs` comprueba que publicar en Hostinger sin origen del panel da 403.
- Tras reiniciar el panel aparece `diaria-<fecha>.sqlite` en `.educame-agents/backups`.
