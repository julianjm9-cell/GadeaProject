# ESO Adultos · ficha de marketing

**Estado:** pública, con alta gratuita con Google · **Prioridad:** Fase 2 · **Destino:** `https://educame.tech/e25` · **Marca:** `eso`

## Público

Personas adultas que quieren sacarse el graduado en ESO, estudian en ratos cortos y a veces llevan años sin estudiar. Necesitan lenguaje claro, ejemplos cotidianos y saber qué toca después. Están en Facebook, en grupos de ESO para adultos y de pruebas libres, y en TikTok.

## Problema y promesa

- **Problema:** no sé por dónde empezar, me pierdo con el temario y no sé si lo estoy haciendo bien.
- **Promesa:** un tema cada día, con práctica que se corrige al momento y tu avance siempre visible.

## Mensajes

1. «Estudia la ESO a tu ritmo, en sesiones de 15, 30 o 45 minutos.»
2. «Practica y corrige al momento, y entiende por qué fallaste.»
3. «Retoma donde lo dejaste, también en otro dispositivo.»

## No decir

«Aprueba» o «saca la ESO seguro». Que sustituye a un centro oficial o a la matrícula de las pruebas. Tampoco cifras de lecciones sin comprobar cuáles están publicadas. Las piezas antiguas de `marketing/piezas/eso/archivo/` usan esos mensajes y un acceso por WhatsApp que ya no aplica: no reutilizarlas.

## Funciones que se pueden enseñar

| Función | Dónde se ve | Captura |
| --- | --- | --- |
| Sesión de hoy y su duración | Inicio → Empezar sesión | `movil-01` ✔ |
| Temario por bloques, recursos y apuntes | Asignaturas | `movil-02` a `movil-04` ✔ (apuntes: falta) |
| Retos de la unidad con corrección y explicación | Lección → Elige y comprueba | `movil-05` ✔ (un acierto y un error). Las preguntas reales salen de `apps/e25` |
| Exámenes: practicar, simulacro, corregir por foto e historial | Exámenes | `movil-07` (menú) ✔. Falta el resultado de una corrección real |
| Progreso: escritorio con objetos conseguidos | Progreso | `movil-06` ✔ (perfil ficticio) |
| Alta gratuita con Google | `/e25/login?mode=register` | Falta |

`marketing/app_landings_demo/assets/landing/eso-mobile.png` mide 178×400 y no sirve. Hay que hacer las capturas de móvil a 390×844 ×2 con una cuenta ficticia.

## Canales y calendario

Facebook (página ESO Adultos) y TikTok, con YouTube para los tutoriales. Dos piezas por semana en la Fase 2: lunes `reto` 1:1 y jueves `funcion` 9:16, a las 20:30, cuando estudian las personas adultas. Antes del verano y en septiembre, coincidiendo con las matrículas y las pruebas libres, se puede añadir una pieza más. Comprueba las fechas de la convocatoria de cada comunidad antes de citarlas.

## Medición

`utm_campaign=eso-<aaaa-mm>`. Embudo: alcance → clic → visita a `/e25` → alta con Google → primera práctica corregida → vuelve en 7 días. Las altas aparecen en Gestión (licencia `ESO_FREE`), sin origen hasta el encargo de medición.

## Banco de piezas

| id | Formato | Gancho | Contenido | Capturas | Acción |
| --- | --- | --- | --- | --- | --- |
| porcentaje-rebajas | reto 1:1 | Reto de 10 segundos | 20 % de 50 € | Ninguna | **Guion listo:** `ejemplos/eso-reto.json` |
| un-tema-al-dia | funcion 9:16 | ¿Llevas años sin estudiar? | Sesión de hoy → tema → reto → progreso | 4 de móvil | Empieza gratis |
| corrige-tu-examen | funcion 9:16 | Haz una foto a tu examen | Exámenes → Corregir → revisar el texto → resultado | 3 de móvil | Prueba la corrección |
| antes-despues-apuntes | antes-despues 4:5 | Tus apuntes, sin perderte | Libreta desordenada frente a Mis apuntes y temario | Mis apuntes | Empieza gratis |
| escritorio | carrusel 4:5 | Cada tema suma | Escritorio vacío → objetos conseguidos | 3 de Progreso | Empieza gratis |
| retoma | funcion 9:16 | ¿Se te ha olvidado dónde ibas? | Cerrar y retomar en otro dispositivo | 2 de móvil y 1 de escritorio | Empieza gratis |
| reto-historia | reto 9:16 | ¿Sabrías ordenar esto? | Pregunta real de Historia de una unidad publicada | Ninguna | Practica más |
