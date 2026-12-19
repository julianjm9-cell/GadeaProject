# Profesor Particular · ficha de marketing

**Estado:** pública, con demo sin cuenta · **Prioridad:** Fase 1, la primera en publicar tras el piloto docente · **Destino:** `https://educame.tech/profesor/demo` (demo) y `https://educame.tech/profesor` (landing) · **Marca:** `profesor` en `marcas.json`

## Público

Profesores particulares de Primaria, ESO y Bachillerato, y academias pequeñas, que preparan clases en poco tiempo y quieren que el alumno practique entre sesiones. Usan el móvil entre clases y el portátil para preparar.

## Problema y promesa

- **Problema:** preparar material lleva tiempo, las fichas en papel no vuelven y no sabes qué falló hasta la próxima clase.
- **Promesa:** del tema al juego en minutos. El alumno practica con un código y tú ves cada respuesta.

## Mensajes

1. «Crea un juego para tu próxima clase en unos minutos»: Crear material → Generar manual.
2. «Tu alumno entra con un código, sin cuenta ni nombre» (Premium).
3. «Temario y materiales por curso y asignatura, listos para usar».

## No decir

Que las sesiones con código son gratuitas: son Premium, y la cuenta normal y la demo no las incluyen. Tampoco precios: las condiciones se piden por contacto. No uses marcas de concursos de televisión: di «rosco», no el nombre del programa. Nada de alumnos reales.

## Funciones que se pueden enseñar

Compruébalas en la versión publicada antes de cada campaña.

| Función | Dónde se ve | Captura |
| --- | --- | --- |
| Crear material (completar, emparejar, arrastrar) | Juegos → Crear material | `movil-01`, `movil-02` y `movil-03` ✔ |
| Sesión con código y seguimiento (Premium) | Sesiones de juegos | `movil-04` ✔ (código del ensayo: comprobar que ha caducado) |
| Alumno sin cuenta: error, reintento, recarga y fin | Vista del alumno | `movil-05` a `movil-09` ✔ |
| Resultado para el profesor | Seguir material | `movil-10` ✔ |
| Catálogo de 61 juegos por curso y asignatura | Juegos → Públicos | Falta (escritorio y móvil) |
| Temario de Primaria, ESO y Bachillerato | Temario | Falta |
| Alumnos, calendario y tareas | Inicio | Falta (con alumnos ficticios) |
| Tablón de anuncios de profesores | `/profesor/anuncios` | Falta |

## Canales y calendario

Instagram y Facebook de Profesor y YouTube (lista «Profesor Particular»), con la semana tipo de la [Fase 1](../plan-general.md#calendario-tipo). Cuando el piloto deje una opinión real con permiso, publícala con el formato `testimonio`. Grupos de Facebook de profesores particulares: comparte allí, a mano, el tutorial de YouTube. No los automatices.

## Medición

`utm_campaign=profesor-<aaaa-mm>`. Embudo: alcance → clic → visita a la demo → material guardado → reutilizado otro día (señal del piloto) → solicitud de Premium (correo). Hoy solo se puede medir hasta el clic.

## Banco de piezas

| id | Formato | Gancho | Contenido | Capturas | Acción |
| --- | --- | --- | --- | --- | --- |
| del-tema-al-juego | funcion 9:16 | ¿Tu alumno practica entre clase y clase? | Crear, entrar con código, fallo y reintento, resultado | `movil-01`, `05`, `06` y `10` | Pruébalo en la demo · **guion listo:** `ejemplos/profesor-funcion.json` |
| una-clase | paso-a-paso 9:16 y 16:9 | — | Recorrido completo profesor → alumno | `movil-01` a `09` | Demo · **guion listo:** `ejemplos/profesor-paso-a-paso.json` |
| fichas-vs-juego | antes-despues 4:5 | La misma práctica, dos maneras | Fotocopias frente a corrección automática | `movil-10` | Demo · **guion listo:** `ejemplos/profesor-antes-despues.json` |
| tres-frases | carrusel 4:5 | 3 frases, 1 código, 0 fotocopias | Pasos 1-4-10 como diapositivas | `movil-01`, `04` y `10` | Demo |
| juego-por-curso | funcion 9:16 | ¿Qué juego pongo en 4.º de Primaria? | Filtrar por curso y asignatura y abrir uno | Catálogo (falta) | Landing de juegos |
| temario-listo | funcion 16:9 | El tema ya está explicado | Temario → abrir apartado → crear práctica | Temario (falta) | `/profesor/temario-clases` |
| reto-to-be | reto 1:1 | ¿Lo detectaría tu alumno? | «She ___ a student»: am / is / are | Ninguna | Demo |
| opinion-docente | testimonio 9:16 | — | Opinión literal del piloto | La que mencione | **Solo con permiso** |
