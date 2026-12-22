# Plan de marketing de Educame

**19-12-2026 · propuesta pendiente de aprobación.** El plan prepara el sistema para generar y programar piezas de redes. Publicar sigue en espera, como fija [PLAN-EDUCAME](../PLAN-EDUCAME.md): primero el piloto docente de Profesor Particular. Cada pieza y fecha necesita tu sí.

## Punto de partida

| Hecho | Consecuencia |
| --- | --- |
| Profesor, ESO Adultos e Inglés están publicados. Diplomator es pública con licencia. | Son las cuatro apps que se pueden promocionar. |
| Universidad +25 y Facturas OCR están pausadas y ocultas (404). HazloTú es privada. GADEOS es personal. | Sus fichas quedan **en reserva**. El generador rechaza las pausadas y las privadas salvo permiso explícito, y no tiene marca de GADEOS. |
| Postiz está instalado y sin redes autorizadas (v2.30.1 desde el 22-12-2026). | No se puede programar nada hasta resolverlo. |
| No hay medición propia de visitas ni de UTM. Search Console está sin conectar. | Hoy solo se pueden medir el alcance y los clics que dé cada red. Las conversiones necesitan un encargo aparte (ver Medición). |
| Solo existen 1 vídeo vigente y 10 capturas reales (Profesor). | La primera tarea de cada campaña es hacer capturas con datos ficticios. |
| Presupuesto: barato. | Plan orgánico, 0 € en medios. Herramientas propias: generador, ffmpeg y Postiz en el VPS. |

## Marca y mensaje común

- **Educame**: herramientas sencillas para enseñar y para estudiar por tu cuenta, con práctica que se corrige al momento y que puedes retomar otro día.
- Cada app habla a su público con su nombre público, su color y su logotipo (`marketing/plantillas-video/marcas.json`). «Educame» aparece como firma, no como protagonista.
- Tres pilares para todas las apps:
  1. **Empieza en minutos**: una acción clara y sin manual.
  2. **Practica y corrige**: los errores se explican y se puede volver a intentar.
  3. **Retoma donde lo dejaste**: el progreso y el material se guardan.
- Prohibido: prometer aprobados o resultados, afirmar que equivale a un examen oficial, inventar opiniones o cifras, mostrar datos de alumnos o menores y anunciar funciones que la versión publicada no tiene.

## Canales

Propuesta barata para empezar. Postiz admite varios perfiles por app.

| Canal | Para qué | Apps | Formatos |
| --- | --- | --- | --- |
| YouTube (un canal «Educame» con una lista por app) | Tutoriales que se encuentran buscando, Shorts | Todas las activas | `paso-a-paso` 16:9 y 9:16, `funcion` 9:16 |
| Instagram (un perfil por app activa) | Reels, carruseles y stories | Profesor, Inglés y ESO | `funcion`, `reto`, `antes-despues`, `carrusel` |
| Facebook (página por app) | Público adulto, grupos de docentes y de ESO para adultos | ESO y Profesor | `reto` 1:1, `antes-despues` 4:5 |
| TikTok (bandeja: el último paso se termina en la app) | Retos y demos cortas | Inglés y ESO | `reto` y `funcion` 9:16 |
| LinkedIn (perfil personal, sin Postiz por ahora) | Diplomator y, cuando se abra, HazloTú | Diplomator | `paso-a-paso` 16:9 y texto |
| WhatsApp y correo | Enviar la demo a personas concretas, siempre a mano | Profesor (piloto) | Enlace con UTM `whatsapp` o `email` |

Empieza con YouTube, más Instagram y Facebook de Profesor. Abre un canal nuevo solo cuando el anterior tenga cuatro semanas de publicación regular.

## Calendario tipo

Las horas son hipótesis (horario de Madrid). Cámbialas a partir de las estadísticas de Postiz tras cuatro semanas. Dos piezas de una misma app nunca coinciden el mismo día.

**Semana tipo con una app activa (Fase 1, Profesor)**

| Día | Pieza | Red | Hora |
| --- | --- | --- | --- |
| Lunes | `reto` o `carrusel` | Instagram y Facebook | 20:30 |
| Miércoles | Story 9:16 (3 fotogramas de un `carrusel`) | Instagram | 13:30 |
| Jueves | `funcion` 9:16 | Instagram Reels y YouTube Shorts | 21:00 |
| Domingo (cada dos semanas) | `paso-a-paso` 16:9 | YouTube | 19:00 |

**Rotación mensual con varias apps (Fase 2)**

| Semana | Profesor | ESO Adultos | Inglés | Diplomator |
| --- | --- | --- | --- | --- |
| 1 | función | reto | reto | — |
| 2 | reto | función | función | paso a paso (YouTube y LinkedIn) |
| 3 | antes y después | antes y después | reto de Listening | — |
| 4 | paso a paso (YouTube) | reto | paso a paso (YouTube) | reto oral |

Carga para ti: unos 30 minutos a la semana para aprobar el lote del mes y revisar las cifras. Los agentes preparan guiones, capturas y renders.

## Medición y UTM (skill `analytics`)

**Convención.** El generador la aplica en `pieza.json`.

| Parámetro | Valor | Ejemplo |
| --- | --- | --- |
| `utm_source` | red: `instagram`, `facebook`, `tiktok`, `youtube`, `linkedin`, `whatsapp`, `email` | `instagram` |
| `utm_medium` | `video`, `social` (imagen o carrusel), `bio`, `story` | `video` |
| `utm_campaign` | `<app>-<aaaa-mm>`, como pide `campana-app` | `profesor-2027-01` |
| `utm_content` | `<formato>-<relación>-<id>` | `funcion-9x16-del-tema-al-juego` |

