import { NounEntry } from '../../../types/game';
import { buildNouns, NounTuple } from '../vocabPackBuilders';

/**
 * World 4 Nouns (Lv.97–128): Travel, City, Transit, Weather, Work/School & Core Glue.
 * Every abstract/intangible noun carries category 'object' + 'abstract' tag for frame safety.
 */
const W04_NOUN_ROWS: NounTuple[] = [
  // Shift 97: City Streets & Transit (11 nouns)
  ['w04_n_bulevar', 'bulevar', 'bulevares', 'm', 'boulevard', 'boulevards', 'place', ['place'], 'travel', 4, 97],
  ['w04_n_calzada', 'calzada', 'calzadas', 'f', 'roadway', 'roadways', 'place', ['place'], 'travel', 4, 97],
  ['w04_n_glorieta', 'glorieta', 'glorietas', 'f', 'traffic circle', 'traffic circles', 'place', ['place'], 'travel', 4, 97],
  ['w04_n_carretera', 'carretera', 'carreteras', 'f', 'highway', 'highways', 'place', ['place'], 'travel', 4, 97],
  ['w04_n_autopista', 'autopista', 'autopistas', 'f', 'expressway', 'expressways', 'place', ['place'], 'travel', 4, 97],
  ['w04_n_tranvia', 'tranvía', 'tranvías', 'm', 'tram', 'trams', 'object', ['physical', 'transport'], 'travel', 4, 97],
  ['w04_n_taxi', 'taxi', 'taxis', 'm', 'taxi', 'taxis', 'object', ['physical', 'transport'], 'travel', 4, 97],
  ['w04_n_moto', 'moto', 'motos', 'f', 'motorcycle', 'motorcycles', 'object', ['physical', 'transport'], 'travel', 4, 97],
  ['w04_n_camion', 'camión', 'camiones', 'm', 'truck', 'trucks', 'object', ['physical', 'transport'], 'travel', 4, 97],
  ['w04_n_pasajero', 'pasajero', 'pasajeros', 'm', 'passenger', 'passengers', 'person', [], 'travel', 4, 97],
  ['w04_n_peaton', 'peatón', 'peatones', 'm', 'pedestrian', 'pedestrians', 'person', [], 'travel', 4, 97],

  // Shift 98: Airports, Stations & Boarding (11 nouns)
  ['w04_n_vuelo', 'vuelo', 'vuelos', 'm', 'flight', 'flights', 'object', ['abstract', 'transport'], 'travel', 4, 98],
  ['w04_n_anden', 'andén', 'andenes', 'm', 'train platform', 'train platforms', 'place', ['place', 'transport'], 'travel', 4, 98],
  ['w04_n_asiento', 'asiento', 'asientos', 'm', 'seat', 'seats', 'object', ['physical', 'transport'], 'travel', 4, 98],
  ['w04_n_equipaje', 'equipaje', 'equipajes', 'm', 'luggage', 'pieces of luggage', 'object', ['physical', 'transport'], 'travel', 4, 98],
  ['w04_n_maletin', 'maletín', 'maletines', 'm', 'briefcase / carry-on', 'briefcases', 'object', ['physical', 'transport'], 'travel', 4, 98],
  ['w04_n_aduana', 'aduana', 'aduanas', 'f', 'customs', 'customs offices', 'place', ['place', 'transport'], 'travel', 4, 98],
  ['w04_n_frontera', 'frontera', 'fronteras', 'f', 'border', 'borders', 'place', ['place'], 'travel', 4, 98],
  ['w04_n_retraso', 'retraso', 'retrasos', 'm', 'delay', 'delays', 'object', ['abstract', 'transport'], 'travel', 4, 98],
  ['w04_n_salida', 'salida', 'salidas', 'f', 'departure / exit', 'departures / exits', 'object', ['abstract', 'transport'], 'travel', 4, 98],
  ['w04_n_llegada', 'llegada', 'llegadas', 'f', 'arrival', 'arrivals', 'object', ['abstract', 'transport'], 'travel', 4, 98],
  ['w04_n_escala', 'escala', 'escalas', 'f', 'layover', 'layovers', 'object', ['abstract', 'transport'], 'travel', 4, 98],

  // Shift 100: Hotels, Lodging & Reservations (11 nouns)
  ['w04_n_alojamiento', 'alojamiento', 'alojamientos', 'm', 'lodging', 'lodgings', 'object', ['abstract'], 'travel', 4, 100],
  ['w04_n_reserva', 'reserva', 'reservas', 'f', 'reservation', 'reservations', 'object', ['abstract'], 'travel', 4, 100],
  ['w04_n_recepcion', 'recepción', 'recepciones', 'f', 'front desk', 'front desks', 'place', ['place'], 'travel', 4, 100],
  ['w04_n_habitacion', 'habitación', 'habitaciones', 'f', 'hotel room', 'hotel rooms', 'place', ['place'], 'travel', 4, 100],
  ['w04_n_vestibulo', 'vestíbulo', 'vestíbulos', 'm', 'lobby / foyer', 'lobbies', 'place', ['place'], 'travel', 4, 100],
  ['w04_n_hostal', 'hostal', 'hostales', 'm', 'guesthouse / hostel', 'hostels', 'place', ['place'], 'travel', 4, 100],
  ['w04_n_huesped', 'huésped', 'huéspedes', 'm', 'hotel guest', 'hotel guests', 'person', [], 'travel', 4, 100],
  ['w04_n_tarifa', 'tarifa', 'tarifas', 'f', 'rate / fare', 'rates / fares', 'object', ['abstract'], 'travel', 4, 100],
  ['w04_n_estancia', 'estancia', 'estancias', 'f', 'stay', 'stays', 'object', ['abstract'], 'travel', 4, 100],
  ['w04_n_turista', 'turista', 'turistas', 'm', 'tourist', 'tourists', 'person', [], 'travel', 4, 100],
  ['w04_n_guia', 'guía', 'guías', 'm', 'tour guide', 'tour guides', 'person', [], 'travel', 4, 100],

  // Shift 101: Maps, Directions & Urban Landmarks (11 nouns)
  ['w04_n_catedral', 'catedral', 'catedrales', 'f', 'cathedral', 'cathedrals', 'place', ['place'], 'travel', 4, 101],
  ['w04_n_castillo', 'castillo', 'castillos', 'm', 'castle', 'castles', 'place', ['place'], 'travel', 4, 101],
  ['w04_n_monumento', 'monumento', 'monumentos', 'm', 'monument', 'monuments', 'place', ['place'], 'travel', 4, 101],
  ['w04_n_puerto', 'puerto', 'puertos', 'm', 'harbor / port', 'harbors / ports', 'place', ['place', 'transport'], 'travel', 4, 101],
  ['w04_n_barco', 'barco', 'barcos', 'm', 'boat / ship', 'boats / ships', 'object', ['physical', 'transport'], 'travel', 4, 101],
  ['w04_n_mirador', 'mirador', 'miradores', 'm', 'scenic lookout', 'lookouts', 'place', ['place'], 'travel', 4, 101],
  ['w04_n_torre', 'torre', 'torres', 'f', 'tower', 'towers', 'place', ['place'], 'travel', 4, 101],
  ['w04_n_palacio', 'palacio', 'palacios', 'm', 'palace', 'palaces', 'place', ['place'], 'travel', 4, 101],
  ['w04_n_norte', 'norte', 'nortes', 'm', 'north', 'norths', 'object', ['abstract'], 'travel', 4, 101],
  ['w04_n_sur', 'sur', 'sures', 'm', 'south', 'souths', 'object', ['abstract'], 'travel', 4, 101],
  ['w04_n_destino', 'destino', 'destinos', 'm', 'destination', 'destinations', 'object', ['abstract'], 'travel', 4, 101],

  // Shift 103: Commuting & Traffic (10 nouns)
  ['w04_n_trafico', 'tráfico', 'tráficos', 'm', 'traffic', 'traffic flows', 'object', ['abstract', 'transport'], 'travel', 4, 103],
  ['w04_n_atasco', 'atasco', 'atascos', 'm', 'traffic jam', 'traffic jams', 'object', ['abstract', 'transport'], 'travel', 4, 103],
  ['w04_n_ruta', 'ruta', 'rutas', 'f', 'route', 'routes', 'object', ['abstract', 'transport'], 'travel', 4, 103],
  ['w04_n_trayecto', 'trayecto', 'trayectos', 'm', 'commute / leg', 'commutes / legs', 'object', ['abstract', 'transport'], 'travel', 4, 103],
  ['w04_n_gasolinera', 'gasolinera', 'gasolineras', 'f', 'gas station', 'gas stations', 'place', ['place', 'transport'], 'travel', 4, 103],
  ['w04_n_aparcamiento', 'aparcamiento', 'aparcamientos', 'm', 'parking lot', 'parking lots', 'place', ['place', 'transport'], 'travel', 4, 103],
  ['w04_n_multa', 'multa', 'multas', 'f', 'fine / ticket', 'fines / tickets', 'object', ['abstract'], 'travel', 4, 103],
  ['w04_n_rueda', 'rueda', 'ruedas', 'f', 'wheel', 'wheels', 'object', ['physical', 'transport'], 'travel', 4, 103],
  ['w04_n_chofer', 'chofer', 'choferes', 'm', 'chauffeur / driver', 'drivers', 'person', [], 'travel', 4, 103],
  ['w04_n_velocidad', 'velocidad', 'velocidades', 'f', 'speed', 'speeds', 'object', ['abstract'], 'travel', 4, 103],

  // Shift 105: Weather & Forecasts (11 nouns)
  ['w04_n_clima', 'clima', 'climas', 'm', 'climate', 'climates', 'object', ['abstract', 'weather'], 'weather', 4, 105],
  ['w04_n_pronostico', 'pronóstico', 'pronósticos', 'm', 'forecast', 'forecasts', 'object', ['abstract', 'weather'], 'weather', 4, 105],
  ['w04_n_temperatura', 'temperatura', 'temperaturas', 'f', 'temperature', 'temperatures', 'object', ['abstract', 'weather'], 'weather', 4, 105],
  ['w04_n_grado', 'grado', 'grados', 'm', 'degree', 'degrees', 'object', ['abstract', 'weather'], 'weather', 4, 105],
  ['w04_n_niebla', 'niebla', 'nieblas', 'f', 'fog', 'fogs', 'object', ['abstract', 'weather'], 'weather', 4, 105],
  ['w04_n_brisa', 'brisa', 'brisas', 'f', 'breeze', 'breezes', 'object', ['abstract', 'weather'], 'weather', 4, 105],
  ['w04_n_humedad', 'humedad', 'humedades', 'f', 'humidity', 'humidities', 'object', ['abstract', 'weather'], 'weather', 4, 105],
  ['w04_n_escarcha', 'escarcha', 'escarchas', 'f', 'frost', 'frosts', 'object', ['abstract', 'weather'], 'weather', 4, 105],
  ['w04_n_sombra', 'sombra', 'sombras', 'f', 'shade / shadow', 'shades / shadows', 'object', ['abstract', 'weather'], 'weather', 4, 105],
  ['w04_n_alba', 'alba', 'albas', 'f', 'daybreak / dawn', 'dawns', 'object', ['abstract', 'weather'], 'weather', 4, 105, 'el'],
  ['w04_n_ocaso', 'ocaso', 'ocasos', 'm', 'dusk / sunset', 'sunsets', 'object', ['abstract', 'weather'], 'weather', 4, 105],

  // Shift 106: Storms & Nature Escapes (11 nouns)
  ['w04_n_tormenta', 'tormenta', 'tormentas', 'f', 'storm', 'storms', 'object', ['abstract', 'weather'], 'weather', 4, 106],
  ['w04_n_trueno', 'trueno', 'truenos', 'm', 'thunder', 'thunders', 'object', ['abstract', 'weather'], 'weather', 4, 106],
  ['w04_n_relampago', 'relámpago', 'relámpagos', 'm', 'lightning', 'lightning bolts', 'object', ['abstract', 'weather'], 'weather', 4, 106],
  ['w04_n_granizo', 'granizo', 'granizos', 'm', 'hail', 'hailstones', 'object', ['abstract', 'weather'], 'weather', 4, 106],
  ['w04_n_chubasquero', 'chubasquero', 'chubasqueros', 'm', 'rain jacket', 'rain jackets', 'object', ['physical', 'clothing'], 'weather', 4, 106],
  ['w04_n_isla', 'isla', 'islas', 'f', 'island', 'islands', 'place', ['place', 'nature'], 'weather', 4, 106],
  ['w04_n_costa', 'costa', 'costas', 'f', 'coast', 'coasts', 'place', ['place', 'nature'], 'weather', 4, 106],
  ['w04_n_lago', 'lago', 'lagos', 'm', 'lake', 'lakes', 'place', ['place', 'nature'], 'weather', 4, 106],
  ['w04_n_valle', 'valle', 'valles', 'm', 'valley', 'valleys', 'place', ['place', 'nature'], 'weather', 4, 106],
  ['w04_n_sendero', 'sendero', 'senderos', 'm', 'trail / path', 'trails / paths', 'place', ['place', 'nature'], 'weather', 4, 106],
  ['w04_n_paisaje', 'paisaje', 'paisajes', 'm', 'landscape', 'landscapes', 'object', ['abstract', 'nature'], 'weather', 4, 106],

  // Shift 109: Office & Workplace Essentials (11 nouns)
  ['w04_n_cubiculo', 'cubículo', 'cubículos', 'm', 'cubicle / workspace', 'cubicles', 'place', ['place', 'study_work'], 'work_school', 4, 109],
  ['w04_n_carpeta', 'carpeta', 'carpetas', 'f', 'folder', 'folders', 'object', ['physical', 'study_work'], 'work_school', 4, 109],
  ['w04_n_informe', 'informe', 'informes', 'm', 'report', 'reports', 'object', ['abstract', 'study_work'], 'work_school', 4, 109],
  ['w04_n_contrato', 'contrato', 'contratos', 'm', 'contract', 'contracts', 'object', ['abstract', 'study_work'], 'work_school', 4, 109],
  ['w04_n_cotizacion', 'cotización', 'cotizaciones', 'f', 'price quote / estimate', 'price quotes', 'object', ['abstract', 'study_work'], 'work_school', 4, 109],
  ['w04_n_pantalla', 'pantalla', 'pantallas', 'f', 'screen', 'screens', 'object', ['physical', 'tech'], 'work_school', 4, 109],
  ['w04_n_teclado', 'teclado', 'teclados', 'm', 'keyboard', 'keyboards', 'object', ['physical', 'tech'], 'work_school', 4, 109],
  ['w04_n_impresora', 'impresora', 'impresoras', 'f', 'printer', 'printers', 'object', ['physical', 'tech'], 'work_school', 4, 109],
  ['w04_n_archivo', 'archivo', 'archivos', 'm', 'file / archive', 'files / archives', 'object', ['abstract', 'tech'], 'work_school', 4, 109],
  ['w04_n_puesto', 'puesto', 'puestos', 'm', 'job position', 'job positions', 'object', ['abstract', 'study_work'], 'work_school', 4, 109],
  ['w04_n_equipo', 'equipo', 'equipos', 'm', 'team', 'teams', 'object', ['abstract', 'study_work'], 'work_school', 4, 109],

  // Shift 110: Professions & Colleagues (11 nouns)
  ['w04_n_contador', 'contador', 'contadores', 'm', 'accountant', 'accountants', 'person', ['study_work'], 'work_school', 4, 110],
  ['w04_n_tecnico', 'técnico', 'técnicos', 'm', 'technician', 'technicians', 'person', ['study_work'], 'work_school', 4, 110],
  ['w04_n_fontanero', 'fontanero', 'fontaneros', 'm', 'plumber', 'plumbers', 'person', ['study_work'], 'work_school', 4, 110],
  ['w04_n_traductor', 'traductor', 'traductores', 'm', 'translator', 'translators', 'person', ['study_work'], 'work_school', 4, 110],
  ['w04_n_disenador', 'diseñador', 'diseñadores', 'm', 'designer', 'designers', 'person', ['study_work'], 'work_school', 4, 110],
  ['w04_n_secretaria', 'secretaria', 'secretarias', 'f', 'secretary', 'secretaries', 'person', ['study_work'], 'work_school', 4, 110],
  ['w04_n_gerente', 'gerente', 'gerentes', 'm', 'manager', 'managers', 'person', ['study_work'], 'work_school', 4, 110],
  ['w04_n_empleado', 'empleado', 'empleados', 'm', 'employee', 'employees', 'person', ['study_work'], 'work_school', 4, 110],
  ['w04_n_becario', 'becario', 'becarios', 'm', 'intern', 'interns', 'person', ['study_work'], 'work_school', 4, 110],
  ['w04_n_oficio', 'oficio', 'oficios', 'm', 'trade / craft', 'trades / crafts', 'object', ['abstract', 'study_work'], 'work_school', 4, 110],
  ['w04_n_empleo', 'empleo', 'empleos', 'm', 'employment / job', 'jobs', 'object', ['abstract', 'study_work'], 'work_school', 4, 110],

  // Shift 113: University, Classes & Exams (11 nouns)
  ['w04_n_universidad', 'universidad', 'universidades', 'f', 'university', 'universities', 'place', ['place', 'study_work'], 'work_school', 4, 113],
  ['w04_n_facultad', 'facultad', 'facultades', 'f', 'university department', 'departments', 'place', ['place', 'study_work'], 'work_school', 4, 113],
  ['w04_n_aula', 'aula', 'aulas', 'f', 'classroom', 'classrooms', 'place', ['place', 'study_work'], 'work_school', 4, 113, 'el'],
  ['w04_n_asignatura', 'asignatura', 'asignaturas', 'f', 'school subject', 'school subjects', 'object', ['abstract', 'study_work'], 'work_school', 4, 113],
  ['w04_n_apunte', 'apunte', 'apuntes', 'm', 'class note', 'class notes', 'object', ['physical', 'study_work'], 'work_school', 4, 113],
  ['w04_n_nota', 'nota', 'notas', 'f', 'grade / note', 'grades / notes', 'object', ['abstract', 'study_work'], 'work_school', 4, 113],
  ['w04_n_beca', 'beca', 'becas', 'f', 'scholarship', 'scholarships', 'object', ['abstract', 'study_work'], 'work_school', 4, 113],
  ['w04_n_titulo', 'título', 'títulos', 'm', 'degree / title', 'degrees / titles', 'object', ['abstract', 'study_work'], 'work_school', 4, 113],
  ['w04_n_pizarra', 'pizarra', 'pizarras', 'f', 'blackboard', 'blackboards', 'object', ['physical', 'study_work'], 'work_school', 4, 113],
  ['w04_n_leccion', 'lección', 'lecciones', 'f', 'lesson', 'lessons', 'object', ['abstract', 'study_work'], 'work_school', 4, 113],
  ['w04_n_curso', 'curso', 'cursos', 'm', 'course', 'courses', 'object', ['abstract', 'study_work'], 'work_school', 4, 113],

  // Shift 115: Schedules, Deadlines & Tasks (10 nouns)
  ['w04_n_guardia', 'guardia', 'guardias', 'f', 'on-call shift / duty', 'on-call shifts', 'object', ['abstract', 'study_work'], 'work_school', 4, 115],
  ['w04_n_receso', 'receso', 'recesos', 'm', 'intermission / break', 'breaks', 'object', ['abstract'], 'work_school', 4, 115],
  ['w04_n_entrega', 'entrega', 'entregas', 'f', 'submission / delivery', 'deliveries', 'object', ['abstract', 'study_work'], 'work_school', 4, 115],
  ['w04_n_itinerario', 'itinerario', 'itinerarios', 'm', 'itinerary', 'itineraries', 'object', ['abstract'], 'travel', 4, 115],
  ['w04_n_meta', 'meta', 'metas', 'f', 'goal / finish line', 'goals', 'object', ['abstract'], 'work_school', 4, 115],
  ['w04_n_plan', 'plan', 'planes', 'm', 'plan', 'plans', 'object', ['abstract'], 'work_school', 4, 115],
  ['w04_n_metodo', 'método', 'métodos', 'm', 'method', 'methods', 'object', ['abstract'], 'work_school', 4, 115],
  ['w04_n_paso', 'paso', 'pasos', 'm', 'step', 'steps', 'object', ['abstract'], 'grammar_words', 4, 115],
  ['w04_n_lista', 'lista', 'listas', 'f', 'list', 'lists', 'object', ['physical'], 'work_school', 4, 115],
  ['w04_n_requisito', 'requisito', 'requisitos', 'm', 'requirement', 'requirements', 'object', ['abstract'], 'work_school', 4, 115],

  // Shift 116: Everyday Core Glue Nouns (10 nouns)
  ['w04_n_asunto', 'asunto', 'asuntos', 'm', 'matter / topic', 'matters / topics', 'object', ['abstract'], 'grammar_words', 4, 116],
  ['w04_n_motivo', 'motivo', 'motivos', 'm', 'reason / motive', 'reasons / motives', 'object', ['abstract'], 'grammar_words', 4, 116],
  ['w04_n_manera', 'manera', 'maneras', 'f', 'way / manner', 'ways / manners', 'object', ['abstract'], 'grammar_words', 4, 116],
  ['w04_n_modo', 'modo', 'modos', 'm', 'mode / way', 'modes / ways', 'object', ['abstract'], 'grammar_words', 4, 116],
  ['w04_n_ejemplo', 'ejemplo', 'ejemplos', 'm', 'example', 'examples', 'object', ['abstract'], 'grammar_words', 4, 116],
  ['w04_n_caso', 'caso', 'casos', 'm', 'case', 'cases', 'object', ['abstract'], 'grammar_words', 4, 116],
  ['w04_n_parte', 'parte', 'partes', 'f', 'part / share', 'parts / shares', 'object', ['abstract'], 'grammar_words', 4, 116],
  ['w04_n_punto', 'punto', 'puntos', 'm', 'point / dot', 'points / dots', 'object', ['abstract'], 'grammar_words', 4, 116],
  ['w04_n_ajuste', 'ajuste', 'ajustes', 'm', 'adjustment', 'adjustments', 'object', ['abstract'], 'grammar_words', 4, 116],
  ['w04_n_ayuda', 'ayuda', 'ayudas', 'f', 'help / aid', 'aids', 'object', ['abstract'], 'grammar_words', 4, 116],

  // Shift 119: Describing Cities & Journeys (8 nouns)
  ['w04_n_zona', 'zona', 'zonas', 'f', 'zone / area', 'zones / areas', 'place', ['place'], 'travel', 4, 119],
  ['w04_n_centro', 'centro', 'centros', 'm', 'downtown / center', 'centers', 'place', ['place'], 'travel', 4, 119],
  ['w04_n_bullicio', 'bullicio', 'bullicios', 'm', 'bustle / hubbub', 'bustles', 'object', ['abstract'], 'travel', 4, 119],
  ['w04_n_vista', 'vista', 'vistas', 'f', 'view / sight', 'views / sights', 'object', ['abstract'], 'travel', 4, 119],
  ['w04_n_panorama', 'panorama', 'panoramas', 'm', 'panorama / outlook', 'panoramas', 'object', ['abstract'], 'travel', 4, 119],
  ['w04_n_distancia', 'distancia', 'distancias', 'f', 'distance', 'distances', 'object', ['abstract'], 'travel', 4, 119],
  ['w04_n_sector', 'sector', 'sectores', 'm', 'district / sector', 'sectors', 'place', ['place'], 'travel', 4, 119],
  ['w04_n_comercio', 'comercio', 'comercios', 'm', 'commerce / shop', 'shops', 'object', ['abstract'], 'shopping', 4, 119],

  // Shift 121: City Services & Errands (11 nouns)
  ['w04_n_embajada', 'embajada', 'embajadas', 'f', 'embassy', 'embassies', 'place', ['place'], 'travel', 4, 121],
  ['w04_n_comisaria', 'comisaría', 'comisarías', 'f', 'police station', 'police stations', 'place', ['place'], 'travel', 4, 121],
  ['w04_n_taller', 'taller', 'talleres', 'm', 'repair shop / workshop', 'workshops', 'place', ['place'], 'work_school', 4, 121],
  ['w04_n_bulto', 'bulto', 'bultos', 'm', 'parcel / bundle', 'parcels', 'object', ['physical'], 'travel', 4, 121],
  ['w04_n_tramite', 'trámite', 'trámites', 'm', 'paperwork / formality', 'formalities', 'object', ['abstract'], 'work_school', 4, 121],
  ['w04_n_formulario', 'formulario', 'formularios', 'm', 'form', 'forms', 'object', ['physical', 'study_work'], 'work_school', 4, 121],
  ['w04_n_firma', 'firma', 'firmas', 'f', 'signature', 'signatures', 'object', ['abstract', 'study_work'], 'work_school', 4, 121],
  ['w04_n_permiso', 'permiso', 'permisos', 'm', 'permit / permission', 'permits', 'object', ['abstract'], 'work_school', 4, 121],
  ['w04_n_cola', 'cola', 'colas', 'f', 'line / queue', 'lines / queues', 'object', ['abstract'], 'travel', 4, 121],
  ['w04_n_comprobante', 'comprobante', 'comprobantes', 'm', 'proof of payment / slip', 'slips', 'object', ['physical'], 'shopping', 4, 121],
  ['w04_n_servicio', 'servicio', 'servicios', 'm', 'service', 'services', 'object', ['abstract'], 'work_school', 4, 121],

  // Shift 122: Practical Glue Nouns (8 nouns)
  ['w04_n_sitio', 'sitio', 'sitios', 'm', 'spot / site', 'spots / sites', 'place', ['place'], 'grammar_words', 4, 122],
  ['w04_n_dato', 'dato', 'datos', 'm', 'piece of data / fact', 'facts / data', 'object', ['abstract'], 'grammar_words', 4, 122],
  ['w04_n_noticia', 'noticia', 'noticias', 'f', 'piece of news', 'news', 'object', ['abstract'], 'grammar_words', 4, 122],
  ['w04_n_norma', 'norma', 'normas', 'f', 'regulation / norm', 'regulations', 'object', ['abstract'], 'work_school', 4, 122],
  ['w04_n_aviso', 'aviso', 'avisos', 'm', 'notice / warning', 'notices / warnings', 'object', ['abstract'], 'travel', 4, 122],
  ['w04_n_senal', 'señal', 'señales', 'f', 'sign / signal', 'signs / signals', 'object', ['physical'], 'travel', 4, 122],
  ['w04_n_error', 'error', 'errores', 'm', 'mistake / error', 'mistakes / errors', 'object', ['abstract'], 'grammar_words', 4, 122],
  ['w04_n_solucion', 'solución', 'soluciones', 'f', 'solution', 'solutions', 'object', ['abstract'], 'grammar_words', 4, 122],

  // Shift 124: Knowing Facts, Skills & Local Culture (10 nouns)
  ['w04_n_cultura', 'cultura', 'culturas', 'f', 'culture', 'cultures', 'object', ['abstract'], 'travel', 4, 124],
  ['w04_n_historia', 'historia', 'historias', 'f', 'history / story', 'histories / stories', 'object', ['abstract'], 'work_school', 4, 124],
  ['w04_n_arte', 'arte', 'artes', 'm', 'art', 'arts', 'object', ['abstract'], 'hobbies', 4, 124],
  ['w04_n_habilidad', 'habilidad', 'habilidades', 'f', 'skill / ability', 'skills', 'object', ['abstract'], 'work_school', 4, 124],
  ['w04_n_direccion', 'dirección', 'direcciones', 'f', 'address / direction', 'addresses / directions', 'object', ['abstract'], 'travel', 4, 124],
  ['w04_n_capital', 'capital', 'capitales', 'f', 'capital city', 'capital cities', 'place', ['place'], 'travel', 4, 124],
  ['w04_n_pueblo', 'pueblo', 'pueblos', 'm', 'town / village', 'towns / villages', 'place', ['place'], 'travel', 4, 124],
  ['w04_n_region', 'región', 'regiones', 'f', 'region', 'regions', 'place', ['place'], 'travel', 4, 124],
  ['w04_n_area', 'área', 'áreas', 'f', 'area', 'areas', 'place', ['place'], 'travel', 4, 124, 'el'],
  ['w04_n_experiencia', 'experiencia', 'experiencias', 'f', 'experience', 'experiences', 'object', ['abstract'], 'work_school', 4, 124],
];

export const W04_NOUNS: NounEntry[] = buildNouns(W04_NOUN_ROWS);
