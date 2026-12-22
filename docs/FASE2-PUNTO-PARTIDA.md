# LA TERRAZA · punto de partida de la fase 2

**19/12/2026** · [ESO Adultos · teoría y práctica](relevos/eso-teoria-2026-12-19.md). La base `46c2b90` se publicó con copia verificada. La siguiente revisión sustituye las plantillas de 160 lecciones y actualiza las explicaciones, los errores frecuentes y los apuntes de apoyo.

**16/12/2026** · [ESO Adultos · 45 unidades](relevos/eso-unidades-2026-12-16.md). Los retos rápidos de `2cf16f1` se publicaron con copia y verificación. La revisión de los mini retos y tests de las lecciones tiene su propia comprobación y su despliegue es independiente.

**16/12/2026** · [ESO Adultos](relevos/eso-practica-2026-12-16.md) · Se verificó `b1a3f47` en Hostinger. La siguiente revisión sustituye los 44 retos que preguntaban por el índice. Falta observar una sesión real con una persona adulta.

**16/12/2026** · [Cuentas publicadas en 14b949f y restauración verificada](relevos/piloto-cuentas-2026-12-14.md). El propietario ha aplazado Gmail. [Prueba de ESO en dos dispositivos](relevos/eso-retomar-2026-12-16.md). Sigue pendiente observar al docente en la demo.

**14/12/2026** · [Publicación comprobada en dcd764b](relevos/educame-reencauzar-2026-12-13-cierre.md) y [prueba con un docente](PILOTO-PROFESOR.md). Los cortes anteriores se conservan como historial.

Actualizado el 13 de diciembre de 2026. Para elegir el siguiente encargo, consulta el [diagnóstico y plan de Educame](PLAN-EDUCAME.md). Las claves y los datos privados permanecen fuera de Git.

**Estado vigente del panel: [cierre común del 10 de diciembre](relevos/terraza-alineacion-2026-12-10.md).** Recuperada la entrega de motor/agente y consumo; historial completo de los 66 lotes, sin encargos activos ni que necesiten atención en la consulta de cierre. La prueba reversible sigue deshecha. No repetir los encargos de los relevos históricos marcados como cerrados. Los dos motores aparecen disponibles. La revisión de código recuperada es `900f291`; las revisiones posteriores de este cierre corrigen la lectura concurrente de la última entrega y el desbordamiento del selector de Inicio en WebKit, y añaden el registro y las comprobaciones finales.

**Historial de HazloTú** · `d0b97b9` incluye la [corrección del origen](relevos/hazlotu-acceso-origen-2026-12-10.md) y la [clave única de HazloTú](relevos/hazlotu-clave-unica-2026-12-10.md). Antes de publicar de nuevo, consultar el estado vivo del panel y el recibo más reciente.

[Hoja de ruta de fase 2](FASE2-CHECKPOINT.md): contiene propuestas y conexiones pendientes, además del corte histórico del 4 de diciembre. La etiqueta `fase-2-ci-verificada-2026-12-04` identifica aquella base; no describe el panel actual.

## Dónde trabajar

- Panel del propietario: acceso directo **LA TERRAZA**, `http://127.0.0.1:4317`. La instalación local principal es `C:/Users/julia/Desktop/BUILD`.
- Dots: [conexión local y skill de coordinación](dots-terraza.md). Comparte la cola de LA TERRAZA y consulta fuentes actuales; el permiso del ordenador se concede desde el perfil de Dots en ChatGPT y no se puede inferir de una consulta local.
- [Verificación real Dots–LA TERRAZA–motores](relevos/dots-fase2-verificacion.md), 4-12-2026: recibo de Dots comprobado sin duplicados, respuestas de Codex y Claude, corrección de la localización de Codex fuera de su app, copia principal limpia en `main` y CI conjunta de `be08369` en verde. Para el trabajo diario, Encargos es la entrada común; los chats externos siguen siendo independientes.
- Código común: `julianjm9-cell/GadeaProject`, rama `main`. Cada motor implementa en su copia Git aislada; la cola reúne, comprueba y publica. Desplegar en Hostinger es una operación distinta.
- Reglas: `AGENTS.md`, `CLAUDE.md`, `docs/guia-desarrollo-educame.md` y `docs/trabajo-codex-claude.md`.
- El relevo `terraza-relevo-01` ya tiene respuesta real de Claude en `docs/relevos/alta-claude-respuesta.md`, integrada en `main`. No hace falta copiar mensajes entre asistentes para leer un relevo versionado.

## Al empezar y al entregar (Codex y Claude)

1. **Al empezar**, ejecuta `git fetch origin` y `npm run bitacora`. Muestra la rama, lo que falta por traer de `origin/main`, los últimos commits con su agente y zona, y los relevos abiertos. Si otro agente ha subido algo que toca tus archivos, intégralo antes de editar.
2. **Firma cada commit** con un trailer `Agente: Codex` o `Agente: Claude` (Claude añade además su `Co-Authored-By`). Así la bitácora distingue quién hizo cada cambio. Los commits antiguos sin firma aparecen como «Sin firmar».
3. **Al entregar**, actualiza esta página si cambia el estado (qué está instalado, qué falta, próximos bloques) y deja el relevo en `docs/relevos/` cuando el trabajo pase al otro agente.