El enlace con UTM va en el texto de la publicación, en la bio o en la story. Nunca va en el vídeo, que muestra la URL corta.

**Embudo por app.** Una persona cuenta una vez por etapa.

| Etapa | Profesor | ESO Adultos | Inglés | Fuente hoy |
| --- | --- | --- | --- | --- |
| Alcance | Visualizaciones y alcance por pieza | igual | igual | Postiz → Estadísticas (cuando haya redes) |
| Clic | Clics en el enlace de la pieza | igual | igual | La red, o Postiz si la informa |
| Visita | Visita a `/profesor` o `/profesor/demo` con UTM | `/e25` con UTM | `/cambridge-info` con UTM | **Sin medir** |
| Empezar | Material guardado en la demo | Alta con Google | Alta con Google | Gestión: altas por producto y fecha, sin origen |
| Valor | Sesión con código o material reutilizado otro día | Práctica corregida y vuelta en 7 días | Misión o sesión de audio completada | Sin medir por campaña |

**Para medir las visitas y el origen de las altas** hace falta un encargo independiente. Antes de hacerlo necesita tu aprobación y revisar `cookies.html` y `privacidad.html`. La propuesta:

1. La landing lee `utm_*` y la guarda en `sessionStorage` (primer origen de la visita).
2. Envía un recuento al servidor (`landing_visit`: app, source, campaign, content y día), sin IP, sin identificador de persona y como mucho uno por sesión y página.
3. Al darse de alta, la cuenta guarda ese origen en un campo propio. El informe de Gestión cuenta altas por campaña.
4. Prueba con datos de ensayo: recargar no duplica, reintentar no duplica, y una visita sin UTM cuenta como `directo`.

Mientras tanto, cada informe indica la fuente, el periodo, el recuento y el denominador de cada tasa, y deja sin medir lo que no se puede medir.

**Objetivos de la Fase 1** (cuatro semanas, Profesor). Son orientativos y la primera campaña sirve para fijar la base.

- 8 piezas publicadas y ninguna afirmación sin comprobar.
- Base de alcance y de clics por formato, para elegir los dos formatos que se repiten.
- Al menos un docente que venga de redes y guarde un material, y que el piloto confirme su reutilización.

## Fases

| Fase | Cuándo empieza | Qué se hace | Qué hace falta |
| --- | --- | --- | --- |
| 0 · Preparar | Ahora | Este plan, el generador, las fichas y un guion de ejemplo por formato. Capturas de ESO e Inglés con datos ficticios | Nada externo |
| 1 · Profesor | Cuando el piloto docente dé su señal y Postiz esté actualizado | Semana tipo durante 4 semanas | Instagram, Facebook y YouTube autorizados en Postiz y un archivo de campaña aprobado |
| 2 · ESO e Inglés | Tras 4 semanas de la Fase 1 | Rotación mensual | Capturas actualizadas y canales de esas apps |
| 3 · Prueba social | Cuando haya opiniones reales con permiso | Formato `testimonio` y tutoriales largos | Permisos escritos |
| — · Reserva | Al reabrir Universidad +25, Facturas o HazloTú | Activar su ficha | Tu decisión de abrirla |

## Cómo trabaja la máquina churrera

1. **Elegir.** El agente toma la ficha de la app (`apps/<id>.md`) y escoge piezas del *banco de piezas* según el calendario.
2. **Comprobar.** Verifica la función en la versión publicada (`/api/despliegue/estado`) y saca o actualiza las capturas con datos ficticios en `marketing/piezas/<app>/capturas/`.
3. **Rellenar.** Crea el borrador con `node marketing/marca/marca.cjs guion <app> <formato> <relación> <id> <campaña>`, que ya trae el gancho, el cierre y el destino de [la carpeta de marca](../../marketing/marca/README.md), y rellena el texto, las capturas, la red y el texto para publicar.
4. **Generar.** Ejecuta `node marketing/plantillas-video/generar.cjs <guion>`, revisa el primer fotograma, el de la mitad y el último, y escucha el audio si lo hay.
5. **Proponer.** Escribe `docs/marketing/<app>-<aaaa-mm>.md` con la tabla de la campaña (abajo) y te la enseña. **Sin tu sí no se programa.**
6. **Programar.** Con tu sí, sube el archivo a Postiz y programa desde LA TERRAZA → Publicar. Anota el recibo.
7. **Medir.** A los 7 y a los 28 días, anota el alcance y los clics de la pieza (Postiz → Estadísticas) en la misma tabla.

### Plantilla del archivo de campaña `docs/marketing/<app>-<aaaa-mm>.md`

```markdown
# <App> · campaña <aaaa-mm>

Objetivo: <una frase> · Versión comprobada: <revisión publicada> · Estado: borrador

| Pieza | Formato | Red | Fecha y hora | Texto | Enlace (UTM) | Demuestra | Estado | Recibo | Alcance 7 d | Clics 7 d |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| del-tema-al-juego | funcion 9:16 | instagram | 2027-01-14 21:00 | … | https://educame.tech/profesor/demo?utm_… | Crear y compartir un juego | borrador | — | — | — |

Afirmaciones que requieren comprobación: …
Hecho con IA: no
```
