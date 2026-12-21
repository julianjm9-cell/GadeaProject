/* Juegos breves de repaso. La fuente de cada respuesta es el temario ya publicado. */
(function (root) {
  'use strict';

  function hash(value) {
    let result = 2166136261;
    for (const character of String(value)) result = Math.imul(result ^ character.charCodeAt(0), 16777619);
    return result >>> 0;
  }

  function shuffle(items, seed) {
    const copy = [...items];
    let value = hash(seed);
    for (let index = copy.length - 1; index > 0; index -= 1) {
      value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
      const other = value % (index + 1);
      [copy[index], copy[other]] = [copy[other], copy[index]];
    }
    return copy;
  }

  function companions(topic, module, count = 3) {
    const others = module.tasks.filter(item => item.id !== topic.id);
    const start = Math.max(0, module.tasks.findIndex(item => item.id === topic.id));
    const ordered = [...others.slice(start), ...others.slice(0, start)];
    return ordered.slice(0, count);
  }

  // Las lecciones identifican las respuestas guardadas por su enunciado.
  // Para los retos independientes, topicQuiz reparte las claves al mostrarlas.
  const practiceQuizzes = {
    'len-comprension': [
      ['«Por obras, la biblioteca abrirá solo de tarde durante abril. El préstamo sigue disponible». ¿Qué anuncia el aviso?',
        ['Un cambio temporal de horario', 'El cierre definitivo', 'La suspensión del préstamo'], 0,
        'La expresión «durante abril» limita el cambio a un mes. Se mantiene el préstamo.'],
      ['«Solicitudes hasta el viernes. Entrevistas el lunes. Resultados el martes». ¿Cuándo termina el plazo para solicitar plaza?',
        ['El viernes', 'El lunes', 'El martes'], 0,
        'La palabra «hasta» señala el último día de admisión de solicitudes.'],
      ['«Al entrar, Luis sacudió el paraguas y dejó las botas mojadas en la puerta». ¿Qué parece más probable?',
        ['Fuera llovía o había llovido', 'Luis acababa de comprar botas', 'La casa tenía goteras'], 0,
        'El paraguas y las botas mojadas son dos pistas que apuntan a la lluvia, aunque el texto no la mencione.'],
      ['«Únete al club de lectura y descubre tu próximo libro favorito». ¿Qué pretende el texto?',
        ['Animar a participar', 'Resumir una novela', 'Explicar el reglamento'], 0,
        'Los verbos «únete» y «descubre» invitan al lector a hacer algo.']
    ],
    'geo-mapas': [
      ['En un plano con el norte arriba, la plaza está a la derecha del cine. ¿En qué dirección caminas del cine a la plaza?',
        ['Este', 'Oeste', 'Sur'], 0,
        'Con el norte arriba, el este queda a la derecha y el oeste a la izquierda.'],
      ['En un mapa a escala 1:50 000, dos pueblos distan 4 cm en línea recta. ¿Qué distancia real representan?',
        ['2 km', '20 km', '200 m'], 0,
        'Cada centímetro equivale a 50 000 cm, es decir, 500 m. Cuatro veces 500 m son 2 km.'],
      ['Un puerto está a 36° N y 5° O. ¿Qué indica 36° N?',
        ['Latitud norte', 'Longitud oeste', 'Altitud en metros'], 0,
        'La latitud mide la distancia angular al ecuador hacia el norte o el sur. La longitud aquí es 5° O.'],
      ['La leyenda usa una línea discontinua para caminos y una doble para vías de tren. ¿Qué sigue una ruta marcada con línea discontinua?',
        ['Un camino', 'Una vía de tren', 'Un límite provincial'], 0,
        'La leyenda de este mapa asigna la línea discontinua a los caminos. Los símbolos pueden variar entre mapas.']
    ],
    'geo-relieve': [
      ['Un río corre por una franja baja entre dos montañas. ¿Cómo se llama esa forma del relieve?',
        ['Valle', 'Meseta', 'Cabo'], 0,
        'Un valle es una depresión alargada entre zonas más altas. Un cabo entra en el mar.'],
      ['Una localidad española tiene veranos secos y calurosos e inviernos suaves, con más lluvia en otoño. ¿Qué clima encaja mejor?',
        ['Mediterráneo litoral', 'Oceánico húmedo', 'De alta montaña'], 0,
        'La sequía de verano y los inviernos suaves son rasgos típicos del litoral mediterráneo.'],
      ['En un climograma las barras indican lluvia. Enero marca 70 mm, abril 40 mm y julio 5 mm. ¿Cuál es el mes más seco de los tres?',
        ['Julio', 'Abril', 'Enero'], 0,
        'Busca la barra con menos precipitación. Los 5 mm de julio son el mínimo.'],
      ['En una foto aérea ves terrazas de cultivo y acequias en una ladera. ¿Qué transformación reconoces?',
        ['Adaptación agrícola del terreno', 'Formación de un glaciar', 'Erosión natural sin intervención'], 0,
        'Las terrazas crean superficies cultivables y las acequias llevan agua a los cultivos.']
    ],
    'geo-poblacion': [
      ['En un año nacen 45 personas y mueren 60 en un pueblo. ¿Cuál es su crecimiento natural?',
        ['−15 personas', '15 personas', '105 personas'], 0,
        'El crecimiento natural se obtiene restando defunciones a nacimientos. Aquí 45 − 60 = −15.'],
      ['Una pirámide de población muestra una base mucho más estrecha que la franja de 40 a 44 años. ¿Qué se observa?',
        ['Hay menos niños pequeños que personas de 40 a 44', 'Han aumentado los nacimientos este año', 'La mayoría tiene más de 80 años'], 0,
        'La base representa las edades más jóvenes. Su anchura permite comparar grupos de edad, pero no explica las causas.'],
      ['Llegan 120 residentes a una ciudad y se marchan 90. ¿Cuál es el saldo migratorio?',
        ['+30', '−30', '+210'], 0,
        'El saldo migratorio compara entradas y salidas. Se calcula con 120 − 90 = 30.'],
      ['Dos barrios ocupan 2 km² cada uno. Norte tiene 8000 habitantes y Sur 4000. ¿Qué barrio tiene mayor densidad?',
        ['Norte', 'Sur', 'Tienen la misma'], 0,
        'Divide la población entre la superficie. Norte tiene 4000 habitantes por km² y Sur tiene 2000.']
    ],
    'geo-economia': [
      ['¿Qué actividad obtiene directamente del campo una materia prima?',
        ['Cultivar trigo', 'Hornear pan', 'Repartir harina'], 0,
        'La agricultura pertenece al sector primario porque obtiene productos de la naturaleza.'],
      ['Una fábrica recibe leche y produce queso. ¿A qué sector pertenece esa transformación?',
        ['Secundario', 'Primario', 'Terciario'], 0,
        'La industria transforma materias primas en productos elaborados. En este caso convierte leche en queso.'],
      ['Una cooperativa contrata a una empresa para transportar sus naranjas. ¿Qué actividad presta un servicio?',
        ['El transporte', 'El cultivo', 'La fabricación de zumo'], 0,
        'El transporte pertenece al sector terciario. Desplaza mercancías sin producirlas ni transformarlas.'],
      ['Una fábrica exporta por barco y quiere reducir el recorrido en camión hasta el embarque. ¿Qué ubicación le conviene?',
        ['Junto al puerto', 'Junto al aeropuerto interior', 'En una sierra lejos de la costa'], 0,
        'Acercar la fábrica al punto de embarque acorta el tramo terrestre de la exportación.']
    ],
    'geo-global': [
      ['Una tienda de Sevilla compra café a un productor de Colombia. Para España, ¿qué operación es?',
        ['Importación', 'Exportación', 'Comercio interior'], 0,
        'El café entra en España desde otro país. Para el país que lo vende al exterior es una exportación.'],
      ['Un equipo reparte trabajo entre tres países y edita el mismo documento en línea. ¿Qué facilita esta colaboración?',
        ['Las redes de comunicación', 'La proximidad física', 'El uso de una moneda común'], 0,
        'Las redes permiten compartir cambios a distancia incluso desde países con monedas distintas.'],
      ['En una región tienen internet 90 de cada 100 hogares y en otra 55 de cada 100. ¿Qué diferencia hay en el acceso?',
        ['35 puntos porcentuales', '45 puntos porcentuales', '55 puntos porcentuales'], 0,
        'Compara porcentajes sobre la misma base. La distancia entre el 90 % y el 55 % es de 35 puntos.'],
      ['Una empresa busca alargar la vida de sus productos. ¿Qué medida contribuye directamente a ese objetivo?',
        ['Ofrecer repuestos y reparación', 'Renovar el embalaje cada mes', 'Retirar los modelos reparables'], 0,
        'Si se cambia solo la pieza averiada, el resto del producto puede seguir en uso.']
    ],
    'geo-espana-europa': [
      ['Una ruta une Sevilla, Córdoba y Granada. ¿Por qué comunidad autónoma discurre si se mantiene en esas tres provincias?',
        ['Andalucía', 'Extremadura', 'Castilla-La Mancha'], 0,
        'Las tres provincias forman parte de Andalucía, en el sur de la península ibérica.'],
      ['¿Qué cordillera cruzas al viajar de Aragón a Francia por un puerto de montaña?',
        ['Los Pirineos', 'El Sistema Central', 'Sierra Morena'], 0,
        'Los Pirineos se extienden a lo largo de la frontera entre la península ibérica y Francia.'],
      ['Portugal y España pertenecen a la UE y pagan en euros. ¿Qué ventaja práctica tiene la moneda compartida en ese viaje?',
        ['Comparar precios sin convertir divisas', 'Pagar siempre el mismo precio', 'Encontrar los mismos impuestos'], 0,
        'El euro proporciona una unidad común. Los precios e impuestos pueden variar entre países.'],
      ['En unas elecciones europeas, ¿para qué institución se eligen representantes directamente?',
        ['Parlamento Europeo', 'Comisión Europea', 'Banco Central Europeo'], 0,
        'La ciudadanía elige a los eurodiputados que forman el Parlamento Europeo.']
    ],
    'geo-medioambiente': [
      ['¿Qué recurso se renueva en plazos cortos por procesos naturales?',
        ['El viento', 'El petróleo', 'El carbón mineral'], 0,
        'El movimiento del aire se renueva continuamente. Los combustibles fósiles tardan millones de años en formarse.'],
      ['Un río se desborda con frecuencia sobre su llanura. ¿Qué cambio aumenta la exposición de la población?',
        ['Construir viviendas en la llanura inundable', 'Reservar esa zona para prados', 'Trasladar las viviendas a una cota alta'], 0,
        'Al construir en el espacio que ocupa el agua durante las crecidas, más viviendas quedan expuestas.'],
      ['¿Qué dato permite estudiar un cambio del clima de una comarca?',
        ['Temperaturas medias de varias décadas', 'La máxima de ayer', 'La previsión para mañana'], 0,
        'Para estudiar el clima se comparan series largas. Un día aislado describe el tiempo de ese día.'],
      ['Un ayuntamiento quiere reducir el agua potable usada en jardines. ¿Qué medida actúa sobre ese consumo?',
        ['Regar con agua de lluvia almacenada', 'Ampliar la superficie de césped', 'Instalar más papeleras'], 0,
        'Aprovechar la lluvia sustituye parte del agua de la red que antes se destinaba al riego.']
    ],
    'geo-fuentes': [
      ['Un mapa colorea cada provincia según su tasa de desempleo. ¿Qué tipo de mapa es?',
        ['Temático', 'De carreteras', 'De relieve'], 0,
        'El color representa una variable concreta por territorio, en este caso el desempleo.'],
      ['En una gráfica de barras, cada división vale 200 viajeros. Una barra alcanza la quinta división desde cero. ¿Cuántos viajeros representa?',
        ['1000', '205', '40'], 0,
        'Multiplica el valor de cada división por las cinco divisiones que cubre la barra.'],
      ['Una tabla recoge lluvia anual en mm. Norte registra 720 en 2024 y 650 en 2025. Sur registra 480 y 510. ¿Qué valor corresponde a Sur en 2025?',
        ['510 mm', '650 mm', '480 mm'], 0,
        'Cruza la fila Sur con la columna del segundo año. Los 480 mm corresponden a 2024.'],
      ['El uso del autobús pasa de 400 a 500 viajes diarios tras abrir una línea. ¿Qué demuestra el recuento por sí solo?',
        ['Hubo 100 viajes diarios más', 'La línea causó todo el aumento', 'Hay 100 vecinos nuevos'], 0,
        'La resta mide viajes. Una persona puede viajar varias veces y el recuento por sí solo no prueba la causa.']
    ],
    'geo-ciudad': [
      ['Un barrio reúne bloques de pisos, oficinas y muchos comercios en pocas calles. ¿Qué rasgo urbano refleja?',
        ['Concentración de edificios y servicios', 'Poblamiento disperso', 'Predominio de terrenos de cultivo'], 0,
        'La cercanía de viviendas, oficinas y comercios muestra un uso intensivo del espacio urbano.'],
      ['Varias casas de campo quedan separadas por kilómetros de cultivos. ¿Qué tipo de poblamiento forman?',
        ['Disperso', 'Concentrado en un núcleo', 'Continuo urbano'], 0,
        'Las viviendas están repartidas por el territorio y separadas unas de otras.'],
      ['El único autobús llega a las 10 y la primera clase empieza a las 9. ¿Qué cambio permitiría llegar a tiempo?',
        ['Añadir una llegada a las 8:40', 'Añadir una salida de vuelta a las 12', 'Aumentar las plazas del autobús de las 10'], 0,
        'Para asistir desde el inicio hace falta llegar antes de las 9. La capacidad del vehículo no resuelve el horario.'],
      ['Una avenida está saturada de coches con un solo ocupante. ¿Qué opción mueve a 40 personas en menos vehículos?',
        ['Un autobús con 40 viajeros', 'Veinte coches con dos personas', 'Cuarenta coches individuales'], 0,
        'Para el mismo grupo se usa un vehículo en lugar de veinte o cuarenta. Así disminuye el número de vehículos en circulación.']
    ],
    'geo-trabajo': [
      ['Un taller fabrica mesas con madera comprada. ¿En qué sector se clasifica la fabricación?',
        ['Secundario', 'Primario', 'Terciario'], 0,
        'El taller transforma madera en muebles. La transformación de materias primas pertenece al sector secundario.'],
      ['Una tienda busca dos dependientes y recibe doce candidaturas. ¿Cuántos puestos de trabajo ofrece?',
        ['2', '12', '14'], 0,
        'Las vacantes son los puestos por cubrir. Las candidaturas cuentan a quienes optan a ellos.'],
      ['Entran 1450 € al mes en casa y salen 1280 €. ¿Cuánto queda después de esos gastos?',
        ['170 €', '270 €', '2730 €'], 0,
        'Resta los gastos a los ingresos. El margen disponible es 1450 − 1280 = 170 €.'],
      ['Usarás todo el producto. Un paquete de 500 g cuesta 2 € y otro de 1 kg cuesta 3,60 €. ¿Qué opción cuesta menos por kilo?',
        ['El de 1 kg', 'El de 500 g', 'Cuestan igual por kilo'], 0,
        'Dos paquetes de 500 g suman un kilo y cuestan 4 €. El paquete grande ahorra 40 céntimos por kilo.']
    ],
    'his-antigua': [
      ['Un plano del antiguo Egipto muestra campos junto al Nilo y canales que parten del río. ¿Para qué servían los canales en los campos?',
        ['Distribuir agua de riego', 'Delimitar provincias romanas', 'Transportar agua hacia el mar exclusivamente'], 0,
        'Los canales llevaban agua del río hasta las parcelas y favorecían la agricultura.'],
      ['En la Atenas clásica los ciudadanos votaban personalmente en la asamblea. ¿Qué rasgo muestra este ejemplo?',
        ['Democracia directa', 'Monarquía hereditaria', 'Gobierno de un emperador'], 0,
        'Los ciudadanos intervenían en las decisiones sin delegar su voto en representantes. La ciudadanía entonces era restringida.'],
      ['Una vía romana une varias ciudades de Hispania. ¿Qué efecto tenía sobre el comercio?',
        ['Facilitaba el transporte de mercancías', 'Obligaba a comerciar solo por mar', 'Sustituía el uso de monedas'], 0,
        'Las calzadas conectaban mercados y permitían trasladar productos por tierra.'],
      ['Las palabras «agua» en español y «acqua» en italiano proceden de «aqua». ¿Qué legado comparten?',
        ['El latín', 'La escritura jeroglífica', 'La lengua árabe'], 0,
        'El español y el italiano son lenguas romances. Ambas evolucionaron a partir del latín.']
    ],
    'his-medieval': [
      ['Un noble recibe un feudo a cambio de fidelidad y ayuda a otro señor. ¿Qué vínculo describe el documento?',
        ['Vasallaje', 'Contrato salarial', 'Elección municipal'], 0,
        'El vínculo feudal unía a señor y vasallo mediante obligaciones recíprocas como la fidelidad y la protección.'],
      ['Un museo expone una moneda acuñada en Córdoba en el año 960 bajo un califa. ¿En qué contexto se sitúa?',
        ['Al-Ándalus', 'Hispania romana', 'España de los Austrias'], 0,
        'El Califato de Córdoba forma parte de la historia medieval de Al-Ándalus.'],
      ['Un mapa de 1300 distingue las coronas de Castilla y Aragón y el reino de Navarra. ¿Qué muestra sobre los territorios cristianos peninsulares?',
        ['Coexistían varias entidades políticas', 'Todos dependían de un solo rey', 'Los gobernaban las ciudades italianas'], 0,
        'La leyenda distingue coronas y reinos diferentes en una misma fecha.'],
      ['Un libro medieval muestra letras trazadas a mano y pequeñas pinturas en los márgenes. ¿Qué labor permitió producirlo?',
        ['La copia e iluminación de manuscritos', 'La impresión en una rotativa', 'El grabado de inscripciones en piedra'], 0,
        'Los copistas escribían a mano y los iluminadores decoraban páginas e iniciales.']
    ],
    'his-moderna': [
      ['Tras los viajes atlánticos de finales del siglo XV, el maíz llegó de América a Europa. ¿Qué cambio ilustra?',
        ['El intercambio de cultivos entre continentes', 'El inicio de la agricultura en Europa', 'La desaparición de las rutas marítimas'], 0,
        'El traslado de plantas a través del Atlántico cambió cultivos y dietas en distintos continentes.'],
      ['Un rey concentra las decisiones, dicta leyes y gobierna sin una cámara que limite su autoridad. ¿Qué modelo representa?',
        ['Monarquía absoluta', 'Monarquía parlamentaria', 'República federal'], 0,
        'El absolutismo concentra el poder en el monarca. En una monarquía parlamentaria existen límites institucionales.'],
      ['Un artista del siglo XVI estudia esculturas griegas y usa la perspectiva para dar profundidad. ¿Qué corriente encaja mejor?',
        ['Renacimiento', 'Románico', 'Impresionismo'], 0,
        'El interés por los modelos clásicos y la perspectiva son rasgos destacados del arte renacentista.'],
      ['Un manual sitúa en el siglo XVI la ruptura de varias iglesias europeas con la autoridad del papa. ¿A qué proceso se refiere?',
        ['Reforma protestante', 'Revolución industrial', 'Expansión del Imperio romano'], 0,
        'La Reforma protestante cuestionó la autoridad de Roma y dio lugar a nuevas confesiones cristianas.']
    ],
    'his-contemporanea': [
      ['Un texto francés de 1789 proclama la igualdad ante la ley. ¿Qué rasgo del Antiguo Régimen cuestiona?',
        ['Los privilegios por nacimiento', 'La libertad de expresión', 'La igualdad jurídica'], 0,
        'En la sociedad estamental existían derechos y privilegios distintos según el grupo de nacimiento.'],
      ['Un registro pasa de mostrar telares manuales en casas a máquinas en grandes fábricas. ¿Qué proceso refleja?',
        ['Industrialización', 'Feudalización', 'Expansión de la artesanía doméstica'], 0,
        'La mecanización y la concentración del trabajo en fábricas caracterizan la industrialización.'],
      ['Una constitución establece que el gobierno debe respetar derechos individuales y someterse a la ley. ¿Qué principio liberal aplica?',
        ['Limitación del poder', 'Poder ilimitado del rey', 'Privilegios legales de la nobleza'], 0,
        'El constitucionalismo liberal fija reglas y derechos que limitan la actuación de los gobernantes.'],
      ['En el siglo XIX, trabajadores se asocian para negociar juntos la duración de la jornada. ¿Qué organización crean?',
        ['Un sindicato', 'Una asociación de empresarios', 'Una sociedad de accionistas'], 0,
        'Un sindicato reúne a trabajadores para defender intereses laborales comunes.']
    ],
    'his-sigloxx': [
      ['Un diario europeo escrito en 1916 describe la escasez durante la guerra. ¿En qué conflicto mundial se sitúa?',
        ['Primera Guerra Mundial', 'Segunda Guerra Mundial', 'Guerra Fría'], 0,
        '1916 está entre 1914 y 1918, los años de la Primera Guerra Mundial.'],
      ['Un régimen prohíbe la oposición política y controla la prensa. ¿Qué rasgo identificas?',
        ['Ausencia de pluralismo político', 'Alternancia libre de gobierno', 'Independencia de los medios'], 0,
        'Prohibir la oposición impide que distintas opciones políticas compitan libremente.'],
      ['Un mapa de 1960 agrupa países en dos bloques liderados por Estados Unidos y la URSS. ¿Qué contexto representa?',
        ['Guerra Fría', 'Europa napoleónica', 'Periodo de entreguerras'], 0,
        'Tras la Segunda Guerra Mundial se consolidaron dos grandes bloques rivales liderados por esas potencias.'],
      ['En 2005, una noticia local se difunde en minutos por páginas de varios continentes. ¿Qué cambio lo facilita?',
        ['La expansión de internet', 'La aparición de la imprenta manual', 'La extensión del correo postal'], 0,
        'Las redes digitales permiten publicar y consultar información a escala mundial en muy poco tiempo.']
    ],
    'his-ciudadania': [
      ['¿Qué texto aprobado en España en 1978 recoge los derechos fundamentales y organiza los poderes del Estado?',
        ['La Constitución', 'Un estatuto municipal', 'Un reglamento escolar'], 0,
        'La Constitución de 1978 establece el marco común de derechos e instituciones del Estado español.'],
      ['En una asamblea todos pueden opinar y se respetan los turnos. ¿Qué derecho se ejerce al exponer una idea?',
        ['Libertad de expresión', 'Derecho a la intimidad', 'Derecho de propiedad'], 0,
        'Expresar una opinión es ejercer la libertad de expresión. Respetar turnos permite que otros también lo hagan.'],
      ['¿Qué institución reúne al Congreso de los Diputados y al Senado en España?',
        ['Las Cortes Generales', 'El Consejo de Ministros', 'El Tribunal Constitucional'], 0,
        'Las Cortes Generales son el parlamento estatal y están formadas por dos cámaras.'],
      ['El ayuntamiento abre una consulta vecinal sobre horarios de autobús. ¿Qué acción deja constancia de tu propuesta en esa consulta?',
        ['Presentarla por el canal habilitado', 'Comentarla en una cena', 'Leer los horarios actuales'], 0,
        'Presentar la propuesta permite que se incorpore al proceso de participación municipal.']
    ],
    'his-espana': [
      ['Un texto describe la vuelta de los Borbones al trono en 1874 con Alfonso XII. ¿Qué etapa comienza?',
        ['La Restauración', 'La Segunda República', 'La Transición'], 0,
        'La vuelta de la monarquía borbónica en 1874 da nombre a la Restauración.'],
      ['Una foto muestra la proclamación de la República en España el 14 de abril de 1931. ¿Qué etapa documenta?',
        ['Segunda República', 'Primera República', 'Restauración borbónica'], 0,
        'La fecha de 1931 permite distinguir la Segunda República de la Primera, proclamada en 1873.'],
      ['Un periódico español de 1950 pasa por censura política. ¿En qué etapa se publicó?',
        ['Franquismo', 'Segunda República', 'Transición democrática'], 0,
        '1950 está dentro de la dictadura franquista, que se prolongó hasta 1975.'],
      ['¿Qué hecho de la Transición permitió votar directamente sobre el texto constitucional?',
        ['El referéndum de 1978', 'Las elecciones generales de 1977', 'La entrada en la Comunidad Europea en 1986'], 0,
        'En el referéndum se votó el texto de la Constitución. En las elecciones de 1977 se eligieron representantes.']
    ],
    'his-andalucia': [
      ['En un plano de Itálica, cerca de Sevilla, aparecen termas y un anfiteatro. ¿Qué etapa permite estudiar este yacimiento?',
        ['La época romana', 'El periodo nazarí', 'La industrialización'], 0,
        'Itálica fue una ciudad romana. Sus termas y su anfiteatro ayudan a conocer la vida urbana de Hispania.'],
      ['Una visita se centra en los palacios nazaríes de Granada. ¿Qué conjunto monumental se está estudiando?',
        ['La Alhambra', 'La Giralda', 'La Mezquita de Córdoba'], 0,
        'Los palacios nazaríes forman parte de la Alhambra de Granada. Los otros monumentos están en Sevilla y Córdoba.'],
      ['Una familia transmite de viva voz un cante flamenco durante generaciones. ¿Qué se conserva a través de esa práctica?',
        ['Patrimonio inmaterial', 'Un yacimiento arqueológico', 'Una obra arquitectónica'], 0,
        'El cante se mantiene vivo mediante la interpretación y el aprendizaje entre personas.'],
      ['En un mosaico antiguo se descubren piezas sueltas. ¿Qué actuación conserva mejor la información original?',
        ['Documentar el estado y avisar al equipo de conservación', 'Recolocar las piezas de memoria', 'Repintar las lagunas para igualar colores'], 0,
        'Registrar la posición y el estado de las piezas permite estudiar el daño antes de intervenir.']
    ],
    'his-valores': [
      ['Un grupo propone que solo quienes tengan empleo disfruten de derechos humanos. ¿Qué principio contradice?',
        ['Universalidad', 'Antigüedad laboral', 'Representación sindical'], 0,
        'Los derechos humanos corresponden a todas las personas con independencia de su situación laboral.'],
      ['Una prueba escrita se ofrece también en letra grande a quien lo necesita. ¿Qué barrera se reduce?',
        ['La dificultad para leer el formato', 'La dificultad del contenido', 'El número de temas'], 0,
        'Cambiar el tamaño de letra facilita el acceso a las mismas preguntas y mantiene el contenido evaluado.'],
      ['Un centro quiere conocer las tradiciones de sus vecinos. ¿Qué método recoge mayor diversidad de perspectivas?',
        ['Entrevistar a personas de distintos orígenes y edades', 'Consultar solo a la junta directiva', 'Recoger una única historia familiar'], 0,
        'Combinar testimonios de grupos distintos permite conocer experiencias que una sola voz podría omitir.'],
      ['Dos grupos necesitan la misma sala a la misma hora. ¿Qué propuesta permite negociar un acuerdo?',
        ['Comparar horarios y pactar turnos', 'Reservarla siempre para el primer grupo', 'Cancelar las dos reservas sin consultar'], 0,
        'Al conocer las necesidades de ambas partes se pueden buscar franjas que sirvan a cada grupo.']
    ],
    'his-fuentes': [
      ['Investigas una huelga de 1920. ¿Qué documento es una fuente primaria de ese hecho?',
        ['Una carta de una participante escrita entonces', 'Un manual escolar de 2020', 'Un ensayo histórico reciente'], 0,
        'La carta aporta el testimonio de alguien que vivió el hecho. Conviene contrastar su perspectiva con otras fuentes.'],
      ['Una historiadora compara cartas antiguas y publica hoy un análisis de la emigración de 1900. ¿Qué es su análisis para estudiar esa emigración?',
        ['Una fuente secundaria', 'Un testimonio directo de 1900', 'Un censo original de 1900'], 0,
        'La autora interpreta materiales anteriores para explicar un proceso histórico.'],
      ['Un archivo incluye documentos de 1808, 1812 y 1789. ¿Cuál ocupa el segundo lugar de más antiguo a más reciente?',
        ['1808', '1812', '1789'], 0,
        'El orden ascendente es 1789, 1808 y 1812. El año intermedio es 1808.'],
      ['Un anuncio de 1925 dice que «todas las familias» compraban un jabón. ¿Qué fuente serviría mejor para contrastar su alcance real?',
        ['Registros de compras de los hogares', 'Otra copia del mismo anuncio', 'El dibujo del envoltorio'], 0,
        'Los registros aportan datos de consumo independientes del mensaje publicitario.']
    ],
    'his-musica-cultura': [
      ['Un barrio canta la misma canción en su fiesta anual y la enseña a sus nuevos vecinos. ¿Qué función social cumple?',
        ['Reforzar el sentido de pertenencia', 'Medir la población del barrio', 'Fijar el precio de los conciertos'], 0,
        'Compartir una canción vincula a los vecinos con una experiencia y una memoria comunes.'],
      ['Una canción de una época de emigración habla de despedidas y trabajo lejos de casa. ¿Qué permite estudiar su letra?',
        ['Cómo se expresaba la experiencia de emigrar', 'El número exacto de emigrantes', 'El salario medio de todo un país'], 0,
        'Una letra recoge emociones y puntos de vista. Para cuantificar la emigración hacen falta otras fuentes.'],
      ['Un museo guarda una guitarra y un taller enseña a tocar un estilo tradicional. ¿Qué parte del patrimonio es inmaterial?',
        ['La técnica que se transmite', 'La madera de la guitarra', 'La vitrina del museo'], 0,
        'La técnica es un saber que pasa de una persona a otra. La guitarra es un objeto material.'],
      ['Antes un grupo vendía discos en conciertos y ahora distribuye sus canciones en línea. ¿Qué cambio se puede afirmar?',
        ['Ha cambiado el canal de distribución', 'Ha cambiado el género musical', 'Ha aumentado su número de integrantes'], 0,
        'Los datos comparan cómo llega la música al público. No aportan información sobre el estilo o la formación.']
    ],
    'mat-proporciones': [
      ['Para 6 raciones usas 450 g de arroz. Si las raciones son iguales, ¿cuánto arroz lleva cada una?',
        ['75 g', '90 g', '60 g'], 0,
        'Divide la cantidad total entre el número de raciones. 450 ÷ 6 = 75 g por ración.'],
      ['Tres entradas del mismo precio cuestan 24 €. Sin descuentos, ¿cuánto cuestan cinco?',
        ['40 €', '32 €', '45 €'], 0,
        'Cada entrada cuesta 24 ÷ 3 = 8 €. Multiplica 8 por las 5 entradas.'],
      ['Un curso tiene 80 plazas y el 25 % está libre. ¿Cuántas plazas libres quedan?',
        ['20', '60', '25'], 0,
        'El 25 % es la cuarta parte. De las 80 plazas, 20 están libres y 60 ocupadas.'],
      ['Dos personas reparten 60 € en proporción a sus horas de trabajo, 2 y 3. ¿Cuánto recibe quien trabajó 3 horas?',
        ['36 €', '30 €', '40 €'], 0,
        'En total trabajaron 5 horas. Cada hora corresponde a 60 ÷ 5 = 12 € y tres horas a 36 €.']
    ],
    'mat-geometria': [
      ['Un huerto rectangular mide 8 m por 5 m. ¿Cuánta valla necesitas para rodearlo por completo?',
        ['26 m', '40 m', '13 m'], 0,
        'Suma los cuatro lados. El perímetro es 8 + 5 + 8 + 5 = 26 m. Los 40 m² miden superficie.'],
      ['Una pantalla rectangular mide 30 cm de ancho y 40 cm de alto. ¿Cuánto mide su diagonal?',
        ['50 cm', '70 cm', '35 cm'], 0,
        'Por Pitágoras, la diagonal al cuadrado es 30² + 40² = 2500. Su raíz cuadrada es 50 cm.'],
      ['Una caja rectangular mide por dentro 4 dm de largo, 3 dm de ancho y 2 dm de alto. ¿Qué volumen tiene?',
        ['24 dm³', '12 dm³', '9 dm³'], 0,
        'El área de la base es 4 × 3 = 12 dm². Multiplica por la altura de 2 dm para obtener 24 dm³.'],
      ['Un tablero de 1,8 m se corta en dos mitades iguales sin perder material. ¿Cuántos centímetros mide cada mitad?',
        ['90 cm', '9 cm', '180 cm'], 0,
        '1,8 m equivalen a 180 cm. Al dividir esa longitud en dos partes iguales quedan 90 cm por pieza.']
    ],
    'mat-funciones': [
      ['En una gráfica el eje horizontal indica horas y el vertical, kilómetros. ¿Qué significa el punto (2, 14)?',
        ['14 km en 2 horas', '2 km en 14 horas', '14 km en 16 horas'], 0,
        'La primera coordenada se lee en el eje horizontal y la segunda en el vertical.'],
      ['Una tabla relaciona horas con coste. Una hora cuesta 6 €, dos cuestan 10 € y tres cuestan 14 €. Si sigue el patrón, ¿cuánto cuestan cuatro?',
        ['18 €', '20 €', '24 €'], 0,
        'Cada hora adicional aumenta el coste en 4 €. Para cuatro horas suma 4 a los 14 € de la tercera.'],
      ['El coste de alquilar una bicicleta es C = 3 × h, con h en horas y C en euros. ¿Cuánto cuestan 5 horas?',
        ['15 €', '8 €', '12 €'], 0,
        'Sustituye h por 5. La tarifa de 3 € por hora da un total de 3 × 5 = 15 €.'],
      ['En una gráfica de distancia total recorrida, la línea permanece horizontal entre las 12 y las 13. ¿Cuánto se recorrió en ese tramo?',
        ['0 km', '1 km', '12 km'], 0,
        'Aunque pasó una hora, el valor de la distancia acumulada se mantuvo constante.']
    ],
    'mat-estadistica': [
      ['En una semana se vendieron 3, 5, 3, 6 y 3 abonos de lunes a viernes. ¿Cuál es la frecuencia del valor 3?',
        ['3 días', '5 días', '2 días'], 0,
        'Cuenta cuántas veces aparece el 3. Se repite el lunes, el miércoles y el viernes.'],
      ['Cinco pedidos tardaron 2, 3, 4, 6 y 15 días. ¿Cuál es la mediana?',
        ['4 días', '6 días', '5 días'], 0,
        'Con los cinco tiempos ordenados, el tercero ocupa el centro. Los 6 días corresponden a la media.'],
      ['En un gráfico circular la mitad representa alquiler y un cuarto representa comida. ¿Qué porcentaje queda para otros gastos?',
        ['25 %', '50 %', '75 %'], 0,
        'Del 100 % resta el 50 % de alquiler y el 25 % de comida. Queda una cuarta parte.'],
      ['Hay 3 bolas verdes y 5 blancas en una bolsa. Todas tienen la misma probabilidad de salir. ¿Qué probabilidad hay de sacar una verde?',
        ['3/8', '3/5', '5/8'], 0,
        'Hay 3 resultados favorables entre 8 bolas posibles. El denominador incluye ambos colores.']
    ],
    'mat-medida': [
      ['Una ruta mide 2,35 km. ¿Cuántos metros son?',
        ['2350 m', '235 m', '23 500 m'], 0,
        'Cada kilómetro contiene 1000 metros. Multiplica 2,35 por 1000.'],
      ['Cada baldosa mide 50 cm por 50 cm. ¿Cuántas cubren un cuadrado de 1 m de lado sin juntas ni recortes?',
        ['4', '2', '8'], 0,
        'En cada lado de 100 cm caben dos baldosas. Se necesitan dos filas de dos piezas.'],
      ['Un turno empieza a las 8:45 y termina a las 12:15 del mismo día. ¿Cuánto dura?',
        ['3 h 30 min', '4 h 30 min', '3 h 15 min'], 0,
        'De 8:45 a 11:45 van tres horas. Faltan 30 minutos hasta las 12:15.'],
      ['Cada botella contiene 1,5 litros. ¿Cuál es la mejor estimación del volumen de 19 botellas?',
        ['30 litros', '3 litros', '300 litros'], 0,
        'Redondea 19 a 20. Si 20 botellas suman 30 litros, el volumen real será algo menor.']
    ],
    'mat-finanzas': [
      ['Una factura tiene una base de 80 € y un IVA del 10 %. ¿Cuánto se paga en total si no hay más cargos?',
        ['88 €', '8 €', '90 €'], 0,
        'El impuesto es el 10 % de 80 €, es decir, 8 €. Se suma a la base para obtener 88 €.'],
      ['Una chaqueta de 60 € tiene un descuento del 20 %. ¿Cuál es el precio final?',
        ['48 €', '12 €', '40 €'], 0,
        'La rebaja es 60 × 0,20 = 12 €. Resta esos 12 € al precio inicial.'],
      ['Un ejercicio propone 500 € al 3 % anual de interés simple durante dos años. ¿Cuánto suman solo los intereses?',
        ['30 €', '15 €', '530 €'], 0,
        'Cada año se calculan 500 × 0,03 = 15 € sobre el capital inicial. En dos años se acumulan 30 € de intereses.'],
      ['Un presupuesto cobra 25 € de desplazamiento y 18 € por hora de trabajo. ¿Cuánto cuestan 3 horas con un solo desplazamiento?',
        ['79 €', '129 €', '54 €'], 0,
        'Las tres horas cuestan 54 €. Añade una sola vez los 25 € del desplazamiento.']
    ],
    'mat-problemas': [
      ['Una sala tiene 8 filas de 12 asientos. Se vendieron 70 entradas a 5 €. ¿Qué dato sobra para saber cuántos asientos quedan libres?',
        ['El precio de 5 €', 'Las 8 filas', 'Las 70 entradas'], 0,
        'La capacidad se obtiene multiplicando filas por asientos. Resta las entradas vendidas sin tener en cuenta el precio.'],
      ['Cuatro personas reparten por igual una cuenta que inicialmente era de 52 €. Descuentan un vale de 8 € del total. ¿Qué operación corresponde?',
        ['(52 − 8) ÷ 4', '52 ÷ 4 − 8', '(52 + 8) ÷ 4'], 0,
        'El vale se descuenta una sola vez de la cuenta completa. Después se divide el importe restante entre cuatro.'],
      ['Para una reunión hacen falta 38 vasos. Solo se venden en paquetes de 6. ¿Cuántos paquetes hay que comprar como mínimo?',
        ['7', '6', '8'], 0,
        'Seis paquetes dan 36 vasos y faltan dos. El séptimo permite completar la cantidad necesaria.'],
      ['Una máquina envasa 120 botellas en 3 minutos a ritmo constante. ¿Cuál es su ritmo por minuto?',
        ['40 botellas por minuto', '40 minutos por botella', '360 botellas por minuto'], 0,
        'Divide 120 botellas entre 3 minutos. La unidad del resultado expresa cuántas botellas se envasan en un minuto.']
    ],
    'mat-graficas-examen': [
      ['Una gráfica muestra los meses en el eje horizontal y el gasto en euros en el vertical. ¿Dónde lees el importe de marzo?',
        ['En la altura del punto de marzo', 'En la distancia entre febrero y marzo', 'En el número de meses dibujados'], 0,
        'Localiza marzo abajo y sigue hasta su punto. Lee el valor correspondiente en el eje vertical.'],
      ['La barra de abril marca 85 ventas y la de mayo 110. ¿Cuántas ventas más hubo en mayo?',
        ['25', '35', '195'], 0,
        'Para comparar los dos meses resta 85 a 110. La suma daría el total de ambos meses.'],
      ['La asistencia semanal fue de 40, 48, 46 y 55 personas. ¿Qué tendencia muestran los datos?',
        ['Subida global con una bajada intermedia', 'Subida continua todas las semanas', 'Descenso global de 15 personas'], 0,
        'El último valor supera al primero en 15, pero de la segunda a la tercera semana se pasa de 48 a 46.'],
      ['Una gráfica termina en junio con 90 viajes. En mayo hubo 80. ¿Qué conclusión está respaldada por esos datos?',
        ['De mayo a junio hubo 10 viajes más', 'En julio habrá 100 viajes', 'Cada mes del año subieron los viajes'], 0,
        'La gráfica permite comparar mayo y junio. El aumento de 10 viajes no garantiza la cifra de julio.']
    ],
    'mat-calculadora': [
      ['Calcula 18 − 2 × 5 respetando la prioridad de las operaciones.',
        ['8', '80', '16'], 0,
        'Primero multiplica 2 por 5. Después calcula 18 − 10 = 8.'],
      ['¿Cuánto es 12,786 redondeado a dos decimales?',
        ['12,79', '12,78', '12,80'], 0,
        'La tercera cifra decimal es 6, así que la segunda sube de 8 a 9.'],
      ['Alguien ha calculado 864 ÷ 12 = 72. ¿Qué operación inversa comprueba el resultado?',
        ['72 × 12', '72 + 12', '864 × 12'], 0,
        'Multiplica el cociente por el divisor. Si recuperas 864, la división exacta es correcta.'],
      ['Querías calcular la media de 8 y 12, pero la pantalla muestra 8 + 12 ÷ 2 = 14. ¿Qué debes introducir?',
        ['(8 + 12) ÷ 2', '8 + (12 ÷ 2)', '(8 × 12) ÷ 2'], 0,
        'Los paréntesis hacen que se sumen ambos valores antes de dividir entre dos. La media es 10.']
    ],
    'mat-razonamiento': [
      ['Un ahorro aumenta 7 € cada semana. Los saldos son 5, 12, 19 y 26 €. ¿Cuál es el siguiente?',
        ['33 €', '32 €', '52 €'], 0,
        'La regla suma siempre 7 € al saldo anterior. A 26 € le siguen 33 €.'],
      ['Todas las cajas de un lote llevan sello azul. Una caja no tiene sello azul. Si la regla se cumple sin excepciones, ¿qué deduces?',
        ['Esa caja no pertenece al lote', 'Esa caja pertenece al lote', 'Ninguna caja tiene sello'], 0,
        'Para pertenecer al lote es necesario llevar el sello. La caja observada incumple esa condición.'],
      ['Un menú permite elegir uno de 3 primeros y uno de 2 segundos. Si cualquier combinación es posible, ¿cuántos menús distintos hay?',
        ['6', '5', '9'], 0,
        'Cada uno de los tres primeros se puede combinar con dos segundos. En total hay 3 × 2 = 6 menús.'],
      ['¿Qué argumento demuestra que la suma de dos números pares siempre es par?',
        ['Ambos son múltiplos de 2 y su suma también', 'Se cumple al sumar 4 y 6', 'El resultado es mayor que cero'], 0,
        'Al sumar dos grupos formados por parejas siguen quedando parejas completas. Un solo ejemplo no demuestra la regla general.']
    ],
    'cie-metodo': [
      ['Quieres saber si una taza con tapa conserva más tiempo el calor. ¿Qué frase es una hipótesis comprobable?',
        ['Con tapa, el agua perderá menos temperatura en diez minutos', 'Las tazas bonitas son las mejores', '¿De qué color es la taza?'], 0,
        'La hipótesis anticipa un resultado que puedes contrastar midiendo la temperatura.'],
      ['Comparas el tiempo que tarda en secarse la misma cantidad de ropa al sol y a la sombra. ¿Qué factor cambias a propósito?',
        ['La exposición al sol', 'El tiempo que tarda en secarse', 'La cantidad de ropa'], 0,
        'La exposición es la variable que modificas. El tiempo de secado es el resultado que mides.'],
      ['Quieres comparar la absorción de dos tipos de papel. ¿Qué diseño permite una comparación justa?',
        ['Hojas de igual tamaño, mismo tiempo y misma cantidad de agua', 'Una hoja doble y otra sencilla con tiempos distintos', 'Una prueba en seco y otra con agua'], 0,
        'Mantener las demás condiciones iguales ayuda a atribuir la diferencia al tipo de papel.'],
      ['En tres pruebas, un termo perdió menos calor que una jarra en una hora. ¿Qué conclusión permiten los datos?',
        ['En esas pruebas el termo conservó mejor el calor', 'Todos los termos duran un día entero', 'La jarra siempre gana calor'], 0,
        'El resultado se refiere a los dos recipientes probados y al tiempo observado.']
    ],
    'cie-biologia': [
      ['En un esquema de una célula animal, ¿qué estructura regula el intercambio de sustancias con el exterior?',
        ['Membrana celular', 'Núcleo', 'Mitocondria'], 0,
        'La membrana rodea la célula y regula la entrada y salida de sustancias.'],
      ['¿Qué proceso transforma los alimentos en sustancias más sencillas que el organismo puede absorber?',
        ['Digestión', 'Circulación', 'Excreción'], 0,
        'Durante la digestión los alimentos se descomponen en sustancias que luego pueden absorberse.'],
      ['¿Qué aparato lleva el oxígeno desde los pulmones hasta los tejidos mediante la sangre?',
        ['Circulatorio', 'Digestivo', 'Locomotor'], 0,
        'El oxígeno pasa a la sangre en los pulmones y circula por los vasos hasta los tejidos.'],
      ['Un centro organiza una campaña de prevención y otra de rehabilitación. ¿Qué objetivo corresponde a la prevención?',
        ['Reducir el riesgo antes de que aparezca un problema', 'Recuperar movilidad tras una lesión', 'Registrar los gastos de un tratamiento'], 0,
        'Prevenir consiste en actuar para reducir la probabilidad de que aparezca un problema. Recuperar funciones es rehabilitar.']
    ],
    'cie-ecologia': [
      ['En una charca hay algas, ranas y luz solar. ¿Cuál es un factor abiótico?',
        ['La luz solar', 'Las algas', 'Las ranas'], 0,
        'Los factores abióticos son componentes sin vida del medio, como la luz o la temperatura.'],
      ['En la cadena hierba → conejo → zorro, ¿quién se alimenta directamente del productor?',
        ['El conejo', 'El zorro', 'La hierba'], 0,
        'La hierba produce su alimento mediante fotosíntesis. El conejo la consume y ocupa el nivel de consumidor primario.'],
      ['El agua de una laguna pasa a la atmósfera en forma de vapor. ¿Qué fase del ciclo del agua observas?',
        ['Evaporación', 'Condensación', 'Precipitación'], 0,
        'La evaporación transforma agua líquida en vapor. La condensación realiza el cambio inverso.'],
      ['Una carretera divide un bosque en dos zonas aisladas. ¿Qué efecto directo tiene sobre el hábitat?',
        ['Fragmentación', 'Reforestación', 'Aumento de la continuidad'], 0,
        'La carretera separa un espacio antes continuo y puede dificultar el desplazamiento de los animales.']
    ],
    'cie-materia': [
      ['Aparecen gotas por fuera de un vaso frío y cerrado. ¿Qué cambio ha experimentado el vapor del aire?',
        ['Condensación', 'Fusión', 'Evaporación'], 0,
        'El vapor de agua del aire se enfría junto al vaso y pasa de gas a líquido.'],
      ['En un vaso con agua y arena se distinguen los granos a simple vista. ¿Qué tipo de mezcla es?',
        ['Heterogénea', 'Homogénea', 'Una sustancia pura'], 0,
        'Los componentes se distinguen y la composición cambia de una zona a otra del vaso.'],
      ['Una molécula de agua se representa como H₂O. ¿Cuántos elementos químicos distintos contiene?',
        ['2', '3', '1'], 0,
        'Hay dos símbolos, H y O. Los tres átomos corresponden a dos elementos distintos, hidrógeno y oxígeno.'],
      ['¿Qué cambio indica la formación de una sustancia nueva?',
        ['La aparición de óxido en el hierro', 'El deshielo de un cubito', 'El corte de una hoja de papel'], 0,
        'Al oxidarse el hierro se forman óxidos. Fundir hielo o cortar papel cambia el estado o la forma.']
    ],
    'cie-fisica': [
      ['Un tren recorre 150 km en 2 horas. ¿Cuál es su velocidad media en ese trayecto?',
        ['75 km/h', '300 km/h', '152 km/h'], 0,
        'Divide la distancia recorrida entre el tiempo empleado. 150 km ÷ 2 h = 75 km/h.'],
      ['Una pelota rueda por el suelo y acaba parándose. ¿Qué fuerza del suelo se opone al movimiento?',
        ['Rozamiento', 'Peso', 'Empuje hacia delante'], 0,
        'El rozamiento con el suelo se opone al avance y contribuye a frenar la pelota.'],
      ['Una bicicleta está quieta en lo alto de una cuesta. ¿Qué energía tiene por su altura respecto al pie de la cuesta?',
        ['Potencial gravitatoria', 'Cinética', 'Sonora'], 0,
        'La energía potencial gravitatoria depende de la altura. La energía cinética depende del movimiento.'],
      ['Una lámpara de 10 W funciona durante 3 horas. ¿Qué energía consume?',
        ['30 Wh', '30 W', '13 Wh'], 0,
        'La energía se obtiene multiplicando potencia por tiempo. Los vatios hora miden energía y los vatios miden potencia.']
    ],
    'cie-tecnologia': [
      ['¿Qué componente de un ordenador es software?',
        ['El procesador de textos', 'El teclado', 'La pantalla'], 0,
        'Un procesador de textos es un programa. El teclado y la pantalla son componentes físicos.'],
      ['Una web ofrece un documento a cualquier persona con el enlace. ¿Quién podría leerlo si alguien reenvía el enlace?',
        ['También quien reciba el reenvío', 'Solo la persona que lo creó', 'Solo quien recibió el primer mensaje'], 0,
        'El permiso se concede a quien tenga el enlace. Un reenvío puede ampliar el público.'],
      ['Una hoja de cálculo tiene 12 en A1 y 8 en A2. ¿Qué fórmula suma ambas celdas y se actualiza al cambiar sus valores?',
        ['=A1+A2', '=12+8', '=A1*A2'], 0,
        'Las referencias A1 y A2 toman los valores actuales de las celdas. La suma de números fijos siempre da 20.'],
      ['Quieres saber por qué un archivo nuevo no se oye en un reproductor. ¿Qué comparación ayuda a aislar el problema?',
        ['Probar en ese reproductor un audio que ya funcionaba', 'Cambiar a la vez de archivo, equipo y programa', 'Renombrar todos los archivos de la carpeta'], 0,
        'Al mantener el equipo y el programa constantes puedes comparar qué ocurre al cambiar solo el archivo.']
    ],
    'cie-tierra': [
      ['Al caminar por la superficie de un continente, ¿sobre qué capa sólida de la Tierra estás?',
        ['Corteza', 'Manto', 'Núcleo'], 0,
        'La corteza es la capa rocosa más externa. Debajo se encuentran el manto y el núcleo.'],
      ['Una roca se ha formado al compactarse y cementarse granos de arena. ¿De qué tipo es?',
        ['Sedimentaria', 'Magmática', 'Metamórfica'], 0,
        'La arena es un sedimento. Su compactación y cementación pueden dar lugar a una arenisca.'],
      ['¿En qué capa de la atmósfera se forman la mayoría de las nubes y se produce la lluvia habitual?',
        ['Troposfera', 'Estratosfera', 'Exosfera'], 0,
        'La troposfera es la capa más cercana al suelo y contiene la mayor parte del vapor de agua atmosférico.'],
      ['Dos zonas tienen la misma probabilidad de inundación. Una concentra viviendas y la otra está deshabitada. ¿Dónde hay más personas expuestas?',
        ['En la zona habitada', 'En la zona deshabitada', 'En ambas por igual'], 0,
        'La probabilidad del fenómeno coincide, pero la exposición depende de cuántas personas se encuentren en la zona.']
    ],
    'cie-cuerpo': [
      ['¿Qué órganos filtran la sangre para formar la orina?',
        ['Riñones', 'Pulmones', 'Intestinos'], 0,
        'Los riñones eliminan de la sangre sustancias de desecho y parte del agua, que pasan a la orina.'],
      ['Oyes el timbre, reconoces el sonido y decides abrir. ¿Qué sistema procesa esa información y coordina la respuesta?',
        ['Nervioso', 'Digestivo', 'Urinario'], 0,
        'El sistema nervioso recibe señales de los sentidos, las interpreta y coordina respuestas.'],
      ['En un registro de hábitos, ¿qué dato permite estudiar si se mantiene un horario regular de sueño?',
        ['Horas de acostarse y levantarse cada día', 'Número de comidas de la semana', 'Horas de sueño de una sola noche'], 0,
        'Para valorar la regularidad hay que comparar los horarios de varios días.'],
      ['En un informe se distinguen síntomas percibidos y datos medidos. ¿Cuál es un síntoma descrito por la persona?',
        ['Sensación de cansancio', 'Estatura medida en centímetros', 'Masa registrada en una báscula'], 0,
        'El cansancio se percibe y se relata. La estatura y la masa se miden directamente con instrumentos.']
    ],
    'cie-laboratorio': [
      ['Un registro anota la temperatura del agua cada cinco minutos. ¿Qué magnitud se mide en grados Celsius?',
        ['Temperatura', 'Tiempo', 'Volumen'], 0,
        'Los grados Celsius expresan temperatura. Los minutos indican el intervalo entre mediciones.'],
      ['Una tabla da masas de 14, 17 y 15 g para las muestras A, B y C, respectivamente. ¿Qué muestra tiene mayor masa?',
        ['B', 'A', 'C'], 0,
        'Compara los tres valores en la misma unidad. El mayor es 17 g y corresponde a B.'],
      ['¿Con qué gráfico se aprecia mejor cómo cambia la temperatura hora a hora durante un día?',
        ['Gráfico de líneas con las horas en el eje horizontal', 'Gráfico circular con el nombre de cada hora', 'Plano de la sala de medición'], 0,
        'Al ordenar las horas y unir las medidas se distinguen las subidas y bajadas de temperatura.'],
      ['Dos sensores marcan 21 °C y 23 °C en el mismo sitio a la misma hora. Sin otra referencia, ¿qué se puede afirmar?',
        ['Las lecturas difieren en 2 °C', 'El primer sensor es exacto', 'La temperatura real es necesariamente 22 °C'], 0,
        'La diferencia entre las lecturas es medible. Para decidir cuál se acerca más al valor real hace falta una referencia.']
    ],
    'cie-sostenibilidad': [
      ['¿Qué instalación utiliza una fuente renovable para generar electricidad?',
        ['Un parque eólico', 'Una central de carbón', 'Una central de gas natural'], 0,
        'El parque eólico aprovecha el viento. El carbón y el gas natural son combustibles fósiles.'],
      ['Una máquina de 2 kW se usa media hora al día. ¿Cuánto consume cada día?',
        ['1 kWh', '4 kWh', '2,5 kWh'], 0,
        'Media hora son 0,5 horas. Multiplica 2 kW por 0,5 h para obtener 1 kWh.'],
      ['Una oficina usa las caras en blanco de hojas impresas como borrador. ¿Qué acción realiza?',
        ['Reutilizar', 'Reciclar la fibra', 'Fabricar papel nuevo'], 0,
        'El papel se vuelve a usar directamente sin transformarlo en materia prima.'],
      ['Una tienda cambia sus envases y quiere medir si genera menos residuos por venta. ¿Qué indicador debe comparar antes y después?',
        ['Gramos de envase desechado por venta', 'Ingresos totales del mes', 'Número de empleados por turno'], 0,
        'Dividir la masa de residuos entre las ventas permite comparar periodos con distinto número de pedidos.']
    ],
    'cie-digitalizacion': [
      ['¿Qué dato forma parte de la identidad digital visible de una persona en un foro?',
        ['Su nombre público de usuario', 'El brillo de su pantalla', 'El tamaño de su teclado'], 0,
        'El nombre de usuario identifica el perfil al que se asocian sus intervenciones en el foro.'],
      ['Quieres que solo tres compañeros lean un borrador en línea. ¿Qué permiso se ajusta al objetivo?',
        ['Lectura para esas tres cuentas', 'Edición para todo el centro', 'Lectura pública mediante enlace'], 0,
        'Indicar las cuentas limita el público y el permiso de lectura evita conceder edición innecesaria.'],
      ['Dos cuentas usan la misma contraseña. Si se conoce esa clave, ¿qué problema genera la repetición?',
        ['La clave sirve en las dos cuentas', 'La segunda cuenta cambia su clave sola', 'Cada cuenta mantiene una clave diferente'], 0,
        'Reutilizar una contraseña vincula ambos accesos. Una clave distinta por cuenta evita esa dependencia.'],
      ['Vas a publicar una cita y quieres que quien la lea pueda comprobar su contexto. ¿Qué debes incluir?',
        ['Autoría y enlace al texto original', 'Solo el número de veces que se compartió', 'Una captura sin fecha ni procedencia'], 0,
        'Identificar la fuente permite consultar el texto completo y contrastar el sentido de la cita.']
    ],
    'cie-proyecto': [
      ['Un aula necesita guardar 20 carpetas en un hueco de 80 cm. ¿Qué requisito es comprobable?',
        ['Admitir 20 carpetas y medir como máximo 80 cm de ancho', 'Quedar bonito', 'Ser el mejor mueble posible'], 0,
        'La capacidad y la anchura se pueden medir para decidir si el diseño resuelve la necesidad.'],
      ['Antes de construir una estantería, ¿qué documento permite comprobar que las piezas encajan?',
        ['Un plano con medidas', 'Una lista de colores', 'Una foto sin referencia de tamaño'], 0,
        'Las medidas del plano permiten comparar las dimensiones de las piezas y del hueco disponible.'],
      ['Un equipo monta una versión de cartón a escala real antes de fabricar el mueble definitivo. ¿Qué ha creado?',
        ['Un prototipo', 'Un presupuesto', 'Un manual de mantenimiento'], 0,
        'El modelo físico permite ensayar el tamaño y el uso antes de fabricar la versión final.'],
      ['El prototipo cabe en el hueco, pero solo admite 16 de las 20 carpetas previstas. ¿Qué prueba debe repetirse tras ajustar las baldas?',
        ['Comprobar que caben las 20 carpetas y que se mantiene el ancho máximo', 'Contar solo el número de tornillos', 'Elegir un nombre para el mueble'], 0,
        'La mejora debe resolver el fallo de capacidad sin perder el requisito de tamaño que ya se cumplía.']
    ],
    'mat-numeros': [
      ['A las 7 de la mañana hay −3 °C. La temperatura sube 8 grados. ¿Qué marca el termómetro?',
        ['−11 °C', '5 °C', '11 °C'], 1,
        'Desde −3 °C necesitas subir 3 grados para llegar a cero. Quedan 5 grados de subida, así que terminas en 5 °C.'],
      ['Has usado tres cuartos de una hora de aparcamiento. ¿Cuántos minutos has usado?',
        ['15 minutos', '40 minutos', '45 minutos'], 2,
        'Una hora son 60 minutos. Cada cuarto dura 60 ÷ 4 = 15 minutos. Tres cuartos duran 3 × 15 = 45 minutos.'],
      ['Compras 2,5 kg de manzanas a 1,80 € el kilo. ¿Cuánto pagas?',
        ['4,50 €', '3,60 €', '4,30 €'], 0,
        'Dos kilos cuestan 3,60 € y medio kilo cuesta 0,90 €. Al sumar ambas cantidades pagas 4,50 €.'],
      ['El envío cuesta 3 € por pedido. Pides dos libros de 5 € cada uno. ¿Cuánto pagas en total?',
        ['10 €', '13 €', '16 €'], 1,
        'Primero calcula el precio de los libros con 2 × 5 = 10 €. El envío se cobra una sola vez. En total son 10 + 3 = 13 €.']
    ]
  };

  function topicQuiz(topic, module, modelUnits = {}) {
    const authored = practiceQuizzes[topic.id] || modelUnits[topic.id]?.questions || [];
    if (authored.length >= 3) {
      // Distribute correct positions across the quiz. Keep each option tied
      // to its source index, and leave the lesson and its saved evidence intact.
      const rounds = authored.slice(0, 4);
      const positions = new Map();
      const fixedAnswer = rounds.every(row => Number(row[2]) === Number(rounds[0][2]));
      return rounds.map(([prompt, choices, correct, explanation], index) => {
        const ids = choices.map((_, i) => i);
        let order = ids;
        if (fixedAnswer) {
          if (!positions.get(ids.length)?.length) {
            positions.set(ids.length, shuffle(ids, `${topic.id}:positions:${index}`));
          }
          const slot = positions.get(ids.length).pop();
          order = shuffle(ids, `${topic.id}:choices:${index}`);
          const source = order.indexOf(Number(correct));
          if (source < 0) throw new Error(`Respuesta no válida en ${topic.id}, pregunta ${index + 1}`);
          [order[slot], order[source]] = [order[source], order[slot]];
        }
        return {
          prompt: String(prompt),
          choices: order.map(i => String(choices[i])),
          correct: order.indexOf(Number(correct)),
          explanation: String(explanation || topic.note || ''),
          id: `${topic.id}:authored:${index}`,
        };
      });
    }

    const peers = companions(topic, module, 3);
    const rounds = [
      {prompt: `¿Qué se trabaja en «${topic.title}»?`, field: 'detail', explanation: topic.detail},
      {prompt: `¿Qué consejo te ayuda con «${topic.title}»?`, field: 'note', explanation: topic.note},
      {prompt: `¿Qué ejemplo pertenece a «${topic.title}»?`, field: 'example', explanation: topic.example},
    ];
    return rounds.map((round, index) => {
      const source = [topic, ...peers].filter(item => String(item[round.field] || '').trim());
      const unique = source.filter((item, position) => source.findIndex(candidate => candidate[round.field] === item[round.field]) === position);
      const choices = shuffle(unique.map(item => ({text: String(item[round.field]), topicId: item.id})), `${topic.id}:${round.field}`);
      return {
        prompt: round.prompt,
        choices: choices.map(item => item.text),
        correct: choices.findIndex(item => item.topicId === topic.id),
        explanation: String(round.explanation || ''),
        id: `${topic.id}:association:${index}`,
      };
    }).filter(question => question.correct >= 0 && question.choices.length >= 3);
  }

// Las etapas siguen el relato de cada misión. El número indica la lección de apoyo (1–4).
  const activities = {
    'len-comprension': {
      missionLessons: [4, 2, 3, 2],
      pairs: [
        ["Tema", "El transporte del barrio"],
        ["Dato explícito", "«El bus sale a las ocho»"],
        ["Inferencia", "Hay paraguas mojados, quizá llovió"],
        ["Intención de persuadir", "«¡Anímate a venir!»"],
      ],
    },
    'len-resumen': {
      missionLessons: [1, 1, 2, 4],
      pairs: [
        ["Idea central", "El barrio pide más autobuses"],
        ["Detalle prescindible", "El portavoz llevaba gorra"],
        ["Paráfrasis de «acabó»", "Terminó"],
        ["Opinión que sobra", "A mí me parece genial"],
      ],
    },
    'len-gramatica': {
      missionLessons: [1, 2, 2, 1],
      pairs: [
        ["Adjetivo", "Luminoso"],
        ["Sujeto de «Llegaron dos trenes»", "Dos trenes"],
        ["Objeto directo de «Leo una novela»", "Una novela"],
        ["Nexo adversativo", "Pero"],
      ],
    },
    'len-ortografia': {
      missionLessons: [1, 2, 3, 4],
      pairs: [
        ["Aguda con tilde", "Canción"],
        ["Coma de vocativo", "Ana, ven aquí."],
        ["Del verbo haber", "Había"],
        ["Pregunta directa", "¿Cuándo sales?"],
      ],
    },
    'len-redaccion': {
      missionLessons: [1, 1, 1, 3],
      pairs: [
        ["Destinatario de una instancia", "A la dirección del centro"],
        ["Orden temporal", "A continuación"],
        ["Saludo cercano", "Hola, Dani"],
        ["Justificación", "Lo apoyo porque ahorra agua"],
      ],
    },
    'len-literatura': {
      missionLessons: [1, 4, 4, 4],
      pairs: [
        ["Diálogo teatral", "ANA.—¿Ya es tarde?"],
        ["Personificación", "La ciudad despertó"],
        ["Autor del Quijote", "Cervantes"],
        ["Narrador en primera persona", "Yo vi llegar el barco"],
      ],
    },
    'len-textos-vida': {
      missionLessons: [1, 3, 1, 3],
      pairs: [
        ["Petición formal", "Solicito un certificado"],
        ["Instrucción", "Pulse el botón verde"],
        ["Campo de domicilio", "Calle Olmo, 3"],
        ["Despedida formal", "Atentamente"],
      ],
    },
    'len-medios': {
      missionLessons: [1, 2, 2, 4],
      pairs: [
        ["Titular informativo", "Abre la biblioteca municipal"],
        ["Opinión", "Es la mejor sala del mundo"],
        ["Reclamo comercial", "Compra dos y paga uno"],
        ["Verificación", "Contrastar fecha y fuente"],
      ],
    },
    'len-argumentacion': {
      missionLessons: [1, 2, 3, 4],
      pairs: [
        ["Tesis", "Conviene ampliar el horario"],
        ["Razón a favor", "Permitiría estudiar tras trabajar"],
        ["Objeción", "Subiría el gasto de personal"],
        ["Conclusión", "Por eso propongo probar un mes"],
      ],
    },
    'len-comentario': {
      missionLessons: [1, 2, 3, 4],
      pairs: [
        ["Tema", "La soledad urbana"],
        ["Estructura", "Tres partes y un cierre"],
        ["Registro coloquial", "¡Qué pasada!"],
        ["Valoración razonada", "Convence por sus ejemplos"],
      ],
    },
    'len-presentacion': {
      missionLessons: [1, 1, 2, 4],
      pairs: [
        ["Jerarquía visual", "Destacar el título"],
        ["Revisión de tildes", "De «tambien» a «también»"],
        ["Coherencia", "Eliminar una contradicción"],
        ["Entrega", "Comprobar el archivo adjunto"],
      ],
    },
    'ing-reading': {
      missionLessons: [1, 2, 2, 4],
      pairs: [
        ["Main idea", "Asunto central"],
        ["Opening hours", "Horario de apertura"],
        ["False", "El texto lo contradice"],
        ["Inference", "Deducción a partir de pistas"],
      ],
    },
    'ing-vocabulary': {
      missionLessons: [1, 3, 2, 3],
      pairs: [
        ["Do the laundry", "Lavar la ropa"],
        ["Apply for a job", "Solicitar empleo"],
        ["Boarding pass", "Tarjeta de embarque"],
        ["Book a room", "Reservar habitación"],
      ],
    },
    'ing-grammar': {
      missionLessons: [1, 1, 1, 3],
      pairs: [
        ["Pasado de go", "Went"],
        ["Futuro con will", "I will travel."],
        ["Consejo con should", "You should rest."],
        ["Comparativo de cheap", "Cheaper"],
      ],
    },
    'ing-writing': {
      missionLessons: [3, 3, 3, 3],
      pairs: [
        ["Personal description", "I am patient and friendly."],
        ["Daily routine", "I start work at eight every day."],
        ["Email greeting", "Hi, Sam!"],
        ["Opinion", "I think the film is great."],
      ],
    },
    'ing-listening': {
      missionLessons: [1, 3, 1, 1],
      pairs: [
        ["How much?", "Precio"],
        ["Half past six", "Las seis y media"],
        ["Turn left", "Gira a la izquierda"],
        ["Night shift", "Turno de noche"],
      ],
    },
    'ing-dialogues': {
      missionLessons: [1, 2, 3, 4],
      pairs: [
        ["Can I try it on?", "Probarse una prenda"],
        ["I have a sore throat.", "Explicar un síntoma"],
        ["A return ticket, please.", "Comprar ida y vuelta"],
        ["Could you repeat that?", "Pedir una repetición"],
      ],
    },
    'ing-forms': {
      missionLessons: [2, 2, 3, 3],
      pairs: [
        ["Surname", "Apellido"],
        ["Date of birth", "Fecha de nacimiento"],
        ["Staff only", "Solo personal"],
        ["Call me back", "Devuélveme la llamada"],
      ],
    },
    'ing-connectors': {
      missionLessons: [3, 1, 1, 3],
      pairs: [
        ["Because", "Causa"],
        ["But", "Contraste"],
        ["Then", "Secuencia"],
        ["Therefore", "Consecuencia"],
      ],
    },
    'ing-exam-strategy': {
      missionLessons: [1, 2, 3, 4],
      pairs: [
        ["Skimming", "Captar la idea general"],
        ["Where?", "Buscar un lugar"],
        ["One word only", "Escribir una sola palabra"],
        ["Final check", "Revisar las respuestas"],
      ],
    },
    'geo-mapas': {
      missionLessons: [1, 4, 2, 4],
      pairs: [
        ["Este", "Derecha si el norte está arriba"],
        ["Escala 1 a 100 000", "1 cm representa 1 km"],
        ["Latitud", "Distancia angular al ecuador"],
        ["Leyenda", "Significado de los símbolos"],
      ],
    },
    'geo-relieve': {
      missionLessons: [1, 1, 2, 4],
      pairs: [
        ["Meseta", "Llanura elevada"],
        ["Clima mediterráneo", "Verano seco"],
        ["Barras de lluvia", "Precipitación mensual"],
        ["Paisaje agrario", "Campos de cultivo"],
      ],
    },
    'geo-poblacion': {
      missionLessons: [2, 3, 1, 4],
      pairs: [
        ["Saldo natural", "Nacimientos menos defunciones"],
        ["Pirámide de base ancha", "Abundancia de población infantil"],
        ["Emigrar", "Salir del lugar de origen"],
        ["Densidad de población", "Habitantes por km²"],
      ],
    },
    'geo-economia': {
      missionLessons: [1, 2, 3, 4],
      pairs: [
        ["Sector primario", "Cultivar trigo"],
        ["Sector secundario", "Fabricar harina"],
        ["Sector terciario", "Vender pan"],
        ["Ventaja de un puerto", "Acceso al transporte marítimo"],
      ],
    },
    'geo-global': {
      missionLessons: [1, 1, 3, 4],
      pairs: [
        ["Importación", "Comprar bienes del exterior"],
        ["Brecha digital", "Acceso desigual a internet"],
        ["Desigualdad de renta", "Diferencias de ingresos"],
        ["Economía circular", "Reparar y reutilizar productos"],
      ],
    },
    'geo-espana-europa': {
      missionLessons: [1, 1, 3, 1],
      pairs: [
        ["Capital de Andalucía", "Sevilla"],
        ["Cordillera", "Pirineos"],
        ["Moneda de la eurozona", "Euro"],
        ["Parlamento Europeo", "Representantes elegidos por la ciudadanía"],
      ],
    },
    'geo-medioambiente': {
      missionLessons: [2, 1, 1, 4],
      pairs: [
        ["Recurso renovable", "Viento"],
        ["Riesgo de inundación", "Construir en una zona inundable"],
        ["Calentamiento global", "Aumento de la temperatura media del planeta"],
        ["Ahorro de agua", "Riego por goteo"],
      ],
    },
    'geo-fuentes': {
      missionLessons: [1, 3, 3, 4],
      pairs: [
        ["Mapa temático", "Paro por provincias en colores"],
        ["Gráfico de líneas", "Evolución anual de las ventas"],
        ["Tabla", "Datos en filas y columnas"],
        ["Conclusión cuantificada", "De 40 a 50 hay 10 más"],
      ],
    },
    'geo-ciudad': {
      missionLessons: [3, 3, 4, 4],
      pairs: [
        ["Centro urbano", "Alta concentración de servicios"],
        ["Poblamiento disperso", "Casas aisladas en el campo"],
        ["Movilidad colectiva", "Autobús urbano"],
        ["Congestión", "Atascos frecuentes"],
      ],
    },
    'geo-trabajo': {
      missionLessons: [3, 3, 3, 4],
      pairs: [
        ["Empleo industrial", "Montaje de automóviles"],
        ["Oferta de empleo", "Vacante con requisitos"],
        ["Gasto fijo", "Alquiler mensual pactado"],
        ["Compra responsable", "Comparar duración y reparabilidad"],
      ],
    },
    'his-antigua': {
      missionLessons: [1, 2, 3, 4],
      pairs: [
        ["Egipto antiguo", "Río Nilo"],
        ["Polis griega", "Atenas"],
        ["Ciudad romana", "Foro y termas"],
        ["Herencia del latín", "Origen del castellano"],
      ],
    },
    'his-medieval': {
      missionLessons: [1, 1, 4, 4],
      pairs: [
        ["Vasallaje", "Fidelidad a un señor a cambio de protección"],
        ["Al-Ándalus", "Califato de Córdoba"],
        ["Corona de Aragón", "Expansión por el Mediterráneo"],
        ["Arte gótico", "Arco apuntado"],
      ],
    },
    'his-moderna': {
      missionLessons: [3, 1, 2, 2],
      pairs: [
        ["Viaje de Colón de 1492", "Llegada al Caribe"],
        ["Absolutismo", "Poder concentrado en el monarca"],
        ["Renacimiento", "Recuperación de modelos clásicos"],
        ["Reforma protestante", "Martín Lutero"],
      ],
    },
    'his-contemporanea': {
      missionLessons: [1, 2, 2, 4],
      pairs: [
        ["Revolución francesa", "Toma de la Bastilla"],
        ["Industrialización", "Expansión de las fábricas"],
        ["Liberalismo político", "Límite constitucional al poder"],
        ["Sindicato", "Defensa de los trabajadores"],
      ],
    },
    'his-sigloxx': {
      missionLessons: [1, 2, 3, 4],
      pairs: [
        ["Primera Guerra Mundial", "1914–1918"],
        ["Dictadura", "Supresión del pluralismo político"],
        ["Guerra Fría", "Rivalidad entre EE. UU. y la URSS"],
        ["Revolución digital", "Expansión de internet"],
      ],
    },
    'his-ciudadania': {
      missionLessons: [4, 3, 2, 4],
      pairs: [
        ["Constitución", "Norma suprema del Estado"],
        ["Libertad de expresión", "Poder manifestar opiniones"],
        ["Cortes Generales", "Congreso y Senado"],
        ["Sufragio", "Derecho al voto"],
      ],
    },
    'his-espana': {
      missionLessons: [1, 2, 3, 4],
      pairs: [
        ["Restauración borbónica", "1874"],
        ["Segunda República", "1931"],
        ["Fin de la Guerra Civil", "1939"],
        ["Referéndum constitucional de la Transición", "1978"],
      ],
    },
    'his-andalucia': {
      missionLessons: [1, 1, 2, 2],
      pairs: [
        ["Hispania romana", "Itálica"],
        ["Arte nazarí", "Alhambra"],
        ["Cultura popular andaluza", "Flamenco"],
        ["Conservación preventiva", "Control de la humedad de un archivo"],
      ],
    },
    'his-valores': {
      missionLessons: [4, 2, 4, 4],
      pairs: [
        ["Universalidad", "Derechos de todas las personas"],
        ["Accesibilidad", "Eliminar barreras"],
        ["Diversidad lingüística", "Varias lenguas en un aula"],
        ["Mediación", "Facilitar un acuerdo entre partes"],
      ],
    },
    'his-fuentes': {
      missionLessons: [1, 4, 4, 4],
      pairs: [
        ["Fuente primaria", "Diario de una testigo"],
        ["Fuente secundaria", "Manual posterior sobre la guerra"],
        ["Cronología", "Ordenar sucesos por fecha"],
        ["Contraste", "Comparar testimonios independientes"],
      ],
    },
    'his-musica-cultura': {
      missionLessons: [2, 2, 4, 4],
      pairs: [
        ["Identidad colectiva", "Himno de una comunidad"],
        ["Canción de protesta", "Letra que denuncia una injusticia"],
        ["Tradición oral", "Coplas aprendidas de los abuelos"],
        ["Cambio tecnológico", "Del vinilo a la música en línea"],
      ],
    },
    'mat-numeros': {
      missionLessons: [1, 1, 1, 1],
      pairs: [
        ["−3 + 8", "5", "Desde −3 avanzas 8 unidades y llegas a 5."],
        ["¾ de 20", "15", "Divide 20 entre 4 y toma 3 grupos de 5."],
        ["√81", "9", "9 × 9 da 81."],
        ["2 + 3 × 4", "14", "Multiplica primero 3 × 4 y suma 2."],
      ],
    },
    'mat-proporciones': {
      missionLessons: [2, 2, 3, 4],
      pairs: [
        ["Razón 6 a 4 simplificada", "3 a 2", "Divide las dos cantidades entre 2."],
        ["3 kg a 2 €/kg", "6 €", "Multiplica los 3 kg por 2 € cada kilo."],
        ["25 % de 80 €", "20 €", "Una cuarta parte de 80 € son 20 €."],
        ["1 cm a escala 1 a 1000", "10 m reales", "1000 cm equivalen a 10 metros."],
      ],
    },
    'mat-algebra': {
      missionLessons: [2, 2, 4, 2],
      pairs: [
        ["El doble de x más uno", "2x + 1", "Duplica la incógnita y después suma 1."],
        ["x + 4 = 11", "x = 7", "Resta 4 a ambos lados de la igualdad."],
        ["x + y = 9, x − y = 1", "x = 5, y = 4", "Suma ambas ecuaciones para obtener 2x = 10. Luego y = 9 − 5."],
        ["Coste de tres entradas a x euros", "3x", "Suma x + x + x."],
      ],
    },
    'mat-geometria': {
      missionLessons: [1, 1, 1, 2],
      pairs: [
        ["Área de 3 m por 4 m", "12 m²", "Multiplica las dos dimensiones del rectángulo."],
        ["Hipotenusa con catetos de 3 y 4 m", "5 m", "Los cuadrados de los catetos suman 25. Su raíz es 5."],
        ["Volumen de un cubo de 2 m de lado", "8 m³", "Multiplica 2 × 2 × 2."],
        ["1 m²", "10 000 cm²", "Un metro contiene 100 cm. Un cuadrado de un metro de lado contiene 100 × 100 cm²."],
      ],
    },
    'mat-funciones': {
      missionLessons: [3, 3, 3, 3],
      pairs: [
        ["Punto (2, 5)", "x vale 2 e y vale 5", "La primera coordenada es horizontal y la segunda vertical."],
        ["Recta horizontal", "Valor constante", "Una recta horizontal mantiene la misma altura."],
        ["y = 3x con x = 4", "y vale 12", "Sustituye x por 4 y calcula 3 × 4."],
        ["Pendiente negativa", "Al crecer x disminuye y", "La gráfica desciende al avanzar hacia la derecha."],
      ],
    },
    'mat-estadistica': {
      missionLessons: [1, 2, 2, 4],
      pairs: [
        ["Veces que aparece un valor", "Frecuencia absoluta", "Se cuenta el número de apariciones del valor."],
        ["Valor central al ordenar 3, 5 y 10", "Mediana de 5", "El valor central de los tres datos ordenados es 5."],
        ["Sectores de un círculo", "Partes de un total", "El círculo completo representa el cien por cien."],
        ["Sacar un 6 en un dado justo", "Probabilidad de 1/6", "Solo una cara de las seis tiene un 6."],
      ],
    },
    'mat-medida': {
      missionLessons: [1, 1, 1, 3],
      pairs: [
        ["2,5 km", "2500 m", "Cada kilómetro contiene 1000 metros."],
        ["3 dm³", "3 litros", "Cada decímetro cúbico equivale a un litro."],
        ["Una hora y cuarto", "75 minutos", "Suma 60 minutos y la cuarta parte de 60."],
        ["19,8 kg al kilo más cercano", "20 kg", "19,8 está más cerca de 20 que de 19."],
      ],
    },
    'mat-finanzas': {
      missionLessons: [2, 1, 4, 3],
      pairs: [
        ["IVA del 10 % sobre 80 €", "8 € de impuesto", "El impuesto es la décima parte de 80 €. Divide 80 entre 10."],
        ["80 € con un 25 % de rebaja", "60 € a pagar", "El descuento es la cuarta parte de 80 €. Resta esos 20 € al precio inicial."],
        ["3 % anual de 1000 € en un año", "30 € de interés", "Multiplica 1000 por 0,03 para calcular solo los intereses."],
        ["2 × 12 € más 5 € de envío", "29 € en total", "Multiplica 2 × 12 y suma el envío una sola vez."],
      ],
    },
    'mat-problemas': {
      missionLessons: [1, 2, 3, 4],
      pairs: [
        ["Dinero disponible", "50 € de presupuesto", "El presupuesto es el dinero del que puedes disponer."],
        ["Coste de tres menús a 9 €", "3 × 9", "Multiplica la cantidad de menús por el precio de uno."],
        ["Cambio al pagar 27 € con 50 €", "23 €", "Resta el gasto de 27 € a los 50 € entregados."],
        ["Distancia a 60 km/h en 2 h", "120 km", "Multiplica la velocidad por las dos horas de viaje."],
      ],
    },
    'mat-graficas-examen': {
      missionLessons: [1, 2, 3, 4],
      pairs: [
        ["Eje horizontal", "Eje X", "En el plano cartesiano habitual las abscisas se leen en horizontal."],
        ["De 40 a 55", "Aumento de 15", "Resta al valor final el inicial, 55 − 40."],
        ["Serie 10, 9, 8, 6", "Tendencia descendente", "Cada dato es menor que el anterior."],
        ["De 50 a 100 ventas", "Se duplicaron las ventas", "El cociente entre 100 y 50 es 2."],
      ],
    },
    'mat-calculadora': {
      missionLessons: [1, 1, 3, 1],
      pairs: [
        ["6 + 2 × 3", "12", "Primero multiplica 2 × 3 y suma 6."],
        ["(6 + 2) × 3", "24", "El paréntesis obliga a sumar 6 y 2 antes de multiplicar."],
        ["4,678 con dos decimales", "4,68", "El tercer decimal es 8. Sube una centésima."],
        ["Comprobar 72 ÷ 8 = 9", "9 × 8 = 72", "El cociente por el divisor recupera el dividendo."],
      ],
    },
    'mat-razonamiento': {
      missionLessons: [1, 2, 3, 4],
      pairs: [
        ["Sigue a 3, 6, 12, 24", "48", "Cada número se obtiene duplicando el anterior."],
        ["Único número primo par", "2", "El 2 solo tiene como divisores positivos el 1 y el 2. Cualquier otro par positivo mayor que 2 admite el 2 como divisor adicional."],
        ["Máxima suma de dos dados de seis caras", "12", "El mayor resultado por dado es 6. Suma 6 + 6."],
        ["Prueba de que 21 no es primo", "21 = 3 × 7", "Además de 1 y 21, tiene como divisores 3 y 7."],
      ],
    },
    'cie-metodo': {
      missionLessons: [1, 1, 3, 4],
      pairs: [
        ["Pregunta investigable", "¿Influye la luz en el crecimiento?"],
        ["Variable que se modifica", "Horas de luz"],
        ["Condición controlada", "Misma cantidad de agua"],
        ["Resultado observado", "El tallo creció 2 cm"],
      ],
    },
    'cie-biologia': {
      missionLessons: [1, 2, 3, 4],
      pairs: [
        ["Membrana celular", "Regula el paso de sustancias"],
        ["Digestión", "Descomposición de alimentos"],
        ["Aparato respiratorio", "Intercambio de gases"],
        ["Sistema circulatorio", "Transporte de sangre"],
      ],
    },
    'cie-ecologia': {
      missionLessons: [2, 2, 2, 4],
      pairs: [
        ["Factor abiótico", "Temperatura del agua"],
        ["Productor", "Hierba que realiza fotosíntesis"],
        ["Consumidor primario", "Conejo que come hierba"],
        ["Fragmentación de un hábitat", "Carretera que divide un bosque"],
      ],
    },
    'cie-materia': {
      missionLessons: [2, 2, 1, 4],
      pairs: [
        ["Condensación", "De gas a líquido"],
        ["Mezcla heterogénea", "Agua y arena"],
        ["Elemento químico", "Hierro"],
        ["Reacción química", "Oxidación de un clavo"],
      ],
    },
    'cie-fisica': {
      missionLessons: [1, 1, 2, 1],
      pairs: [
        ["Velocidad media", "Metros por segundo"],
        ["Fuerza", "Newton"],
        ["Energía", "Julio"],
        ["Intensidad de corriente", "Amperio"],
      ],
    },
    'cie-tecnologia': {
      missionLessons: [1, 2, 2, 2],
      pairs: [
        ["Hardware", "Teclado"],
        ["Software", "Procesador de textos"],
        ["Suma de dos celdas", "=A1+B1"],
        ["Diagnóstico de un fallo", "Probar con un cable que funciona"],
      ],
    },
    'cie-tierra': {
      missionLessons: [1, 1, 2, 4],
      pairs: [
        ["Capa sólida exterior", "Corteza terrestre"],
        ["Roca sedimentaria", "Arenisca"],
        ["Capa con fenómenos meteorológicos habituales", "Troposfera"],
        ["Riesgo sísmico elevado", "Edificios frágiles en zona de terremotos"],
      ],
    },
    'cie-cuerpo': {
      missionLessons: [1, 1, 1, 3],
      pairs: [
        ["Aparato digestivo", "Intestino delgado"],
        ["Sistema nervioso", "Cerebro"],
        ["Aparato urinario", "Riñones"],
        ["Sistema locomotor", "Huesos y músculos"],
      ],
    },
    'cie-laboratorio': {
      missionLessons: [1, 2, 3, 4],
      pairs: [
        ["Variable independiente", "Lo que se modifica"],
        ["Encabezado con unidad", "Tiempo (s)"],
        ["Gráfica de líneas", "Evolución de la temperatura"],
        ["Límite de una conclusión", "Solo se ensayó un material"],
      ],
    },
    'cie-sostenibilidad': {
      missionLessons: [1, 2, 3, 4],
      pairs: [
        ["Energía eólica", "Viento"],
        ["Consumo de 1 kW durante 2 horas", "2 kWh"],
        ["Reutilización", "Volver a llenar una botella"],
        ["Huella de carbono", "Emisiones en CO₂ equivalente"],
      ],
    },
    'cie-digitalizacion': {
      missionLessons: [3, 1, 3, 2],
      pairs: [
        ["Identidad pública", "Alias visible en el perfil"],
        ["Privacidad", "Restringir quién ve una foto"],
        ["Clave reutilizada", "Una filtración afecta a varias cuentas"],
        ["Atribución", "Indicar autor y procedencia"],
      ],
    },
    'cie-proyecto': {
      missionLessons: [1, 2, 3, 4],
      pairs: [
        ["Requisito de diseño", "Debe caber en 60 cm"],
        ["Plano", "Dibujo con medidas"],
        ["Prototipo", "Primer modelo para probar"],
        ["Evaluación", "Comparar el resultado con los requisitos"],
      ],
    },
  };

  // Keep the original topic strings used to match saved lesson answers.
  const gameTitles = new Map([
    ['ing-grammar','Gramática'],
    ['ing-listening','Inglés funcional'],
    ['ing-dialogues','Diálogos prácticos'],
    ['ing-connectors','Conectores y cohesión'],
    ['geo-poblacion','Población'],
    ['geo-economia','Actividades económicas'],
    ['geo-global','Globalización'],
    ['geo-espana-europa','España y Europa'],
    ['geo-fuentes','Fuentes geográficas'],
    ['geo-trabajo','Trabajo y economía familiar'],
    ['his-contemporanea','Edad Contemporánea'],
    ['his-ciudadania','Ciudadanía'],
    ['his-espana','Historia de España'],
    ['his-andalucia','Andalucía y patrimonio'],
    ['his-valores','Valores cívicos y éticos'],
    ['his-fuentes','Fuentes históricas'],
    ['his-musica-cultura','Música y cultura social'],
    ['mat-algebra','Álgebra'],
    ['mat-geometria','Geometría y medida'],
    ['mat-funciones','Funciones y gráficas'],
    ['mat-estadistica','Estadística y probabilidad'],
    ['mat-finanzas','Matemáticas financieras'],
    ['mat-graficas-examen','Gráficas de examen'],
    ['mat-calculadora','Cálculo y calculadora'],
    ['mat-razonamiento','Razonamiento matemático'],
    ['cie-metodo','Método científico'],
    ['cie-materia','Materia y química'],
    ['cie-fisica','Fuerzas y energía'],
    ['cie-tecnologia','Tecnología digital'],
    ['cie-laboratorio','Datos científicos'],
    ['cie-sostenibilidad','Sostenibilidad y energía'],
    ['cie-digitalizacion','Digitalización y seguridad'],
    ['cie-proyecto','Proceso tecnológico'],
    ['matematicas','Matemáticas'], ['mat-numeros','Números y operaciones'],
    ['ingles','Inglés'], ['geografia','Geografía']
  ]);
  const gameTitle = item => gameTitles.get(item.id) || item.title;

  function gameReviews(topic, module) {
    const activity = activities[topic.id];
    if (!activity) return [];
    const result = (missionFor(topic,module)?.stages || []).map((s,i)=>({
      prompt: s.context + ' ' + s.prompt, choices: s.choices, correct: s.correct,
      explanation: s.explanation, lesson: activity.missionLessons[i]-1
    }));
    const answers = activity.pairs.map(row=>row[1]);
    for (const [i,[term,answer,hint]] of activity.pairs.entries()) {
      result.push({
        prompt: gameTitle(topic) + ' · ¿Qué corresponde a «' + term + '»?',
        choices: answers, correct:i, explanation: hint || term + ' → ' + answer + '.', lesson:i
      });
    }
    return result;
  }

  function topicPairs(topic, module, seed = topic.id) {
    const activity = activities[topic.id];
    if (activity) {
      const prompts = [], matches = [];
      activity.pairs.forEach(([term,answer],i)=>{
        const pair = topic.id + ':' + i;
        prompts.push({id:pair+':term', pair, text:term, kind:'reto', lesson:i});
        matches.push({id:pair+':answer', pair, text:answer, kind:'respuesta', lesson:i});
      });
      const left = shuffle(prompts, seed+':left');
      const right = shuffle(matches, seed+':right');
      if (left.every((card,i)=>card.pair===right[i].pair)) right.push(right.shift());
      return left.flatMap((card,i)=>[card,right[i]]);
    }
    const peers = companions(topic, module, 3);
    const entries = [topic, ...peers].filter(item => item.title && item.detail);
    const cards = entries.flatMap(item => [
      {id: `${item.id}:title`, pair: item.id, text: String(item.title), kind: 'tema'},
      {id: `${item.id}:detail`, pair: item.id, text: String(item.detail), kind: 'idea'},
    ]);
    return shuffle(cards, `${topic.id}:pairs`);
  }

  function pairsScore(moves, pairCount) {
    return Math.max(40, Math.min(100, Math.round((pairCount / Math.max(pairCount, moves)) * 100)));
  }

  const topicArtNames = {
    'len-comprension':'public-biblioteca-inference.webp',
    'len-resumen':'public-museo-expositivo.webp',
    'len-gramatica':'public-archivo-sintagmas.webp',
    'len-ortografia':'public-isla-tildes.webp',
    'len-redaccion':'public-redaccion-titulares.webp',
    'len-literatura':'public-biblioteca-secreta.webp',
    'len-textos-vida':'public-central-mensajes.webp',
    'len-medios':'public-hemeroteca-fuentes.webp',
    'len-argumentacion':'public-tribunal-ambiguedad.webp',
    'len-comentario':'public-sala-comentario.webp',
    'len-presentacion':'public-museo-expositivo.webp',
    'ing-reading':'public-biblioteca-inference.webp',
    'ing-vocabulary':'public-fabrica-palabras.webp',
    'ing-grammar':'public-estudio-advanced-tenses.webp',
    'ing-writing':'public-redaccion-compuesta.webp',
    'ing-listening':'public-plaza-saludos.webp',
    'ing-dialogues':'public-plaza-saludos.webp',
    'ing-forms':'public-aeropuerto-habitos.webp',
    'ing-connectors':'public-puente-subjuntivo.webp',
    'ing-exam-strategy':'public-estudio-habitos.webp',
    'geo-mapas':'public-atlas-explorador.webp',
    'geo-relieve':'public-safari-parque.webp',
    'geo-poblacion':'public-mapa-migraciones.webp',
    'geo-economia':'public-ciudad-economica.webp',
    'geo-global':'public-atlas-explorador.webp',
    'geo-espana-europa':'public-atlas-explorador.webp',
    'geo-medioambiente':'public-bosque-vivo.webp',
    'geo-fuentes':'public-hemeroteca-fuentes.webp',
    'geo-ciudad':'public-ciudad-direcciones.webp',
    'geo-trabajo':'public-mercado-monedas.webp',
    'his-antigua':'public-museo-expositivo.webp',
    'his-medieval':'public-biblioteca-secreta.webp',
    'his-moderna':'public-cronica-pasado.webp',
    'his-contemporanea':'public-archivo-contemporaneo.webp',
    'his-sigloxx':'public-cronica-pasado.webp',
    'his-ciudadania':'public-asamblea-revoluciones.webp',
    'his-espana':'public-archivo-contemporaneo.webp',
    'his-andalucia':'public-museo-expositivo.webp',
    'his-valores':'public-asamblea-revoluciones.webp',
    'his-fuentes':'public-hemeroteca-fuentes.webp',
    'his-musica-cultura':'public-cronica-pasado.webp',
    'mat-numeros':'public-observatorio-numeros.webp',
    'mat-proporciones':'public-feria-porcentajes.webp',
    'mat-algebra':'public-camara-matrices.webp',
    'mat-geometria':'public-laboratorio-medidas.webp',
    'mat-funciones':'public-observatorio-ondas.webp',
    'mat-estadistica':'public-observatorio-decimales.webp',
    'mat-medida':'public-laboratorio-medidas.webp',
    'mat-finanzas':'public-mercado-monedas.webp',
    'mat-problemas':'public-cocina-fracciones.webp',
    'mat-graficas-examen':'public-observatorio-ondas.webp',
    'mat-calculadora':'public-observatorio-numeros.webp',
    'mat-razonamiento':'public-boveda-racionales.webp',
    'cie-metodo':'public-laboratorio-mezclas.webp',
    'cie-biologia':'public-atlas-cuerpo.webp',
    'cie-ecologia':'public-bosque-vivo.webp',
    'cie-materia':'public-laboratorio-atomo.webp',
    'cie-fisica':'public-centro-cinematica.webp',
    'cie-tecnologia':'public-taller-circuitos.webp',
    'cie-tierra':'public-atlas-explorador.webp',
    'cie-cuerpo':'public-atlas-cuerpo.webp',
    'cie-laboratorio':'public-laboratorio-mezclas.webp',
    'cie-sostenibilidad':'public-invernadero-cientifico.webp',
    'cie-digitalizacion':'public-taller-circuitos.webp',
    'cie-proyecto':'public-taller-circuitos.webp',
  };
  const fallbackArt = {
    lengua:'public-biblioteca-secreta.webp',
    ingles:'public-plaza-saludos.webp',
    geografia:'public-atlas-explorador.webp',
    historia:'public-archivo-contemporaneo.webp',
    matematicas:'public-observatorio-numeros.webp',
    ciencias:'public-laboratorio-atomo.webp',
  };

  // Las escenas de Inglés son fondos sin texto. Las piezas jugables y su
  // corrección siguen siendo HTML para funcionar con ratón, teclado y táctil.
  const englishScenes = {
    'ing-reading':{art:'eso-english-library-board-v2.webp',place:'Biblioteca',task:'Lee el texto y encuentra la pista',piece:'Fragmento',symbol:'▤',stations:['Texto','Pista','Conclusión'],kind:'desk'},
    'ing-vocabulary':{art:'eso-english-city-board-v2.webp',place:'Ciudad',task:'Elige la expresión que encaja',piece:'Expresión',symbol:'◇',stations:['Situación','Expresión','Uso'],kind:'cafe'},
    'ing-grammar':{art:'eso-english-calendar-board-v2.webp',place:'Calendario de Alex',task:'Elige la pieza que completa la idea',piece:'Ficha',symbol:'▣',stations:['Borrador','Revisión','Versión final'],kind:'desk'},
    'ing-writing':{art:'eso-english-email-board-v2.webp',place:'Correo electrónico',task:'Prepara el mensaje antes de enviarlo',piece:'Mensaje',symbol:'✉',stations:['Borrador','Mensaje','Envío'],kind:'desk'},
    'ing-listening':{art:'eso-english-cafe.webp',place:'Café de la plaza',task:'Resuelve una situación cotidiana',piece:'Respuesta',symbol:'☕',stations:['Mostrador','Conversación','Salida'],kind:'cafe'},
    'ing-dialogues':{art:'eso-english-cafe.webp',place:'Café de la plaza',task:'Encuentra la respuesta apropiada',piece:'Diálogo',symbol:'❞',stations:['Saludo','Petición','Despedida'],kind:'cafe'},
    'ing-forms':{art:'eso-english-travel.webp',place:'Mostrador de información',task:'Localiza el dato que necesitas',piece:'Dato',symbol:'▤',stations:['Horario','Formulario','Confirmación'],kind:'travel'},
    'ing-connectors':{art:'eso-english-desk.webp',place:'Mesa de redacción',task:'Conecta las ideas del mensaje',piece:'Conector',symbol:'↗',stations:['Inicio','Enlace','Cierre'],kind:'desk'},
    'ing-exam-strategy':{art:'eso-english-desk.webp',place:'Mesa de examen',task:'Selecciona la mejor estrategia',piece:'Pista',symbol:'✓',stations:['Lectura','Respuesta','Revisión'],kind:'desk'},
  };

  // A mission's answers belong to the object being used, not to a generic
  // question card. The eight earlier illustrated boards keep their own layout.
  const missionBoards = {
    'ing-listening':['dialogue','Ventanilla de información','eso-information-point-v1.webp','focus-right'],
    'ing-dialogues':['dialogue','Conversación','public-greetings-plaza-cards-v2.webp'],
    'ing-forms':['document','Formulario de viaje','eso-english-travel.webp'],
    'ing-connectors':['document','Mensaje en edición','eso-english-desk.webp'],
    'ing-exam-strategy':['archive','Hoja de examen','public-habitos-studio-panels-v2.webp'],
    'len-comprension':['document','Texto y evidencias','public-biblioteca-inference-scene.webp'],
    'len-resumen':['document','Mesa de edición','public-expositivo-magazine-board-v2.webp'],
    'len-gramatica':['document','Oración en análisis','public-archivo-sintagmas-scene.webp'],
    'len-ortografia':['document','Borrador','public-punctuation-detective-board-v2.webp'],
    'len-redaccion':['document','Solicitud','public-redaccion-compuesta-scene.webp'],
    'len-literatura':['archive','Libro abierto','public-secret-library-board-v2.webp'],
    'len-textos-vida':['document','Solicitud administrativa','public-central-mensajes.webp'],
    'len-medios':['archive','Portada del periódico','public-hemeroteca-vitrines-v2.webp'],
    'len-argumentacion':['dialogue','Mesa de debate','public-tribunal-ambiguedad-scene.webp'],
    'len-comentario':['archive','Texto comentado','public-comentario-manuscript-board-v2.webp'],
    'len-presentacion':['document','Hoja de entrega','public-interpretation-editor-slips-v2.webp'],
    'geo-mapas':['map','Mapa del refugio','public-atlas-expedition-board-v2.webp'],
    'geo-relieve':['map','Valle y montaña','eso-geo-valley-v1.webp'],
    'geo-poblacion':['dashboard','Censo del barrio','public-migraciones-map-board-v2.webp'],
    'geo-economia':['map','Mapa de los oficios','public-ciudad-economica-scene.webp'],
    'geo-global':['route','Ruta de la camiseta','public-atlas-channels-v2.webp'],
    'geo-espana-europa':['map','Mapa político','eso-spain-europe-atlas-v1.webp','focus-right'],
    'geo-medioambiente':['lab','Plan del embalse','eso-reservoir-v1.webp','focus-right'],
    'geo-fuentes':['dashboard','Informe de la comarca','public-hemeroteca-fuentes-scene.webp'],
    'geo-ciudad':['map','Plano del barrio','public-city-directions-board-v2.webp'],
    'geo-trabajo':['ledger','Presupuesto del mes','eso-math-market-checkout-v2.webp'],
    'his-antigua':['archive','Vitrina del museo','public-museo-expositivo-scene.webp'],
    'his-medieval':['map','Ciudad medieval','eso-medieval-city-v1.webp','focus-right'],
    'his-moderna':['archive','Imprenta de ideas','public-cronica-pasado-scene.webp'],
    'his-contemporanea':['route','Ciudad industrial','public-contemporaneo-archive-board-v2.webp'],
    'his-sigloxx':['route','Línea del tiempo','public-cronica-diary-board-v2.webp'],
    'his-ciudadania':['dialogue','Pleno municipal','public-asamblea-revoluciones-scene.webp'],
    'his-espana':['archive','Archivo de la Transición','public-archivo-contemporaneo-scene.webp'],
    'his-andalucia':['archive','Ficha de patrimonio','public-museo-expositivo.webp'],
    'his-valores':['dialogue','Mesa de mediación','public-asamblea-cork-board-v2.webp'],
    'his-fuentes':['document','Documento histórico','public-hemeroteca-fuentes.webp'],
    'his-musica-cultura':['archive','Fonoteca histórica','eso-history-music-v1.webp','focus-right'],
    'mat-algebra':['dashboard','Código de entrada','public-matrices-gate-board-v2.webp'],
    'mat-geometria':['map','Plano del jardín','eso-garden-plan-v1.webp','focus-right'],
    'mat-funciones':['dashboard','Tarifa y gráfica','eso-bike-rental-v1.webp','focus-right'],
    'mat-estadistica':['dashboard','Encuesta del barrio','eso-neighborhood-survey-v1.webp','focus-right'],
    'mat-medida':['route','Etiquetas de la mudanza','eso-moving-boxes-v1.webp','focus-right'],
    'mat-graficas-examen':['dashboard','Gráfica de visitantes','public-observatorio-ondas-scene.webp'],
    'mat-calculadora':['ledger','Recibo y calculadora','eso-math-invoice-desk-v2.webp'],
    'mat-razonamiento':['lab','Laboratorio lógico','eso-logic-workbench-v1.webp','focus-right'],
    'cie-metodo':['lab','Cuaderno de ensayo','public-laboratorio-stations-v2.webp'],
    'cie-biologia':['route','Ruta del oxígeno','public-atlas-anatomy-board-v2.webp'],
    'cie-ecologia':['map','Red del ecosistema','public-bosque-vivo.webp'],
    'cie-materia':['lab','Mesa de mezclas','public-laboratorio-mixtures-board-v2.webp'],
    'cie-fisica':['route','Pista de bicicleta','public-pista-movimiento-board-v2.webp'],
    'cie-tecnologia':['dashboard','Hoja de cálculo','eso-spreadsheet-v1.webp','focus-right'],
    'cie-tierra':['map','Observatorio del planeta','eso-earth-observatory-v1.webp','focus-right'],
    'cie-cuerpo':['route','Recorrido del alimento','public-nutricion-atlas-board-v2.webp'],
    'cie-laboratorio':['lab','Informe de termómetros','eso-thermometers-v1.webp','focus-right'],
    'cie-sostenibilidad':['dashboard','Consumo del centro','eso-sustainable-center-v1.webp','focus-right'],
    'cie-digitalizacion':['dashboard','Seguridad de la cuenta','eso-digital-safety-v1.webp','focus-right'],
    'cie-proyecto':['lab','Taller de prototipos','public-circuit-workbench-board-v2.webp'],
  };

  function missionBoard(topic) {
    const [kind, object, art, layout] = missionBoards[topic?.id] || [];
    return kind ? {kind, object, art, layout:layout || 'split'} : null;
  }

  function englishScene(topic) {
    return englishScenes[topic?.id] || null;
  }

  function missionFor(topic, module) {
    const catalogs = {ingles:root.EsoEnglishMissions,matematicas:root.EsoMathMissions,lengua:root.EsoLanguageMissions,geografia:root.EsoGeographyMissions,historia:root.EsoHistoryMissions,ciencias:root.EsoScienceMissions};
    return catalogs[module?.id]?.[topic?.id] || null;
  }

  function topicArt(topic, module) {
    const file = missionBoard(topic)?.art || englishScene(topic)?.art || missionFor(topic,module)?.art || topicArtNames[topic.id] || fallbackArt[module.id];
    const localPreview = root.location?.protocol === 'file:' || root.location?.pathname?.includes('/apps/e25/');
    return `${localPreview ? '../profesor/assets/games/' : '/assets/games/'}${file}`;
  }

  function topicQuest(topic, module, modelUnits = {}) {
    const mission = missionFor(topic,module);
    if (mission) return {
      mode:'story', title:mission.title, brief:mission.brief, place:mission.place, symbol:mission.symbol,
      stations:mission.stages.map((stage, id) => ({...stage, id})),
    };
    const stations = topicQuiz(topic, module, modelUnits).slice(0, 3).map((question, index) => ({
      id: index,
      prompt: question.prompt,
      answer: question.choices[question.correct],
      explanation: question.explanation,
    })).filter(station => station.answer);
    if (stations.length < 3) return null;
    const answers = stations.map(station => ({station:station.id, text:station.answer}));
    const correctTexts = new Set(answers.map(item => item.text.trim().toLocaleLowerCase()));
    const distractors = [];
    for (const question of topicQuiz(topic, module, modelUnits)) {
      for (const choice of question.choices) {
        const normalized = choice.trim().toLocaleLowerCase();
        if (normalized && !correctTexts.has(normalized) && !distractors.some(item => item.text.trim().toLocaleLowerCase() === normalized)) {
          distractors.push({station:null, text:choice});
        }
        if (distractors.length === 2) break;
      }
      if (distractors.length === 2) break;
    }
    const cards = shuffle([...answers, ...distractors].map((item, index) => ({...item, id:index})), `${topic.id}:quest`);
    return {stations, cards};
  }

  function questScore(mistakes) {
    return Math.max(0, 100 - Math.max(0, mistakes) * 20);
  }

  // Las lecciones guardan índices de respuesta. Usar el orden de autoría,
  // independiente del orden visual que se sortea para cada partida.
  function practiceForLessons(topicId) {
    return practiceQuizzes[topicId]?.map(([prompt, choices, correct, reason]) =>
      [prompt, [...choices], correct, reason]);
  }
  const api = {gameTitle, hash, gameReviews, topicQuiz, topicPairs, topicQuest, topicArt, englishScene, missionFor, missionBoard, pairsScore, questScore, practiceForLessons};
  root.EsoAdultGames = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);

if (typeof window !== 'undefined') {
  let gameSubject = null;
  const gameTitle = EsoAdultGames.gameTitle;
  let gameRun = null;
  const dockVerbs = {
    document:'Sellar el documento', map:'Marcar en el mapa', dialogue:'Enviar el mensaje',
    lab:'Activar el experimento', route:'Abrir la siguiente parada', dashboard:'Aplicar al panel',
    archive:'Archivar la prueba', ledger:'Registrar en el libro',
    'mat-numeros':'Cerrar la caja', 'mat-proporciones':'Confirmar el pedido', 'mat-finanzas':'Validar la factura',
    'mat-problemas':'Completar la receta', 'ing-reading':'Archivar la pista', 'ing-vocabulary':'Colocar la señal',
    'ing-grammar':'Fijar en el calendario', 'ing-writing':'Enviar el correo',
  };

  function missionPieces(stage, run, solved) {
    return stage.choices.map((choice, index) => {
      const wrong = run.missionTried[stage.id]?.includes(index);
      const mark = solved && index === stage.correct ? 'correct' : wrong ? 'wrong' : '';
      const glyph = mark === 'correct' ? '✓' : wrong ? '↶' : '◇';
      return `<button type="button" data-eso-piece="${index}" class="${mark}" aria-pressed="false" draggable="${!solved && !wrong}" onclick="pickMissionPiece(${index},event.detail === 0)" ondragstart="dragMissionPiece(event,${index})" ${solved || wrong ? 'disabled' : ''}><b aria-hidden="true">${glyph}</b><strong>${escapeHtml(choice)}</strong></button>`;
    }).join('');
  }

  function missionDock(key, solved, compact = false) {
    const label = dockVerbs[key] || 'Colocar en la escena';
    return solved ? '' : `<button class="eso-mission-dock" type="button" data-eso-dock aria-disabled="true" aria-label="${escapeHtml(label)}" onclick="dockMissionPiece()" ondragover="allowMissionDrop(event)" ondrop="dropMissionPiece(event)"><span aria-hidden="true">⊕</span>${compact?'':`<span>${escapeHtml(label)}</span>`}</button>`;
  }

  function missionCollection(run) {
    if (run.kind !== 'quest') return '';
    const story = run.quest.mode === 'story';
    const contents = run.quest.stations.map((stage, index) => {
      const placed = run.questPlaced[stage.id];
      const found = story ? stage.choices[placed] : run.quest.cards[placed]?.text;
      return found ? `<li><b aria-hidden="true">✓</b><span><small>${escapeHtml(stage.place || 'Estación '+(index+1))}</small><strong>${escapeHtml(found)}</strong></span></li>` : '';
    }).join('');
    return `<details class="eso-mission-collection"><summary>Piezas que has colocado</summary><ol>${contents}</ol></details>`;
  }

  window.installGamesShortcut = function () {
    const shortcuts = document.querySelector('.today-shortcuts');
    if (!shortcuts || shortcuts.querySelector('[data-games-shortcut]')) return;
    const button = document.createElement('button');
    button.className = 'today-shortcut tone-game';
    button.type = 'button';
    button.dataset.gamesShortcut = '1';
    button.onclick = () => openGames();
    button.innerHTML = '<span class="home-icon" aria-hidden="true">✦</span><span class="shortcut-arrow" aria-hidden="true">→</span><strong>Juegos</strong><span class="shortcut-description">Practica cada tema</span><span class="shortcut-art" aria-hidden="true"></span>';
    shortcuts.insertBefore(button, shortcuts.lastElementChild);
  };

  window.openGames = function (subjectId, topicId) {
    captureExamDraft();
    if (currentView === 'workspace' && state.activeTopic && Number.isInteger(state.activeLesson)) {
      if (document.getElementById('lessonAiNotes')) saveLessonNotes(state.activeTopic, state.activeLesson, false);
      if (document.getElementById('modelEvidenceAnswer')) saveModelEvidence(state.activeTopic, state.activeLesson, false);
    }
    if (subjectId && MODULES.some(module => module.id === subjectId)) gameSubject = subjectId;
    else if (gameSubject === null) gameSubject = MODULES.some(module => module.id === state.activeModule && !['exam', 'oficial'].includes(module.id)) ? state.activeModule : MODULES[0].id;
    gameRun = null;
    currentView = 'games';
    closeProfile();
    if (topicId) startGame(topicId,'quiz',true);
    else renderGames();
    renderView();
    window.scrollTo({top: 0, behavior: 'auto'});
  };

  window.filterGames = function (subjectId) {
    gameSubject = subjectId;
    gameRun = null;
    renderGames();
  };

  window.renderGames = function () {
    const root = document.getElementById('gamesView');
    if (!root) return;
    if (gameRun) return renderGameRun();
    const subjects = MODULES.filter(module => !['exam', 'oficial'].includes(module.id));
    const visible = subjects.filter(module => gameSubject === 'all' || module.id === gameSubject);
    const completed = Object.values(state.gameResults || {}).reduce((sum, results) => sum + ['quiz', 'pairs', 'quest'].filter(kind => results?.[kind]).length, 0);
    root.innerHTML = `${window.LighthouseMission?.card('adult', currentUser?.id || '') || ''}<div class="eso-games-filters" role="group" aria-label="Filtrar juegos por asignatura"><strong>Asignaturas</strong><button type="button" class="${gameSubject === 'all' ? 'active' : ''}" aria-pressed="${gameSubject === 'all'}" onclick="filterGames('all')">Todas</button>${subjects.map(module => `<button type="button" class="${gameSubject === module.id ? 'active' : ''}" aria-pressed="${gameSubject === module.id}" onclick="filterGames('${module.id}')">${escapeHtml(gameTitle(module))}</button>`).join('')}</div>
      <div class="eso-games-groups">${visible.map(module => `<section class="eso-game-subject" style="--subject-color:${moduleColor(module.id)}"><div class="eso-game-subject-head"><span class="subject-symbol" aria-hidden="true">${escapeHtml(topicVisual({}, module.id))}</span><div><h3>${escapeHtml(gameTitle(module))}</h3><small>${module.tasks.length} temas · tres juegos propios y uno externo por tema</small></div></div><div class="eso-game-cards">${module.tasks.map((topic, index) => {
        const results = state.gameResults?.[topic.id] || {};
        const scores = [results.quiz?.best, results.pairs?.best, results.quest?.best].filter(Number.isFinite);
        const action = (kind,label) => (state.gameDrafts?.[topic.id+':'+kind] ? 'Retomar · ' : '') + label;
        const external = window.EsoExternalGames?.forTopic(topic.id);
        return `<article class="eso-game-card ${module.id === 'ingles' ? 'eso-english-game-card' : ''}"><img class="game-card-art" src="${EsoAdultGames.topicArt(topic,module)}" alt="" loading="lazy" width="640" height="360"><div class="game-card-top"><span class="game-card-index">${String(index + 1).padStart(2, '0')}</span><span class="game-card-best">${scores.length ? `Mejor: ${Math.max(...scores)} %` : 'Por descubrir'}</span></div><h4>${escapeHtml(gameTitle(topic))}</h4><p>${escapeHtml(topic.detail)}</p><div class="game-card-actions"><button type="button" onclick="startGame('${topic.id}','quiz',true)">${action('quiz','Reto rápido')}</button><button type="button" onclick="startGame('${topic.id}','pairs',true)">${action('pairs','Parejas')}</button><button type="button" onclick="startGame('${topic.id}','quest',true)">${action('quest',EsoAdultGames.missionFor(topic,module) ? 'Misión del tema' : 'Mapa del tema')} ✦</button>${external ? `<a class="eso-external-game" href="${escapeHtml(external.url)}" target="_blank" rel="noopener noreferrer" aria-label="Abrir juego externo de ${escapeHtml(gameTitle(topic))} en ${escapeHtml(external.provider)}, se abre en otra pestaña">Juego externo ↗<small>${escapeHtml(external.provider)}</small></a>` : ''}</div></article>`;
      }).join('')}</div></section>`).join('')}</div><p class="eso-games-empty">${completed} juegos completados · puedes repetirlos cuando quieras.</p>`;
  };

function draftKey(run) { return run.topic.id + ':' + run.kind; }

  // Solo guardamos decisiones, nunca los textos, soluciones ni el resultado de una partida en curso.
  function checkpoint(run) {
    state.gameDrafts ??= {};
    const data = run.kind === 'quiz'
      ? {round:run.round, picks:run.picks}
      : run.kind === 'pairs'
        ? {seed:run.seed, matched:[...run.matched], moves:run.moves, first:run.first}
        : {step:run.missionStep, tried:run.missionTried, solved:Object.keys(run.questPlaced).length};
    state.gameDrafts[draftKey(run)] = {version:run.version, missed:[...run.missed], ...data};
    void saveState();
  }

  function restoreGame(run, data) {
    if (!data || data.version !== run.version || !Array.isArray(data.missed)) return;
    const valid = (i,n) => Number.isInteger(i) && i>=0 && i<n;
    if (run.kind === 'quiz') {
      const {round,picks} = data;
      if (!valid(round,run.questions.length) || !Array.isArray(picks) ||
          ![round,round+1].includes(picks.length) || !picks.every((v,i)=>valid(v,run.questions[i].choices.length))) return;
      run.round = round;
      run.picks = picks.slice();
      run.answers = picks.map((v,i)=>run.questions[i].correct===v);
      run.selected = picks[round] ?? null;
    } else if (run.kind === 'pairs') {
      const {matched,moves,first} = data;
      const ids = new Set(run.cards.map(c=>c.pair));
      if (!Array.isArray(matched) || matched.length>=ids.size || !matched.every(id=>ids.has(id)) ||
          !Number.isSafeInteger(moves) || moves<matched.length) return;
      run.matched = new Set(matched);
      run.moves = moves;
      if (valid(first,run.cards.length) && !run.matched.has(run.cards[first].pair)) run.first=first;
    } else {
      const {step,tried,solved} = data;
      const stages = run.quest.stations;
      if (!valid(step,stages.length) || ![step,step+1].includes(solved) || !tried || typeof tried!=='object') return;
      const attempts = {}, placed = {};
      let errors=0;
      for (let i=0;i<=step;i++) {
        const s = stages[i], wrong = tried[i] ?? [];
        if (!Array.isArray(wrong) || !wrong.every(v=>valid(v,s.choices.length)&&v!==s.correct)) return;
        attempts[i] = [...new Set(wrong)];
        errors += attempts[i].length;
        if (i<solved) placed[i]=s.correct;
      }
      Object.assign(run,{missionStep:step,missionTried:attempts,questPlaced:placed,questMistakes:errors});
      run.missionWrong = solved>step ? null : attempts[step].at(-1) ?? null;
      if (solved>step || run.missionWrong!==null) run.missionFeedback=missionFeedback(run,stages[step]);
    }
    run.missed = new Set(data.missed.filter(i=>valid(i,run.reviews.length)));
    run.resumed = true;
  }

  function recordGameChoice(run, index, choice) {
    const q = run.reviews[index];
    if (!q || run.missed.has(index)) return;
    // El acierto asistido tras revelar la solución no cuenta como un repaso independiente.
    if (q.correct!==choice) run.missed.add(index);
    trackQuestion(q.prompt,q.choices[q.correct],q.choices[choice]);
  }

  function missionFeedback(run,stage) {
    return run.missionWrong===null ? '¡Correcto! '+stage.explanation :
      '«'+stage.choices[run.missionWrong]+'» no encaja. '+stage.explanation+' Elige otra pieza.';
  }

  function missedQuestions(run) {
    return new Set([...run.missed].map(i=>{
      const q=run.reviews[i];
      return reviewQuestion(q.prompt,q.choices[q.correct])?.question;
    }).filter(Boolean));
  }
  window.reviewGame = function () {
    if (gameRun?.finished) startReview('',missedQuestions(gameRun));
  };

  window.startGame = function (topicId, kind = 'quiz', resume = false) {
    const topic = allTasks().find(item => item.id === topicId);
    if (!topic) return;
    const module = moduleById(topic.module);
    const mode = ['quiz', 'pairs', 'quest'].includes(kind) ? kind : 'quiz';
    const questions = mode === 'quiz' ? EsoAdultGames.topicQuiz(topic, module, MODEL_UNITS) : [];
    const draft = resume ? state.gameDrafts?.[topic.id+':'+mode] : null;
    const seed = Number.isSafeInteger(draft?.seed) ? draft.seed : Math.floor(Math.random()*1e9);
    const cards = mode === 'pairs' ? EsoAdultGames.topicPairs(topic, module, seed) : [];
    const quest = mode === 'quest' ? EsoAdultGames.topicQuest(topic, module, MODEL_UNITS) : null;
    if ((mode === 'quiz' && !questions.length) || (mode === 'pairs' && cards.length < 4) || (mode === 'quest' && !quest)) return;
    gameSubject = module.id;
    currentView = 'games';
    gameRun = {topic, module, kind: mode, questions, cards, quest, questSelected:null, questPlaced:{}, questMistakes:0, questFeedback:'Elige una pieza y colócala en su estación, o arrástrala.', missionStep:0, missionWrong:null, missionTried:{}, missionFeedback:'', round: 0, answers: [], selected: null, first: null, second: null, matched: new Set(), moves: 0, finished: false,
      seed, picks:[], missed:new Set(), version:EsoAdultGames.hash(JSON.stringify([questions,cards,quest?.stations]))};
    const reviews = EsoAdultGames.gameReviews(topic,module);
    gameRun.reviews = mode==='quiz' ? questions : mode==='pairs' ? reviews.slice(4) : reviews.slice(0,4);
    restoreGame(gameRun,draft);
    renderGames();
    renderView();
    window.scrollTo({top: 0, behavior: 'auto'});
  };

  function renderGameRun() {
    const root = document.getElementById('gamesView');
    const run = gameRun;
    if (!root || !run) return;
    const label = run.kind === 'quiz' ? 'Reto rápido' : run.kind === 'pairs' ? 'Parejas de conceptos' : run.quest?.mode === 'story' ? 'Misión del tema' : 'Mapa del tema';
    const total = run.kind === 'quiz' ? run.questions.length : run.kind === 'pairs' ? run.cards.length / 2 : run.quest.stations.length;
    const progress = run.kind === 'quiz' ? run.round + (run.selected === null ? 0 : 1) : run.kind === 'pairs' ? run.matched.size : Object.keys(run.questPlaced).length;
    const head = `<div class="eso-game-run-head"><button type="button" onclick="openGames('${run.module.id}')" aria-label="Volver a los juegos">←</button><div><h2>${escapeHtml(gameTitle(run.topic))}</h2><p>${escapeHtml(gameTitle(run.module))} · ${label}${run.resumed && !run.finished?' · Partida retomada':''}</p></div></div>`;
    if (run.finished) {
      const missed = missedQuestions(run);
      const pending = reviewQueue().due.filter(item=>missed.has(item.question)).length;
      const review = pending ? `<button class="primary" type="button" onclick="reviewGame()">Repasar ${pending} ${pending===1?'fallo':'fallos'} de la partida</button>` : '';
      const recap = run.kind==='pairs' ? '<details class="eso-mission-collection"><summary>Ver las cuatro parejas</summary><ol>'+run.cards.filter(c=>c.kind==='reto').map(c=>'<li><span><small>'+escapeHtml(c.text)+'</small><strong>'+escapeHtml(run.cards.find(other=>other.pair===c.pair && other!==c).text)+'</strong></span></li>').join('')+'</ol></details>' : missionCollection(run);
      const score = run.score;
      const detail = run.kind === 'quiz' ? `${run.answers.filter(Boolean).length} de ${total} respuestas correctas` : run.kind === 'pairs' ? `${total} parejas encontradas en ${run.moves} ${run.moves===1?'intento':'intentos'}` : `${total} ${run.quest?.mode === 'story' ? 'etapas' : 'estaciones'} completadas con ${run.questMistakes} ${run.questMistakes===1?'intento fallido':'intentos fallidos'}`;
      const saveMessage = run.saveStatus === 'saved' ? 'Tu resultado está guardado.' : run.saveStatus === 'failed' ? 'No se ha podido guardar el resultado. Sigue en esta pantalla; puedes reintentar o descargar una copia de tu progreso.' : 'Guardando tu resultado…';
      root.innerHTML = `<div class="eso-game-run">${head}<div class="eso-game-result"><span class="result-medal" aria-hidden="true">${score >= 70 ? '★' : '↻'}</span><h3>${run.kind==='quest' ? '¡Misión completada!' : score >= 70 ? '¡Buen trabajo!' : 'Sigue practicando'}</h3><p>${detail} · ${score} %.</p><p role="status">${saveMessage}</p>${recap}<div class="result-actions">${review}${run.saveStatus === 'failed' ? '<button type="button" onclick="retryGameSave()">Reintentar guardado</button><button type="button" onclick="downloadEsoProgress()">Descargar copia</button>' : ''}<button class="primary" type="button" onclick="startGame('${run.topic.id}','${run.kind}')">Jugar de nuevo</button><button type="button" onclick="openGames('${run.module.id}')">Ver más juegos</button><button type="button" onclick="openModule('${run.module.id}');openTopic('${run.topic.id}')">Estudiar el tema</button></div></div></div>`;
      return;
    }
    if (run.kind === 'quiz') {
      const question = run.questions[run.round];
      const answered = run.selected !== null;
      if (EsoAdultGames.englishScene(run.topic)) {
        renderEnglishQuiz(root, head, run, question, answered, total, progress);
        return;
      }
      root.innerHTML = `<div class="eso-game-run">${head}<div class="eso-game-progress" role="progressbar" aria-label="Rondas completadas" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${progress}"><span style="width:${progress / total * 100}%"></span></div><div class="eso-game-question"><span class="round-label">Ronda ${run.round + 1} de ${total}</span><h3>${escapeHtml(question.prompt)}</h3><div class="eso-game-options">${question.choices.map((choice, index) => `<button type="button" class="${answered && index === question.correct ? 'correct' : answered && index === run.selected ? 'wrong' : ''}" onclick="chooseGameAnswer(${index})" ${answered ? 'disabled' : ''}><b>${String.fromCharCode(65 + index)}</b><span>${escapeHtml(choice)}</span></button>`).join('')}</div><div class="eso-game-feedback ${answered && run.selected !== question.correct ? 'error' : ''}" role="status">${answered ? `<strong>${run.selected === question.correct ? '✓ Correcto' : 'Respuesta para repasar'}</strong>${escapeHtml(question.explanation)}` : 'Elige una respuesta para avanzar.'}</div></div><div class="eso-game-next">${answered ? `<button class="primary" type="button" onclick="nextGameRound()">${run.round + 1 < total ? 'Siguiente ronda' : 'Ver resultado'} →</button>` : ''}</div></div>`;
      return;
    }
    if (run.kind === 'quest') {
      if (run.quest.mode === 'story') return renderStoryMission(root, head, run, total, progress);
      renderQuestRun(root, head, run, total, progress);
      return;
    }
    renderPairs(root, head, run, total, progress);
  }

  function renderEnglishQuiz(root, head, run, question, answered, total, progress) {
    const scene = EsoAdultGames.englishScene(run.topic);
    const art = EsoAdultGames.topicArt(run.topic, run.module);
    root.innerHTML = `<div class="eso-game-run eso-english-run" data-scene="${scene.kind}">${head}
      <div class="eso-game-progress" role="progressbar" aria-label="Rondas completadas" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${progress}"><span style="width:${progress / total * 100}%"></span></div>
      <div class="eso-english-play-scene"><img class="eso-english-backdrop" src="${art}" alt="" width="1440" height="810">
        <div class="eso-english-scene-tag"><span aria-hidden="true">${escapeHtml(scene.symbol)}</span>${escapeHtml(scene.place)}</div>
        <div class="eso-game-question"><div class="eso-english-prompt"><span class="round-label">Ronda ${run.round + 1} de ${total} · ${escapeHtml(scene.task)}</span><h3>${escapeHtml(question.prompt)}</h3></div>
          <div class="eso-game-options">${question.choices.map((choice, index) => `<button type="button" class="${answered && index === question.correct ? 'correct' : answered && index === run.selected ? 'wrong' : ''}" onclick="chooseGameAnswer(${index})" ${answered ? 'disabled' : ''}><b>${escapeHtml(scene.symbol)}</b><span><small>${escapeHtml(scene.piece)} ${index + 1}</small>${escapeHtml(choice)}</span></button>`).join('')}</div>
          <div class="eso-game-feedback ${answered && run.selected !== question.correct ? 'error' : ''}" role="status">${answered ? `<strong>${run.selected === question.correct ? '✓ Correcto' : 'Respuesta para repasar'}</strong>${escapeHtml(question.explanation)}` : 'Elige la pieza que responda a la pregunta.'}</div>
        </div>
      </div><div class="eso-game-next">${answered ? `<button class="primary" type="button" onclick="nextGameRound()">${run.round + 1 < total ? 'Siguiente ronda' : 'Ver resultado'} →</button>` : ''}</div></div>`;
  }

function renderPairs(root, head, run, total, progress) {
    const scene = EsoAdultGames.englishScene(run.topic);
    const art = scene ? '<img class="eso-english-backdrop" alt="" src="'+EsoAdultGames.topicArt(run.topic, run.module)+'">' : '';
    const first = run.cards[run.first];
    const feedback = run.pairHint || (first ? 'Elige una tarjeta de la otra columna.' : 'Elige una tarjeta de cada columna.');
    root.innerHTML = `<div class="eso-game-run ${scene?'eso-english-run':''}">${head}
      <div class="eso-game-progress" role="progressbar" aria-label="Parejas encontradas" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${progress}"><span style="width:${progress / total * 100}%"></span></div>
      <section class="pair-board">${art}
        <div class="pair-title"><h3>Une las parejas</h3><span>${progress} de ${total} · ${run.moves} ${run.moves===1?'intento':'intentos'}</span></div>
        <div class="eso-game-pairs-status" role="status">${escapeHtml(feedback)}</div>
        <div class="eso-game-pairs pair-columns">
          ${run.cards.map((card,i)=>{
            const matched=run.matched.has(card.pair), selected=run.first===i;
            const label=matched ? '✓ '+([...run.matched].indexOf(card.pair)+1) : i%2 ? String((i+1)/2) : String.fromCharCode(65+i/2);
            return `<button type="button" class="${matched?'matched':selected?'revealed':run.second===i?'missed':''}"
              onclick="flipGameCard(${i})" aria-pressed="${selected}" ${matched?'disabled':''}>
              <b>${label}</b><span>${escapeHtml(card.text)}</span></button>`;
          }).join('')}
        </div>
      </section></div>`;
  }

  function renderStoryMission(root, head, run, total, progress) {
    if (['mat-numeros','mat-proporciones','mat-finanzas','mat-problemas','ing-reading','ing-vocabulary','ing-grammar','ing-writing'].includes(run.topic.id)) {
      renderIllustratedMission(root, head, run, total, progress);
      return;
    }
    const board = EsoAdultGames.missionBoard(run.topic);
    if (board) {
      renderObjectMission(root, head, run, total, progress, board);
      return;
    }
    const scene = EsoAdultGames.englishScene(run.topic) || {kind:run.module.id,place:run.quest.place || 'Misión del tema',symbol:run.quest.symbol || '✦'};
    const stage = run.quest.stations[run.missionStep];
    const solved = Number.isInteger(run.questPlaced[stage.id]);
    const art = EsoAdultGames.topicArt(run.topic, run.module);
    root.innerHTML = `<div class="eso-game-run eso-english-run eso-mission-run ${({matematicas:'eso-math-run',lengua:'eso-language-run',geografia:'eso-geo-run',historia:'eso-history-run',ciencias:'eso-science-run'})[run.module.id] || ''}" data-scene="${scene.kind}">${head}
      <div class="eso-game-progress" role="progressbar" aria-label="Etapas completadas" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${progress}"><span style="width:${progress / total * 100}%"></span></div>
      <div class="eso-mission-scene"><img class="eso-mission-backdrop" src="${art}" alt="" width="1440" height="810">
        <div class="eso-mission-layout"><div class="eso-mission-header"><span class="eso-mission-symbol" aria-hidden="true">${escapeHtml(scene.symbol)}</span><div><small>${escapeHtml(scene.place)} · misión ${run.missionStep + 1} de ${total}</small><h3>${escapeHtml(run.quest.title)}</h3><p>${escapeHtml(run.quest.brief)}</p></div></div>
          <div class="eso-mission-steps" aria-label="Etapas de la misión">${run.quest.stations.map((item,index)=>`<span class="${index === run.missionStep ? 'current' : index < run.missionStep ? 'complete' : ''}" ${index === run.missionStep ? 'aria-current="step"' : ''}><b>${index < run.missionStep ? '✓' : index + 1}</b>${escapeHtml(item.place)}</span>`).join('')}</div>
          <div class="eso-mission-panel"><span class="eso-mission-context">${escapeHtml(stage.context)}</span><h4>${escapeHtml(stage.prompt)}</h4><div class="eso-mission-choices">${missionPieces(stage,run,solved)}</div><div class="eso-mission-bottom"><p class="eso-mission-feedback ${run.missionWrong !== null && !solved ? 'error' : solved ? 'success' : ''}" role="status" aria-live="polite">${escapeHtml(run.missionFeedback || 'Toca una pieza y su destino, o arrástrala.')}</p>${solved ? `<button type="button" class="primary" onclick="nextMissionStep()">${run.missionStep + 1 < total ? 'Siguiente etapa' : 'Ver resultado'} →</button>` : missionDock(scene.kind, false)}</div></div>
        </div>
      </div>
    </div>`;
  }

  function renderObjectMission(root, head, run, total, progress, board) {
    const stage = run.quest.stations[run.missionStep];
    const solved = Number.isInteger(run.questPlaced[stage.id]);
    const art = EsoAdultGames.topicArt(run.topic, run.module);
    const stepNames = run.quest.stations.map((item, index) => `<span class="${index === run.missionStep ? 'current' : index < run.missionStep ? 'complete' : ''}" ${index === run.missionStep ? 'aria-current="step"' : ''}><b>${index < run.missionStep ? '✓' : index + 1}</b><span>${escapeHtml(item.place)}</span></span>`).join('');
    const artifact = run.quest.stations.map((item, index) => {
      const complete = Number.isInteger(run.questPlaced[item.id]);
      const current = index === run.missionStep;
      const label = complete ? item.choices[item.correct] : item.place;
      return `<span class="${complete ? 'complete' : current ? 'current' : ''}" aria-label="${escapeHtml(item.place)}: ${complete ? `completada, ${escapeHtml(label)}` : current ? 'etapa actual' : 'pendiente'}"><b aria-hidden="true">${complete ? '✓' : index + 1}</b><small title="${escapeHtml(label)}">${escapeHtml(label)}</small>${current ? missionDock(board.kind, solved, true) : ''}</span>`;
    }).join('');
    const choices = missionPieces(stage, run, solved);
    root.innerHTML = `<div class="eso-game-run eso-object-run" data-mission="${escapeHtml(run.topic.id)}" data-board="${board.kind}" data-layout="${board.layout}">${head}
      <div class="eso-game-progress" role="progressbar" aria-label="Etapas completadas" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${progress}"><span style="width:${progress / total * 100}%"></span></div>
      <div class="eso-object-steps" aria-label="Etapas de la misión">${stepNames}</div>
      <div class="eso-object-board" data-solved="${solved}"><img src="${art}" alt="" width="1440" height="810">
        <div class="eso-object-scene-title"><span aria-hidden="true">${escapeHtml(run.quest.symbol || '✦')}</span><div><small>${escapeHtml(run.quest.place)}</small><strong>${escapeHtml(run.quest.title)}</strong></div></div>
        <div class="eso-object-surface"><div class="eso-object-head"><span class="eso-object-seal" aria-hidden="true">${escapeHtml(run.quest.symbol || '✦')}</span><div><small>${escapeHtml(board.object)} · ${escapeHtml(stage.place)}</small><strong>${escapeHtml(stage.prompt)}</strong></div></div><p>${escapeHtml(stage.context)}</p><div class="eso-object-artefact" aria-label="Progreso en ${escapeHtml(board.object)}">${artifact}</div></div>
        <div class="eso-object-answers" role="group" aria-label="Piezas de ${escapeHtml(stage.place)}"><small>Elige una pieza para usarla en la escena</small>${choices}</div>
      </div>
      <div class="eso-object-feedback"><p class="eso-mission-feedback ${run.missionWrong !== null && !solved ? 'error' : solved ? 'success' : ''}" role="status" aria-live="polite">${escapeHtml(run.missionFeedback || 'Toca una pieza y su destino, o arrástrala.')}</p>${solved ? `<button type="button" class="primary" onclick="nextMissionStep()">${run.missionStep + 1 < total ? 'Siguiente etapa' : 'Ver resultado'} →</button>` : ''}</div>
    </div>`;
  }

  function renderIllustratedMission(root, head, run, total, progress) {
    const stage = run.quest.stations[run.missionStep];
    const solved = Number.isInteger(run.questPlaced[stage.id]);
    const art = EsoAdultGames.topicArt(run.topic, run.module);
    const english = run.module.id === 'ingles';
    const scene = english ? EsoAdultGames.englishScene(run.topic) : null;
    const steps = run.quest.stations.map((item, index) => `<span class="${index === run.missionStep ? 'current' : index < run.missionStep ? 'complete' : ''}" ${index === run.missionStep ? 'aria-current="step"' : ''}><b>${index < run.missionStep ? '✓' : index + 1}</b>${escapeHtml(item.place)}</span>`).join('');
    const choices = missionPieces(stage, run, solved);
    root.innerHTML = `<div class="eso-game-run eso-mission-run eso-illustrated-run ${english ? 'eso-english-run eso-english-illustrated' : 'eso-math-run eso-math-illustrated'}" data-mission="${run.topic.id}">${head}
      <div class="eso-game-progress" role="progressbar" aria-label="Etapas completadas" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${progress}"><span style="width:${progress / total * 100}%"></span></div>
      <div class="eso-math-stage-rail" aria-label="Etapas de la misión">${steps}</div>
      <div class="eso-math-board" data-stage="${run.missionStep + 1}" data-solved="${solved}">
        <img class="eso-math-backdrop" src="${art}" alt="" width="1672" height="939">
        <div class="eso-math-board-title"><span aria-hidden="true">${escapeHtml(scene?.symbol || run.quest.symbol || '✦')}</span><strong>${escapeHtml(run.quest.title)}</strong></div>
        <div class="eso-math-ticket"><small>${escapeHtml(stage.place)} · etapa ${run.missionStep + 1} de ${total}</small><p>${escapeHtml(stage.context)}</p><h3>${escapeHtml(stage.prompt)}</h3></div>
        ${missionDock(run.topic.id, solved)}
        <div class="eso-math-options" role="group" aria-label="Respuestas para ${escapeHtml(stage.place)}">${choices}</div>
      </div>
      <div class="eso-math-feedback-row"><p class="eso-mission-feedback ${run.missionWrong !== null && !solved ? 'error' : solved ? 'success' : ''}" role="status" aria-live="polite">${escapeHtml(run.missionFeedback || 'Toca una pieza y su destino, o arrástrala.')}</p>${solved ? `<button type="button" class="primary" onclick="nextMissionStep()">${run.missionStep + 1 < total ? 'Siguiente etapa' : 'Ver resultado'} →</button>` : ''}</div>
    </div>`;
  }

  function currentMission() {
    const run = gameRun;
    return run?.kind === 'quest' && run.quest.mode === 'story' && !run.finished ? run.quest.stations[run.missionStep] : null;
  }

  window.pickMissionPiece = function (index, focusDock = false) {
    const stage = currentMission();
    const dock = document.querySelector('[data-eso-dock]');
    if (!dock || !stage?.choices[index] || gameRun.missionTried[stage.id]?.includes(index)) return false;
    gameRun.missionSelected = index;
    document.querySelectorAll('[data-eso-piece]').forEach(piece => {
      piece.setAttribute('aria-pressed', String(Number(piece.dataset.esoPiece) === index));
    });
    dock.setAttribute('aria-disabled','false');
    document.querySelector('#gamesView .eso-mission-feedback').textContent = `Pieza preparada. ${dock.getAttribute('aria-label')} para comprobarla.`;
    if (focusDock) dock.focus({preventScroll:true});
    return true;
  };

  window.dragMissionPiece = function (event, index) {
    if (!pickMissionPiece(index)) return;
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('application/x-eso-mission', JSON.stringify([gameRun.topic.id,currentMission().id,index]));
  };

  window.allowMissionDrop = function (event) {
    if (!event.dataTransfer.types.includes('application/x-eso-mission')) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  };

  window.dropMissionPiece = function (event) {
    event.preventDefault();
    let item;
    try { item = JSON.parse(event.dataTransfer.getData('application/x-eso-mission')); } catch { return; }
    if (!Array.isArray(item) || item[0] !== gameRun?.topic.id || item[1] !== currentMission()?.id || !pickMissionPiece(item[2])) return;
    dockMissionPiece();
  };

  window.dockMissionPiece = function () {
    const index = gameRun?.missionSelected;
    if (!Number.isInteger(index)) return;
    const stage = currentMission();
    chooseMissionAnswer(index);
    const next = stage?.correct === index ? '#gamesView button[onclick="nextMissionStep()"]' : '#gamesView [data-eso-piece]:not(:disabled)';
    document.querySelector(next)?.focus({preventScroll:true});
  };

  window.chooseMissionAnswer = function (index) {
    const run = gameRun;
    if (!run || run.kind !== 'quest' || run.quest?.mode !== 'story' || run.finished) return;
    const stage = run.quest.stations[run.missionStep];
    if (!stage || Number.isInteger(run.questPlaced[stage.id]) || !Number.isInteger(index) || index < 0 || index >= stage.choices.length || run.missionTried[stage.id]?.includes(index)) return;
    run.missionSelected = null;
    recordGameChoice(run,stage.id,index);
    if (index !== stage.correct) {
      run.questMistakes += 1;
      (run.missionTried[stage.id] ||= []).push(index);
      run.missionWrong = index;
    } else {
      run.questPlaced[stage.id] = index;
      run.missionWrong = null;
    }
    run.missionFeedback = missionFeedback(run,stage);
    checkpoint(run);
    renderGameRun();
    document.querySelector('#gamesView [onclick="nextMissionStep()"],#gamesView [data-eso-piece]:not(:disabled)')?.focus({preventScroll:true});
  };

  window.nextMissionStep = function () {
    const run = gameRun;
    if (!run || run.kind !== 'quest' || run.quest?.mode !== 'story' || run.finished) return;
    const stage = run.quest.stations[run.missionStep];
    if (!stage || !Number.isInteger(run.questPlaced[stage.id])) return;
    if (run.missionStep + 1 >= run.quest.stations.length) return finishGame(EsoAdultGames.questScore(run.questMistakes));
    run.missionStep += 1;
    run.missionWrong = null;
    run.missionFeedback = '';
    checkpoint(run);
    renderGameRun();
    document.querySelector('#gamesView [data-eso-piece]')?.focus({preventScroll:true});
  };

  function renderQuestRun(root, head, run, total, progress) {
    const art = EsoAdultGames.topicArt(run.topic, run.module);
    const english = EsoAdultGames.englishScene(run.topic);
    const placed = new Set(Object.values(run.questPlaced));
    const currentStation = run.quest.stations.findIndex(station => !Number.isInteger(run.questPlaced[station.id]));
    root.innerHTML = `<div class="eso-game-run eso-quest-run ${english ? 'eso-english-run eso-english-quest-run' : ''}" ${english ? `data-scene="${english.kind}"` : ''} style="--quest-tone:${moduleColor(run.module.id)}">${head}
      <div class="eso-game-progress" role="progressbar" aria-label="Estaciones completadas" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${progress}"><span style="width:${progress / total * 100}%"></span></div>
      <div class="eso-quest-board ${english ? 'eso-english-quest-board' : ''}">
        <img class="eso-quest-backdrop" src="${art}" alt="" width="1200" height="675">
        <div class="eso-quest-content"><div class="eso-quest-intro"><span>${english ? escapeHtml(english.place) : '✦ MISIÓN DEL TEMA'}</span><strong>${english ? escapeHtml(english.task) : `Completa el mapa de ${escapeHtml(run.topic.title)}`}</strong><small>${progress} de ${total} estaciones · ${run.questMistakes} fallos</small></div>
          <div class="eso-quest-stations">${run.quest.stations.map((station, index) => {
            const cardIndex = run.questPlaced[station.id];
            const complete = Number.isInteger(cardIndex);
            return `<button type="button" class="eso-quest-station ${complete ? 'complete' : ''} ${currentStation === index ? 'current' : ''} ${run.questErrorStation === index ? 'wrong' : ''}" onclick="placeQuestCard(${index})" ondragover="event.preventDefault()" ondrop="dropQuestCard(event,${index})" ${complete ? 'disabled' : ''} ${currentStation === index ? 'aria-current="step"' : ''}><span class="eso-quest-station-number">${String(index + 1).padStart(2, '0')}</span><span class="eso-quest-station-content">${english ? `<span class="eso-english-station-place">${escapeHtml(english.stations[index])}</span>` : ''}<strong>${escapeHtml(station.prompt)}</strong><small>${complete ? escapeHtml(run.quest.cards[cardIndex].text) : 'Toca aquí después de elegir una pieza'}</small></span><span class="eso-quest-station-state" aria-hidden="true">${complete ? '✓' : '＋'}</span></button>`;
          }).join('')}</div></div>
      </div>
      <div class="eso-quest-bank"><div class="eso-quest-bank-head"><strong>Piezas de respuesta</strong><span>Selecciona una y toca su estación, o arrástrala.</span></div><div class="eso-quest-pieces">${run.quest.cards.map((card, index) => placed.has(index) ? '' : `<button type="button" draggable="true" class="eso-quest-piece ${run.questSelected === index ? 'selected' : ''}" aria-pressed="${run.questSelected === index}" onclick="selectQuestCard(${index})" ondragstart="dragQuestCard(event,${index})"><span aria-hidden="true">✦</span>${escapeHtml(card.text)}</button>`).join('')}</div></div>
      <p class="eso-quest-feedback ${run.questErrorStation !== null ? 'error' : ''}" role="status" aria-live="polite">${escapeHtml(run.questFeedback)}</p>
    </div>`;
  }

  window.selectQuestCard = function (index) {
    const run = gameRun;
    if (!run || run.kind !== 'quest' || run.finished || !run.quest.cards[index] || Object.values(run.questPlaced).includes(index)) return;
    run.questSelected = run.questSelected === index ? null : index;
    run.questErrorStation = null;
    run.questFeedback = run.questSelected === null ? 'Selecciona otra pieza para continuar.' : 'Ahora toca la estación a la que corresponde la pieza.';
    renderGameRun();
  };

  window.dragQuestCard = function (event, index) {
    if (!gameRun || gameRun.kind !== 'quest' || gameRun.finished) return;
    event.dataTransfer.setData('text/plain', String(index));
    event.dataTransfer.effectAllowed = 'move';
  };

  window.dropQuestCard = function (event, stationIndex) {
    event.preventDefault();
    const value = event.dataTransfer.getData('text/plain');
    if (!/^\d+$/.test(value)) return;
    const index = Number(value);
    if (Number.isInteger(index)) placeQuestCard(stationIndex, index);
  };

  window.placeQuestCard = function (stationIndex, droppedCardIndex) {
    const run = gameRun;
    if (!run || run.kind !== 'quest' || run.finished || !run.quest.stations[stationIndex] || Number.isInteger(run.questPlaced[stationIndex])) return;
    const cardIndex = Number.isInteger(droppedCardIndex) ? droppedCardIndex : run.questSelected;
    if (!Number.isInteger(cardIndex) || !run.quest.cards[cardIndex] || Object.values(run.questPlaced).includes(cardIndex)) {
      run.questFeedback = 'Elige primero una pieza de respuesta.';
      renderGameRun();
      return;
    }
    const station = run.quest.stations[stationIndex];
    if (run.quest.cards[cardIndex].station !== station.id) {
      run.questMistakes += 1;
      run.questErrorStation = stationIndex;
      run.questFeedback = 'Esa pieza no corresponde a esta estación. Prueba en otra o elige otra respuesta.';
      renderGameRun();
      return;
    }
    run.questPlaced[stationIndex] = cardIndex;
    run.questSelected = null;
    run.questErrorStation = null;
    run.questFeedback = `¡Bien colocado! ${station.explanation || 'Has relacionado la idea con su lugar en el mapa.'}`;
    if (Object.keys(run.questPlaced).length === run.quest.stations.length) finishGame(EsoAdultGames.questScore(run.questMistakes));
    else renderGameRun();
  };

  window.chooseGameAnswer = function (index) {
    const run = gameRun;
    if (!run || run.finished || run.kind !== 'quiz' || run.selected !== null) return;
    const question = run.questions[run.round];
    if (!Number.isInteger(index) || index < 0 || index >= question.choices.length) return;
    run.selected = index;
    run.answers.push(index === question.correct);
    run.picks.push(index);
    recordGameChoice(run,run.round,index);
    checkpoint(run);
    renderGameRun();
    document.querySelector('#gamesView .eso-game-next button')?.focus({preventScroll:true});
  };

  window.nextGameRound = function () {
    const run = gameRun;
    if (!run || run.finished || run.kind!=='quiz' || run.selected === null) return;
    if (run.round + 1 >= run.questions.length) return finishGame(Math.round(run.answers.filter(Boolean).length / run.questions.length * 100));
    run.round += 1;
    run.selected = null;
    checkpoint(run);
    renderGameRun();
    document.querySelector('#gamesView .eso-game-options button')?.focus({preventScroll:true});
  };

window.flipGameCard = function (index) {
    const run = gameRun;
    if (!run || run.kind!=='pairs' || run.finished || !Number.isInteger(index)) return;
    const card = run.cards[index], first = run.cards[run.first];
    if (!card || run.matched.has(card.pair)) return;
    run.second = null;
    run.pairHint = '';
    if (!first || first.kind===card.kind) {
      run.first = run.first===index ? null : index;
    } else {
      const term = first.kind==='reto' ? first : card;
      const answer = term===first ? card : first;
      run.moves++;
      recordGameChoice(run,term.lesson,answer.lesson);
      if (first.pair===card.pair) {
        run.matched.add(card.pair);
        run.first = null;
        run.pairHint = '✓ '+(run.reviews[term.lesson]?.explanation || term.text+' → '+answer.text+'.');
        if (run.matched.size===run.cards.length/2) return finishGame(EsoAdultGames.pairsScore(run.moves,run.matched.size));
      } else {
        const partner = run.cards.find(c=>c.kind===term.kind && c.pair===answer.pair);
        run.pairHint = '«'+answer.text+'» corresponde a «'+partner.text+'». Busca la respuesta de «'+term.text+'».';
        const clue = run.reviews[term.lesson]?.explanation;
        if (clue && !clue.includes(' → ')) run.pairHint = '«'+answer.text+'» no encaja. '+clue;
        run.first = run.cards.indexOf(term);
        run.second = run.cards.indexOf(answer);
      }
    }
    checkpoint(run);
    renderGameRun();
    const nodes = [...document.querySelectorAll('#gamesView .pair-columns button')];
    const target = run.first===null ? nodes.find(b=>!b.disabled) : nodes.find((b,i)=>!b.disabled && i%2!==run.first%2);
    target?.focus({preventScroll:true});
  };

  function finishGame(score) {
    const run = gameRun;
    if (!run || run.finished) return;
    run.finished = true;
    if (state.gameDrafts) delete state.gameDrafts[draftKey(run)];
    run.score = score;
    run.saveStatus = 'pending';
    state.gameResults = state.gameResults && typeof state.gameResults === 'object' ? state.gameResults : {};
    const topicResults = state.gameResults[run.topic.id] || {};
    const previous = topicResults[run.kind];
    topicResults[run.kind] = {best: Math.max(score, Number(previous?.best || 0)), last: score, completedAt: new Date().toISOString()};
    state.gameResults[run.topic.id] = topicResults;
    recordStudyActivity();
    run.rewardPending = score >= 70 && Number(previous?.best || 0) < 70;
    void persistGameResult(run);
    renderShell();
    renderGameRun();
  }
  async function persistGameResult(run) {
    const saved = await saveState();
    run.saveStatus = saved ? 'saved' : 'failed';
    if (saved && run.rewardPending) {
      run.rewardPending = false;
      void grantGamificationReward('EXERCISE_SET_COMPLETED', `game:${run.kind}:${run.topic.id}`, {topic_id: run.topic.id, module_id: run.module.id, score:run.score});
    }
    if (gameRun === run) renderGameRun();
  }
  window.retryGameSave = function () {
    const run = gameRun;
    if (!run?.finished || run.saveStatus !== 'failed') return;
    run.saveStatus = 'pending';
    renderGameRun();
    void persistGameResult(run);
  };
}