## Recorrido habitual

1. Abrir **Encargos**, escribir la petición y, si conviene, adjuntar referencias.
2. Dejar **Reparto automático** o elegir explícitamente Codex/Claude en Motor y modelo. Cada mensaje conserva su motor, modelo y contexto al retomar. Una consulta no modifica el código.
3. La cola hace implementación, revisión y pruebas, publica en GitHub y conserva el recibo. Un error muestra Necesita atención y conserva la copia; no anuncia una subida inexistente.
4. **Operación → Hostinger** permite desplegar con confirmación y comprobar el recibo final. Sincronizado exige que coincidan revisión local, `main` real y revisión verificada del VPS.

La detección de los clientes vuelve a localizar sus ejecutables al invocarlos. Una ruta antigua eliminada por una actualización de Windows no debe dejar desconectado Codex o Claude. Los porcentajes de uso solo representan las ventanas informadas por el proveedor; no se inventa saldo cuando no hay información reciente.

## Marketing y redes

Postiz propio está instalado en `https://srv1966580.hstgr.cloud`, separado de las apps, con HTTPS, registro público cerrado, tokens cifrados y copias diarias. **Conexiones → Redes sociales** reúne los accesos por app y **Publicar** permite enviar ahora o programar en el VPS, incluso con el ordenador apagado. Se conserva Buffer para los perfiles antiguos; no es necesario para Postiz.

Postiz se actualizó a `v2.26.1` el 22-12-2026. Su fabricante ha publicado después más versiones de seguridad, hasta `v2.30.1`; conviene decidir sobre ellas antes de autorizar los perfiles. En este corte hay cero canales Postiz autorizados; Runway y Search Console tampoco están configurados en LA TERRAZA.

Falta la actuación del propietario en las plataformas: registrar sus clientes de desarrollador, guardar identificador/secreto en Configuración inicial y aceptar los permisos de cada cuenta. Instagram requiere cuenta profesional y Facebook una página administrada. TikTok recibe el vídeo en su bandeja para que el propietario termine la publicación allí. La instalación no concede revisiones ni permisos de las redes.

Las asignaciones por app, recuperación y recibos se han probado con proveedores simulados; la conexión y la organización de Postiz se verifican contra el VPS real. Hasta autorizar los perfiles no se afirma haber publicado realmente en Instagram, Facebook, TikTok o YouTube.

## Comprobaciones y límites

- Pruebas unitarias: **229/229** aprobadas en Linux, incluidas recuperación de clientes, reparto de motores, Postiz, el ejecutor de navegador, la cancelación de consultas de una ficha cerrada y las respuestas tardías de sesiones caducadas.
- Navegador: **8/8** aprobadas en Postiz, autorización por app, recarga, programación, selección de motores y panel con Chromium escritorio y WebKit móvil; respuestas sociales simuladas.
- Sesiones reales: el 3 de diciembre respondieron `CONEXIÓN OK` Codex (`gpt-6.2-sol`) y Claude Code (`sonnet`) mediante los adaptadores de LA TERRAZA, sin editar ni publicar archivos. La evidencia de consumo queda en `.educame-agents/phase2-native-proof.json`, privada y excluida de Git. Esto prueba la consulta real; las implementaciones y recuperación de la cola se verifican en las pruebas automatizadas anteriores.
- Operación: salud del VPS y de Educame, registro cerrado de Postiz y copias verificadas.
- Gestión integrada: flujo completo aprobado el 4 de diciembre en Chromium y WebKit, **2/2 en Windows y 2/2 en Linux**, con API de ensayo y SQLite temporal. Al cambiar o recargar una ficha, el panel cancela sus consultas antes de destruir el iframe; los fallos reales de conexión siguen visibles y los borradores se conservan.
- CI Linux cerrado: **los cinco trabajos aprobados** en [Actions 47317557677](https://github.com/julianjm9-cell/GadeaProject/actions/runs/47317557677), revisión `8940f6b`. Incluye 229 unitarias, estudio, gestión, ruta adicional WebKit y backend/seguridad. Se corrigieron arrastre, cancelación de consultas y respuestas de sesiones cerradas; los bloqueos terminan como fallo con log. [Diagnóstico y evidencia](relevos/ci-linux-cierre.md).

## Primeros bloques de la fase 2

1. Resolver B0 del checkpoint: versiones de seguridad de Postiz posteriores a `v2.26.1`, correo saliente, restauración local y paridad. Después autorizar perfiles y comprobar una publicación aprobada por red.
2. Mantener la puerta de calidad de Linux en verde para cada cambio: unitarias, estudio, gestión, WebKit y backend/seguridad. No integrar ni desplegar una revisión con fallos.
3. Preparar una campaña de una app desde LA TERRAZA: borradores, piezas, destinos y calendario. Publicar solo contenido y fechas aprobados.
4. Escalar juegos y apps mediante encargos separados, con un resultado verificable por pack y sin perder contenido ni progreso.

Pendientes, equipo, skills, conectores, primer mes y horizonte de seis meses: [checkpoint de la fase 2](FASE2-CHECKPOINT.md). El [informe inicial de Claude](fase2-informe.md) se conserva como antecedente.
