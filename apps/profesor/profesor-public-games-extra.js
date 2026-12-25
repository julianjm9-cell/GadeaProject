/* Juegos destacados que completan el catálogo real de curso y asignatura.
   Cada tablero tiene respuestas verificables y se puede compartir sin IA. */
(() => {
 'use strict';
 const race=(slug,prompt,rows,explanation)=>({id:`advanced-${slug}-1`,type:'race',prompt,answer:'Completado',options:rows,explanation});
 const match=(slug,prompt,rows,explanation)=>({id:`advanced-${slug}-1`,type:'dragdrop',prompt,answer:'Completado',options:rows,explanation});
 const bingo=(slug,prompt,rows,explanation)=>({id:`advanced-${slug}-1`,type:'bingo',prompt,answer:'Completado',options:rows,explanation});
 const select=(slug,prompt,rows,explanation)=>({id:`advanced-${slug}-1`,type:'multiselect',prompt,answer:'Completado',options:rows,explanation});
 const memory=(slug,prompt,rows,explanation)=>({id:`advanced-${slug}-1`,type:'memory',prompt,answer:'Completado',options:rows,explanation});
 const sceneArtwork={
  'boveda-racionales':'public-boveda-racionales-scene.webp',
  'mercado-porcentajes':'public-mercado-porcentajes-scene.webp',
  'torre-radicales':'public-torre-radicales-scene.webp',
  'observatorio-complejos':'public-observatorio-complejos-scene.webp',
  'mapa-migraciones':'public-mapa-migraciones-scene.webp',
  'ciudad-economica':'public-ciudad-economica-scene.webp',
  'album-recuerdos':'public-album-recuerdos-scene.webp',
  'laboratorio-medidas':'public-laboratorio-medidas-scene.webp',
  'hospital-nutricion':'public-hospital-nutricion-scene.webp',
  'centro-cinematica':'public-centro-cinematica-scene.webp',
  'museo-expositivo':'public-museo-expositivo-scene.webp',
  'archivo-sintagmas':'public-archivo-sintagmas-scene.webp',
  'redaccion-compuesta':'public-redaccion-compuesta-scene.webp',
  'atlas-registros':'public-atlas-registros-scene.webp',
  'sala-comentario':'public-sala-comentario-scene.webp',
  'cine-pasado':'public-cine-pasado-scene.webp',
  'diario-viajes':'public-diario-viajes-scene.webp',
  'portal-condicional':'public-portal-condicional-scene.webp',
  'estudio-advanced-tenses':'public-estudio-habitos.webp',
  'biblioteca-inference':'public-biblioteca-inference-scene.webp',
  'cronica-pasado':'public-cronica-pasado-scene.webp',
  'consejo-modalidad':'public-consejo-modalidad-scene.webp',
  'tribunal-ambiguedad':'public-tribunal-ambiguedad-scene.webp',
  'laboratorio-atomo':'public-laboratorio-atomo-scene.webp',
  'pista-movimiento':'public-pista-movimiento-scene.webp',
  'asamblea-revoluciones':'public-asamblea-revoluciones-scene.webp',
  'archivo-contemporaneo':'public-archivo-contemporaneo-scene.webp',
  'camara-matrices':'public-camara-matrices-scene.webp',
  'observatorio-ondas':'public-observatorio-ondas-scene.webp',
  'hemeroteca-fuentes':'public-hemeroteca-fuentes-scene.webp',
  'plaza-saludos':'public-plaza-saludos-scene.webp',
  'puente-subjuntivo':'public-puente-subjuntivo-scene.webp'
 };
 const game=(level,course,subjectKey,subject,slug,title,topic,body,question,artwork)=>({
  id:`public:advanced:${level}:${subjectKey}:${slug}`,course,subject,slug,title,topic,body,
  artwork:sceneArtwork[slug]||`public-${slug}.webp`,questions:[{...question,publicScene:slug}],sceneSource:sceneArtwork[slug]||artwork
 });
 window.PROFESOR_ADVANCED_PUBLIC_GAMES_EXTRA=[
  game('2-eso','2.º ESO','matematicas','Matemáticas','boveda-racionales','La cocina de los racionales','Números racionales','Completa seis recetas calculando y comparando fracciones.',race('boveda-racionales','Calcula las cantidades exactas para completar cada receta.',[
   '¿Cuánto es 1/2 + 1/4? | 3/4 | 2/6 | 1/8','¿Cuánto es 3/4 − 1/2? | 1/4 | 2/2 | 1/8','¿Qué fracción equivale a 0,75? | 3/4 | 3/5 | 7/10','¿Cuánto es 2/3 × 3/4? | 1/2 | 5/7 | 6/7','¿Cuál es mayor? | 5/6 | 3/4 | 2/3','¿Cuánto es 1/2 ÷ 1/4? | 2 | 1/8 | 1/4'
  ],'Para sumar y restar busca un denominador común; para dividir, multiplica por la fracción inversa.'),'public-cocina-fracciones.webp'),
  game('2-eso','2.º ESO','lengua','Lengua','museo-expositivo','La central de las explicaciones','Texto expositivo','Relaciona las piezas de una redacción con su función en el texto.',bingo('museo-expositivo','Lee cada pista del editor y encuentra la pieza textual adecuada.',[
   'Introducción | Presenta el asunto que se va a explicar.','Desarrollo | Expone las ideas principales con datos y ejemplos.','Conclusión | Recoge la idea final del texto.','Definición | Explica el significado preciso de un concepto.','Ejemplo | Muestra un caso concreto de una idea.','Conector | Enlaza ideas y muestra su relación.','Título | Anticipa el tema general del texto.','Fuente | Indica de dónde procede una información.','Subtítulo | Divide el texto en apartados reconocibles.'
  ],'Un texto expositivo organiza información para que el lector pueda comprenderla y verificarla.'),'public-central-mensajes.webp'),
  game('2-eso','2.º ESO','ingles','Inglés','cine-pasado','El cine del pasado','Past simple and continuous','Decide qué escenas usan bien el pasado simple y el continuo.',select('cine-pasado','Selecciona solo las frases correctas que podrían ir en el guion.',[
   'I was reading when the lights went out. | sí','They were playing when it started to rain. | sí','She called me while I was studying. | sí','I were reading when the lights went out. | no','They was playing when it started to rain. | no','She was call me while I studied. | no'
  ],'El past continuous expresa la acción en curso; el past simple puede indicar la acción que la interrumpe.'),'public-portal-pasado.webp'),
  game('2-eso','2.º ESO','fisica-quimica','Física y Química','laboratorio-medidas','El laboratorio de medidas','Medir en ciencia','Lleva cada instrumento y magnitud a su estación del laboratorio.',match('laboratorio-medidas','Coloca cada tarjeta en la magnitud que permite medir.',[
   'Regla para medir una mesa | Longitud','Cinta métrica para medir una pista | Longitud','Cronómetro de una carrera | Tiempo','Reloj para medir una reacción | Tiempo','Balanza de una muestra | Masa','Báscula de una caja | Masa','Termómetro de agua | Temperatura','Sonda térmica del aire | Temperatura'
  ],'Una medida necesita magnitud, instrumento y unidad adecuados.'),'public-laboratorio-mezclas.webp'),
  game('2-eso','2.º ESO','geografia-historia','Geografía e Historia','mapa-migraciones','El mapa de las migraciones','Población y migraciones','Interpreta nueve conceptos para entender cómo cambia la población.',bingo('mapa-migraciones','Encuentra el concepto que corresponde a cada pista del atlas.',[
   'Emigración | Salida de personas de un territorio para vivir en otro.','Inmigración | Llegada de personas a un territorio para residir en él.','Migración | Desplazamiento de residencia entre territorios.','Natalidad | Número de nacimientos en una población durante un periodo.','Mortalidad | Número de defunciones en una población durante un periodo.','Densidad | Habitantes por unidad de superficie.','Censo | Recuento oficial de población.','Saldo migratorio | Diferencia entre inmigrantes y emigrantes.','Crecimiento natural | Diferencia entre nacimientos y defunciones.'
  ],'Distingue movimientos de población, recuentos y tasas demográficas.'),'public-atlas-explorador.webp'),

  game('3-eso','3.º ESO','matematicas','Matemáticas','mercado-porcentajes','El mercado de los porcentajes','Fracciones, decimales y porcentajes','Resuelve descuentos, subidas y equivalencias para cerrar seis encargos.',race('mercado-porcentajes','Calcula el importe o porcentaje correcto de cada encargo.',[
   'Un artículo de 80 € tiene 25 % de descuento. Precio final: | 60 € | 55 € | 20 €','Una cantidad de 120 sube un 10 %. Resultado: | 132 | 130 | 12','¿Qué porcentaje es 18 de 60? | 30 % | 20 % | 40 %','¿Qué decimal equivale a 3/8? | 0,375 | 0,38 | 0,625','Un precio de 50 € sube un 20 %. Nuevo precio: | 60 € | 70 € | 55 €','¿Cuánto es el 15 % de 200? | 30 | 15 | 45'
  ],'Para calcular un porcentaje, multiplica la cantidad por la fracción decimal correspondiente.'),'public-feria-porcentajes.webp'),
  game('3-eso','3.º ESO','lengua','Lengua','archivo-sintagmas','El archivo de los sintagmas','Oración simple y sintagmas','Clasifica ocho grupos de palabras por el núcleo de cada sintagma.',match('archivo-sintagmas','Lleva cada grupo de palabras a su tipo de sintagma.',[
   'la casa azul | Nominal','mis viejos amigos | Nominal','muy lejos | Adverbial','bastante pronto | Adverbial','muy cansado | Adjetival','demasiado difícil | Adjetival','en el patio | Preposicional','con mucho cuidado | Preposicional'
  ],'El núcleo determina el tipo de sintagma; una preposición abre un sintagma preposicional.'),'public-agencia-oraciones.webp'),
  game('3-eso','3.º ESO','ingles','Inglés','diario-viajes','El diario de los viajes','Present perfect and past simple','Elige las entradas que sitúan bien cada experiencia en el tiempo.',select('diario-viajes','Marca solo las entradas correctas del diario.',[
   'I have visited London twice. | sí','We went to Rome last summer. | sí','She has never tried sushi. | sí','I have visited London yesterday. | no','We have went to Rome last summer. | no','She never has try sushi. | no'
  ],'Usa past simple con un momento terminado; present perfect relaciona la experiencia con el presente.'),'public-aeropuerto-habitos.webp'),
  game('3-eso','3.º ESO','fisica-quimica','Física y Química','laboratorio-atomo','El laboratorio del átomo','Estructura atómica','Reconstruye el átomo resolviendo nueve pistas de sus partículas y números.',bingo('laboratorio-atomo','Descubre a qué pieza del modelo atómico apunta cada definición.',[
   'Protón | Partícula del núcleo con carga positiva.','Neutrón | Partícula del núcleo sin carga eléctrica.','Electrón | Partícula con carga negativa situada fuera del núcleo.','Núcleo | Región central que concentra casi toda la masa.','Número atómico | Cantidad de protones de un átomo.','Número másico | Suma de protones y neutrones.','Isótopo | Átomo del mismo elemento con distinto número de neutrones.','Ion | Átomo o grupo que ha ganado o perdido electrones.','Elemento | Sustancia cuyos átomos tienen el mismo número de protones.'
  ],'Los protones identifican el elemento; cambiar neutrones crea isótopos y cambiar electrones crea iones.'),'public-taller-circuitos.webp'),
  game('3-eso','3.º ESO','geografia-historia','Geografía e Historia','ciudad-economica','La ciudad de los sectores','Actividades económicas','Distribuye ocho establecimientos por sectores de actividad.',match('ciudad-economica','Arrastra cada actividad económica al sector al que pertenece.',[
   'Cultivo de trigo | Primario','Pesca en alta mar | Primario','Cría de ovejas | Primario','Fabricación de muebles | Secundario','Construcción de viviendas | Secundario','Conservas en una fábrica | Secundario','Transporte de viajeros | Terciario','Atención en una tienda | Terciario'
  ],'El primario obtiene recursos, el secundario los transforma y el terciario presta servicios.'),'public-ciudad-direcciones.webp'),
  game('3-eso','3.º ESO','ciencias-naturales','Ciencias Naturales','hospital-nutricion','El atlas de la nutrición','Nutrición y salud','Relaciona nueve órganos y procesos para comprender cómo se nutre el cuerpo.',bingo('hospital-nutricion','Lee cada pista del atlas y localiza el concepto correcto.',[
   'Digestión | Transformación de los alimentos en sustancias aprovechables.','Absorción | Paso de nutrientes desde el intestino a la sangre.','Respiración | Intercambio de oxígeno y dióxido de carbono.','Circulación | Transporte de sustancias por la sangre.','Excreción | Eliminación de sustancias de desecho del organismo.','Estómago | Órgano donde el alimento se mezcla con jugos gástricos.','Intestino delgado | Lugar principal de absorción de nutrientes.','Pulmones | Órganos donde ocurre el intercambio de gases.','Riñones | Órganos que filtran la sangre y forman orina.'
  ],'La función de nutrición integra digestión, respiración, circulación y excreción.'),'public-atlas-cuerpo.webp'),

  game('4-eso','4.º ESO','matematicas','Matemáticas','torre-radicales','La torre de los radicales','Números reales y radicales','Abre las seis plantas resolviendo raíces y simplificaciones.',race('torre-radicales','Selecciona el resultado exacto para abrir cada planta.',[
   '√49 = | 7 | 6 | 8','√(9/16) = | 3/4 | 9/4 | 3/16','Simplifica √50. | 5√2 | 25√2 | 2√5','√2 · √8 = | 4 | 2√10 | √10','√81 + √16 = | 13 | 9 | 97','Simplifica √72. | 6√2 | 4√3 | 8√3'
  ],'Extrae factores que sean cuadrados perfectos y aplica √a·√b = √(ab) cuando procede.'),'public-observatorio-numeros.webp'),
  game('4-eso','4.º ESO','lengua','Lengua','redaccion-compuesta','La redacción de las compuestas','Oraciones compuestas','Clasifica las conexiones entre proposiciones de un periódico.',match('redaccion-compuesta','Coloca cada oración en su relación sintáctica.',[
   'Llegó y se sentó. | Coordinada copulativa','Estudia y trabaja. | Coordinada copulativa','¿Vienes o te quedas? | Coordinada disyuntiva','Lo llamas o le escribes. | Coordinada disyuntiva','Quería salir, pero llovía. | Coordinada adversativa','Es caro, pero funciona bien. | Coordinada adversativa','Sé que vendrás. | Subordinada sustantiva','Deseo que apruebes. | Subordinada sustantiva'
  ],'Las coordinadas unen proposiciones del mismo nivel; la subordinada sustantiva cumple una función dentro de otra.'),'public-redaccion-titulares.webp'),
  game('4-eso','4.º ESO','ingles','Inglés','portal-condicional','El portal de los condicionales','Conditionals','Elige las claves correctas para atravesar el portal de hipótesis.',select('portal-condicional','Marca solo los condicionales bien formados.',[
   'If it rains, we will stay home. | sí','If I had more time, I would travel. | sí','If water reaches 100 °C, it boils. | sí','If it will rain, we stay home. | no','If I would have time, I travelled. | no','If water will reach 100 °C, it boiled. | no'
  ],'Zero conditional: hechos generales; first: posibilidad futura; second: hipótesis poco realista.'),'public-portal-pasado.webp'),
  game('4-eso','4.º ESO','fisica-quimica','Física y Química','pista-movimiento','La pista del movimiento','Movimiento y gráficas','Calcula distancias, velocidades y aceleraciones para completar la pista.',race('pista-movimiento','Resuelve cada tramo y elige la magnitud con sus unidades.',[
   'Recorre 100 m en 20 s. Velocidad media: | 5 m/s | 20 m/s | 120 m/s','A 4 m/s durante 15 s recorre: | 60 m | 19 m | 3,75 m','Pasa de 0 a 12 m/s en 3 s. Aceleración: | 4 m/s² | 36 m/s² | 9 m/s²','A 10 m/s durante 8 s recorre: | 80 m | 18 m | 1,25 m','Recorre 90 km en 2 h. Velocidad media: | 45 km/h | 92 km/h | 180 km/h','Frena de 20 a 0 m/s en 5 s. Aceleración: | −4 m/s² | 4 m/s² | −25 m/s²'
  ],'Velocidad media = distancia/tiempo; aceleración = cambio de velocidad/tiempo.'),'public-ruta-bajo-cero.webp'),
  game('4-eso','4.º ESO','geografia-historia','Geografía e Historia','asamblea-revoluciones','La asamblea de las revoluciones','Ilustración y revoluciones','Relaciona ideas, hechos y protagonistas de la Ilustración y las revoluciones.',bingo('asamblea-revoluciones','Lee cada documento y señala el concepto histórico adecuado.',[
   'Ilustración | Movimiento que defendió la razón y la crítica del Antiguo Régimen.','Montesquieu | Pensador asociado a la separación de poderes.','Soberanía nacional | Principio según el cual el poder político reside en la nación.','Antiguo Régimen | Sistema anterior a las revoluciones liberales, basado en privilegios estamentales.','Revolución francesa | Proceso iniciado en 1789 que puso fin al absolutismo en Francia.','Constitución | Norma fundamental que organiza el Estado y reconoce derechos.','Burguesía | Grupo social urbano con protagonismo en las revoluciones liberales.','Declaración de derechos | Texto que proclama libertades e igualdad jurídica.','Separación de poderes | Distribución de funciones legislativa, ejecutiva y judicial.'
  ],'Las revoluciones liberales cuestionaron privilegios y defendieron derechos y nuevas formas de soberanía.'),'public-atlas-explorador.webp'),

  game('1-bachillerato','1.º Bachillerato','matematicas','Matemáticas','observatorio-complejos','El observatorio complejo','Números reales y complejos','Despeja seis cálculos de números complejos para orientar el observatorio.',race('observatorio-complejos','Resuelve cada operación sabiendo que i² = −1.',[
   'i² = | −1 | 1 | i','(2 + 3i) + (1 − i) = | 3 + 2i | 3 + 4i | 1 + 2i','(1 + i)(1 − i) = | 2 | 0 | 1 − i','i³ = | −i | i | −1','(3 + 2i) − (1 + i) = | 2 + i | 4 + 3i | 2 + 3i','i⁴ = | 1 | −1 | i'
  ],'Suma componentes reales e imaginarias por separado y reduce potencias con i² = −1.'),'public-observatorio-numeros.webp'),
  game('1-bachillerato','1.º Bachillerato','lengua','Lengua','atlas-registros','La central de los registros','Comunicación y variedades lingüísticas','Asocia usos de la lengua con la situación y el registro adecuados.',match('atlas-registros','Lee cada mensaje y llévalo a su registro: formal, informal o estándar (neutro).',[
   'Le ruego que atienda mi solicitud. | Formal','Quedo a su entera disposición. | Formal','Estimada directora: le remito el informe. | Formal','¡Qué pasa, tío! ¿Te vienes? | Informal','Mamá, compra pan, porfa. | Informal','¡Menudo rollo de peli! | Informal','El museo abre a las diez. | Estándar','Mañana lloverá en el norte. | Estándar'
  ],'El formal usa el trato de usted y fórmulas de cortesía; el informal, expresiones coloquiales; el estándar informa de forma neutra, sin unas ni otras.'),'public-central-mensajes.webp'),
  game('1-bachillerato','1.º Bachillerato','ingles','Inglés','estudio-advanced-tenses','El estudio de los tiempos','Advanced tenses','Selecciona las secuencias verbales que sostienen la línea temporal de la historia.',select('estudio-advanced-tenses','Marca solo las oraciones gramaticalmente correctas.',[
   'By the time she arrived, we had left. | sí','I have been studying since this morning. | sí','They will have finished by Friday. | sí','By the time she arrived, we have left. | no','I have been study since this morning. | no','They will has finished by Friday. | no'
  ],'Past perfect sitúa una acción antes de otra pasada; present perfect continuous expresa duración; future perfect, anterioridad futura.'),'public-estudio-habitos.webp'),
  game('1-bachillerato','1.º Bachillerato','fisica-quimica','Física y Química','centro-cinematica','La ruta de cinemática','Cinemática','Resuelve seis tramos de movimiento para completar la ruta.',race('centro-cinematica','Calcula cada magnitud; usa las unidades indicadas.',[
   'MRU: v=6 m/s durante 5 s. Distancia: | 30 m | 11 m | 1,2 m','Desde reposo con a=2 m/s² durante 4 s. Velocidad: | 8 m/s | 4 m/s | 16 m/s','MRUA: v₀=3 m/s, a=2 m/s², t=5 s. Velocidad: | 13 m/s | 10 m/s | 30 m/s','Desde reposo con a=2 m/s² durante 3 s. Espacio: | 9 m | 6 m | 18 m','Desplazamiento 40 m en 8 s. Velocidad media: | 5 m/s | 8 m/s | 48 m/s','Pasa de 5 a 20 m/s en 3 s. Aceleración: | 5 m/s² | 15 m/s² | 25 m/s²'
  ],'En MRU, s=vt. En MRUA, v=v₀+at y s=v₀t+½at².'),'public-ruta-bajo-cero.webp'),
  game('1-bachillerato','1.º Bachillerato','geografia-historia','Geografía e Historia','archivo-contemporaneo','El archivo contemporáneo','El mundo contemporáneo','Relaciona nueve procesos de la transformación política y económica con su descripción.',bingo('archivo-contemporaneo','Asocia el documento de archivo con su proceso histórico.',[
   'Industrialización | Extensión de fábricas y producción mecanizada.','Liberalismo | Doctrina política que defiende libertades individuales y límites al poder.','Nacionalismo | Movimiento que reivindica identidad y autonomía política de una nación.','Imperialismo | Expansión y dominio político o económico sobre otros territorios.','Movimiento obrero | Organización colectiva de trabajadores para defender sus derechos.','Sufragio | Derecho a votar en elecciones.','Constitucionalismo | Organización del poder mediante una constitución.','Urbanización | Aumento de población y extensión de las ciudades.','Revolución liberal | Cambio político que limita el absolutismo y afirma nuevos derechos.'
  ],'Los procesos se relacionan, pero cada uno tiene causas, protagonistas y consecuencias propias.'),'public-atlas-explorador.webp'),

  game('2-bachillerato','2.º Bachillerato','matematicas','Matemáticas','camara-matrices','La cámara de matrices','Matrices y determinantes','Desbloquea operaciones matriciales y determinantes de orden dos.',race('camara-matrices','Calcula cada resultado antes de avanzar en la cámara.',[
   'det [[1,2],[3,4]] = | −2 | 2 | 10','det [[2,0],[0,5]] = | 10 | 7 | 0','det [[3,1],[2,1]] = | 1 | 5 | −1','Traza de [[2,1],[3,4]] = | 6 | 10 | 4','det [[0,1],[1,0]] = | −1 | 1 | 0','det [[4,2],[2,1]] = | 0 | 8 | 2'
  ],'Para una matriz 2×2, det [[a,b],[c,d]]=ad−bc; la traza suma las entradas diagonales.'),'public-observatorio-decimales.webp'),
  game('2-bachillerato','2.º Bachillerato','lengua','Lengua','sala-comentario','La sala del comentario','Comentario lingüístico','Identifica nueve recursos de un texto antes de redactar el comentario.',bingo('sala-comentario','Lee la pista y localiza el recurso lingüístico.',[
   'Tesis | Idea principal que un texto argumentativo defiende.','Argumento | Razón usada para apoyar una tesis.','Contraargumento | Razón que cuestiona una postura.','Cohesión | Recursos que relacionan las partes del texto.','Deixis | Referencia cuyo sentido depende de la situación comunicativa.','Anáfora | Referencia a un elemento mencionado previamente.','Conector | Expresión que señala la relación entre ideas.','Registro | Variedad de uso según situación y destinatario.','Modalización | Huellas lingüísticas de la actitud del emisor.'
  ],'Un comentario sólido explica cómo la forma lingüística contribuye al sentido, con ejemplos del texto.'),'public-redaccion-titulares.webp'),
  game('2-bachillerato','2.º Bachillerato','ingles','Inglés','biblioteca-inference','La biblioteca de inferencias','Reading and inference','Distingue lo que el texto afirma de lo que solo puede inferirse.',select('biblioteca-inference','Texto: “When Maya reached the station, the last train had left. She called a taxi and arrived late.” Marca solo conclusiones justificadas.',[
   'Maya missed the last train. | sí','Maya took a taxi. | sí','Maya arrived late. | sí','Maya lives next to the station. | no','The train was cancelled. | no','The taxi driver was her friend. | no'
  ],'Una inferencia debe apoyarse en indicios del texto; no añade detalles sin evidencia.'),'public-biblioteca-secreta.webp'),
  game('2-bachillerato','2.º Bachillerato','fisica-quimica','Física y Química','observatorio-ondas','El observatorio de las ondas','Ondas y óptica','Ajusta frecuencia, periodo y longitud de onda para captar la señal.',race('observatorio-ondas','Resuelve los seis datos de calibración (v = λ·f).',[
   'f=5 Hz. Periodo T: | 0,2 s | 5 s | 25 s','v=20 m/s y f=4 Hz. Longitud λ: | 5 m | 16 m | 80 m','λ=2 m y f=3 Hz. Velocidad: | 6 m/s | 1,5 m/s | 5 m/s','T=0,5 s. Frecuencia: | 2 Hz | 0,5 Hz | 5 Hz','v=12 m/s y λ=3 m. Frecuencia: | 4 Hz | 9 Hz | 36 Hz','f=10 Hz. Periodo T: | 0,1 s | 10 s | 100 s'
  ],'El periodo y la frecuencia son inversos: T=1/f. La rapidez de onda es v=λf.'),'public-observatorio-decimales.webp'),
  game('2-bachillerato','2.º Bachillerato','geografia-historia','Geografía e Historia','hemeroteca-fuentes','La hemeroteca de las fuentes','Fuentes históricas','Clasifica fuentes para investigar un acontecimiento histórico.',match('hemeroteca-fuentes','Lleva cada pieza documental al tipo de fuente que representa.',[
   'Carta escrita por un testigo de la época | Primaria','Fotografía tomada durante el acontecimiento | Primaria','Acta oficial redactada ese mismo año | Primaria','Diario personal de un protagonista | Primaria','Manual de historia publicado décadas después | Secundaria','Documental actual que interpreta las fuentes | Secundaria','Artículo reciente de investigación histórica | Secundaria','Ensayo posterior sobre las causas | Secundaria'
  ],'Una fuente primaria procede de la época estudiada; una secundaria se elabora después y analiza o interpreta esa época.'),'public-atlas-explorador.webp'),

  game('a1','A1','espanol','Español','plaza-saludos','La plaza de los saludos','Saludos y presentaciones','Encuentra parejas de saludos y respuestas para empezar a conversar.',memory('plaza-saludos','Destapa y une cada pregunta cotidiana con una respuesta adecuada.',[
   '¿Cómo te llamas? | Me llamo Ana.','¿De dónde eres? | Soy de Perú.','¿Cómo estás? | Estoy bien.','¿Cuántos años tienes? | Tengo veinte años.','¿Dónde vives? | Vivo en Madrid.','¿A qué te dedicas? | Soy estudiante.'
  ],'Practica las preguntas en voz alta y cambia los datos para hablar de ti.'),'public-mochila-bilingue.webp'),
  game('a2','A2','espanol','Español','album-recuerdos','El álbum de los recuerdos','Pasado: hechos terminados','Selecciona frases de pasado que cuentan recuerdos terminados.',select('album-recuerdos','Marca solo las frases correctas para acompañar el álbum.',[
   'Ayer fui al cine. | sí','El año pasado viajamos a Sevilla. | sí','El lunes pasado compré un libro. | sí','Ayer voy al cine. | no','El año pasado viajábamos una vez a Sevilla. | no','El lunes pasado compraré un libro. | no'
  ],'El pretérito indefinido cuenta hechos concluidos en un momento del pasado.'),'public-portal-pasado.webp'),
  game('b1','B1','espanol','Español','cronica-pasado','La crónica del pasado','Narrar: indefinido e imperfecto','Elige la forma verbal que distingue acciones de fondo y hechos puntuales.',race('cronica-pasado','Completa mentalmente cada escena de la crónica.',[
   'Mientras yo ___, sonó el teléfono. | estudiaba | estudié | estudiaré','Ayer ___ un libro nuevo. | compré | compraba | compraría','De niño siempre ___ al parque. | iba | fui | iré','Cuando llegué, todos ___. | dormían | durmieron | dormirán','El sábado pasado ___ a Laura. | vi | veía | veré','Antes la ciudad ___ más tranquila. | era | fue | será'
  ],'El imperfecto describe hábitos y contexto; el indefinido presenta hechos completos y puntuales.'),'public-biblioteca-secreta.webp'),
  game('b2','B2','espanol','Español','puente-subjuntivo','El puente del subjuntivo','Contrastar indicativo y subjuntivo','Cruza el puente distinguiendo certeza, valoración y duda.',select('puente-subjuntivo','Selecciona solo las oraciones correctamente construidas.',[
   'Creo que viene mañana. | sí','No creo que venga mañana. | sí','Me alegra que estés aquí. | sí','No creo que viene mañana. | no','Me alegra que estás aquí. | no','Es evidente que venga mañana. | no'
  ],'La certeza suele llevar indicativo; la duda, negación de creencia y valoración requieren subjuntivo.'),'public-ciudad-direcciones.webp'),
  game('c1','C1','espanol','Español','consejo-modalidad','La central de los matices','Matices de modalidad y compromiso','Escoge en cada intervención el matiz más preciso del hablante.',race('consejo-modalidad','Identifica la actitud que transmite cada intervención.',[
   '“Debe de estar en casa” expresa: | Probabilidad | Obligación | Prohibición','“Debe entregar el informe” expresa: | Obligación | Probabilidad | Permiso','“Puede que llegue tarde” expresa: | Posibilidad | Certeza | Mandato','“Sin duda ha llegado” expresa: | Certeza | Duda | Deseo','“Ojalá hubiera venido” expresa: | Deseo no cumplido | Certeza presente | Prohibición','“No es imposible que ocurra” expresa: | Posibilidad | Imposibilidad | Obligación'
  ],'Pequeños cambios de forma modifican el grado de certeza, obligación o deseo que asume el hablante.'),'public-central-mensajes.webp'),
  game('c2','C2','espanol','Español','tribunal-ambiguedad','La redacción de las interpretaciones','Ambigüedad y desambiguación','Comprueba qué reformulaciones resuelven una ambigüedad sin inventar datos.',select('tribunal-ambiguedad','Original: “Vi a la profesora con los prismáticos.” Marca solo reformulaciones que aclaran UNA lectura posible sin añadir hechos.',[
   'Usando los prismáticos, vi a la profesora. | sí','Vi a la profesora, que llevaba los prismáticos. | sí','Con los prismáticos vi a la profesora. | sí','Vi a la profesora, que llevaba unos prismáticos rojos. | no','Con mis prismáticos nuevos vi a la profesora. | no','Vi a mi profesora con los prismáticos. | no'
  ],'La frase original admite dos análisis: quién usa o lleva los prismáticos; una reformulación precisa no debe añadir datos.'),'public-redaccion-titulares.webp')
 ];
})();
