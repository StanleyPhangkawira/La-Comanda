import { NounEntry, AdjectiveEntry, VerbEntry, PhraseEntry } from '../types/game';

/**
 * Everyday CEFR A2 Nouns across non-restaurant domains (Worlds 1–8)
 */
export const EXPANSION_NOUNS: NounEntry[] = [
  // World 2 · Shift 12: Family & Pets
  { id: 'nx_madre', singular: 'madre', plural: 'madres', gender: 'f', englishSg: 'mother', englishPl: 'mothers', category: 'person', domain: 'family', world: 2, unlockShift: 12 },
  { id: 'nx_padre', singular: 'padre', plural: 'padres', gender: 'm', englishSg: 'father', englishPl: 'fathers / parents', category: 'person', domain: 'family', world: 2, unlockShift: 12 },
  { id: 'nx_hermano', singular: 'hermano', plural: 'hermanos', gender: 'm', englishSg: 'brother', englishPl: 'brothers', category: 'person', domain: 'family', world: 2, unlockShift: 12 },
  { id: 'nx_hermana', singular: 'hermana', plural: 'hermanas', gender: 'f', englishSg: 'sister', englishPl: 'sisters', category: 'person', domain: 'family', world: 2, unlockShift: 12 },
  { id: 'nx_hijo', singular: 'hijo', plural: 'hijos', gender: 'm', englishSg: 'son', englishPl: 'sons / children', category: 'person', domain: 'family', world: 2, unlockShift: 12 },
  { id: 'nx_hija', singular: 'hija', plural: 'hijas', gender: 'f', englishSg: 'daughter', englishPl: 'daughters', category: 'person', domain: 'family', world: 2, unlockShift: 12 },
  { id: 'nx_abuelo', singular: 'abuelo', plural: 'abuelos', gender: 'm', englishSg: 'grandfather', englishPl: 'grandparents', category: 'person', domain: 'family', world: 2, unlockShift: 12 },
  { id: 'nx_abuela', singular: 'abuela', plural: 'abuelas', gender: 'f', englishSg: 'grandmother', englishPl: 'grandmothers', category: 'person', domain: 'family', world: 2, unlockShift: 12 },
  { id: 'nx_familia', singular: 'familia', plural: 'familias', gender: 'f', englishSg: 'family', englishPl: 'families', category: 'person', domain: 'family', world: 2, unlockShift: 12 },
  { id: 'nx_pareja', singular: 'pareja', plural: 'parejas', gender: 'f', englishSg: 'partner', englishPl: 'partners', category: 'person', domain: 'family', world: 2, unlockShift: 12 },
  { id: 'nx_perro', singular: 'perro', plural: 'perros', gender: 'm', englishSg: 'dog', englishPl: 'dogs', category: 'person', domain: 'family', world: 2, unlockShift: 12 },
  { id: 'nx_gato', singular: 'gato', plural: 'gatos', gender: 'm', englishSg: 'cat', englishPl: 'cats', category: 'person', domain: 'family', world: 2, unlockShift: 12 },

  // World 2 · Shift 14: Jobs & People
  { id: 'nx_estudiante', singular: 'estudiante', plural: 'estudiantes', gender: 'm', englishSg: 'student', englishPl: 'students', category: 'person', domain: 'work_school', world: 2, unlockShift: 14 },
  { id: 'nx_profesor', singular: 'profesor', plural: 'profesores', gender: 'm', englishSg: 'teacher', englishPl: 'teachers', category: 'person', domain: 'work_school', world: 2, unlockShift: 14 },
  { id: 'nx_medico', singular: 'médico', plural: 'médicos', gender: 'm', englishSg: 'doctor', englishPl: 'doctors', category: 'person', domain: 'health', world: 2, unlockShift: 14 },

  // World 2 · Shift 15: Around the House
  { id: 'nx_casa', singular: 'casa', plural: 'casas', gender: 'f', englishSg: 'house', englishPl: 'houses', category: 'place', domain: 'home', world: 2, unlockShift: 15 },
  { id: 'nx_piso', singular: 'piso', plural: 'pisos', gender: 'm', englishSg: 'apartment', englishPl: 'apartments', category: 'place', domain: 'home', world: 2, unlockShift: 15 },
  { id: 'nx_bano', singular: 'baño', plural: 'baños', gender: 'm', englishSg: 'bathroom', englishPl: 'bathrooms', category: 'place', domain: 'home', world: 2, unlockShift: 15 },
  { id: 'nx_dormitorio', singular: 'dormitorio', plural: 'dormitorios', gender: 'm', englishSg: 'bedroom', englishPl: 'bedrooms', category: 'place', domain: 'home', world: 2, unlockShift: 15 },
  { id: 'nx_salon', singular: 'salón', plural: 'salones', gender: 'm', englishSg: 'living room', englishPl: 'living rooms', category: 'place', domain: 'home', world: 2, unlockShift: 15 },
  { id: 'nx_jardin', singular: 'jardín', plural: 'jardines', gender: 'm', englishSg: 'garden', englishPl: 'gardens', category: 'place', domain: 'home', world: 2, unlockShift: 15 },
  { id: 'nx_calle', singular: 'calle', plural: 'calles', gender: 'f', englishSg: 'street', englishPl: 'streets', category: 'place', domain: 'home', world: 2, unlockShift: 15 },
  { id: 'nx_cama', singular: 'cama', plural: 'camas', gender: 'f', englishSg: 'bed', englishPl: 'beds', category: 'object', domain: 'home', world: 2, unlockShift: 15 },

  // World 2 · Shift 17: Neighborhood Places
  { id: 'nx_parque', singular: 'parque', plural: 'parques', gender: 'm', englishSg: 'park', englishPl: 'parks', category: 'place', domain: 'home', world: 2, unlockShift: 17 },
  { id: 'nx_tienda', singular: 'tienda', plural: 'tiendas', gender: 'f', englishSg: 'shop', englishPl: 'shops', category: 'place', domain: 'shopping', world: 2, unlockShift: 17 },
  { id: 'nx_banco', singular: 'banco', plural: 'bancos', gender: 'm', englishSg: 'bank', englishPl: 'banks', category: 'place', domain: 'home', world: 2, unlockShift: 17 },
  { id: 'nx_escuela', singular: 'escuela', plural: 'escuelas', gender: 'f', englishSg: 'school', englishPl: 'schools', category: 'place', domain: 'work_school', world: 2, unlockShift: 17 },
  { id: 'nx_hospital', singular: 'hospital', plural: 'hospitales', gender: 'm', englishSg: 'hospital', englishPl: 'hospitals', category: 'place', domain: 'health', world: 2, unlockShift: 17 },
  { id: 'nx_plaza', singular: 'plaza', plural: 'plazas', gender: 'f', englishSg: 'town square', englishPl: 'town squares', category: 'place', domain: 'home', world: 2, unlockShift: 17 },

  // World 3 · Shift 21–22: Calendar & Time
  { id: 'nx_semana', singular: 'semana', plural: 'semanas', gender: 'f', englishSg: 'week', englishPl: 'weeks', category: 'object', domain: 'numbers_time', world: 3, unlockShift: 21 },
  { id: 'nx_dia', singular: 'día', plural: 'días', gender: 'm', englishSg: 'day', englishPl: 'days', category: 'object', domain: 'numbers_time', world: 3, unlockShift: 21 },
  { id: 'nx_hora', singular: 'hora', plural: 'horas', gender: 'f', englishSg: 'hour', englishPl: 'hours', category: 'object', domain: 'numbers_time', world: 3, unlockShift: 22 },
  { id: 'nx_minuto', singular: 'minuto', plural: 'minutos', gender: 'm', englishSg: 'minute', englishPl: 'minutes', category: 'object', domain: 'numbers_time', world: 3, unlockShift: 22 },
  { id: 'nx_tarde', singular: 'tarde', plural: 'tardes', gender: 'f', englishSg: 'afternoon', englishPl: 'afternoons', category: 'object', domain: 'numbers_time', world: 3, unlockShift: 22 },
  { id: 'nx_noche', singular: 'noche', plural: 'noches', gender: 'f', englishSg: 'night', englishPl: 'nights', category: 'object', domain: 'numbers_time', world: 3, unlockShift: 22 },

  // World 4 · Shift 31–32: Money, Shopping & Clothes
  { id: 'nx_euro', singular: 'euro', plural: 'euros', gender: 'm', englishSg: 'euro', englishPl: 'euros', category: 'object', domain: 'shopping', world: 4, unlockShift: 31 },
  { id: 'nx_dinero', singular: 'dinero', plural: 'dineros', gender: 'm', englishSg: 'money', englishPl: 'money', category: 'object', domain: 'shopping', world: 4, unlockShift: 31 },
  { id: 'nx_precio', singular: 'precio', plural: 'precios', gender: 'm', englishSg: 'price', englishPl: 'prices', category: 'object', domain: 'shopping', world: 4, unlockShift: 31 },
  { id: 'nx_tarjeta', singular: 'tarjeta', plural: 'tarjetas', gender: 'f', englishSg: 'card', englishPl: 'cards', category: 'object', domain: 'shopping', world: 4, unlockShift: 31 },
  { id: 'nx_camisa', singular: 'camisa', plural: 'camisas', gender: 'f', englishSg: 'shirt', englishPl: 'shirts', category: 'object', domain: 'shopping', world: 4, unlockShift: 32 },
  { id: 'nx_pantalon', singular: 'pantalón', plural: 'pantalones', gender: 'm', englishSg: 'pants', englishPl: 'pants', category: 'object', domain: 'shopping', world: 4, unlockShift: 32 },
  { id: 'nx_zapato', singular: 'zapato', plural: 'zapatos', gender: 'm', englishSg: 'shoe', englishPl: 'shoes', category: 'object', domain: 'shopping', world: 4, unlockShift: 32 },
  { id: 'nx_chaqueta', singular: 'chaqueta', plural: 'chaquetas', gender: 'f', englishSg: 'jacket', englishPl: 'jackets', category: 'object', domain: 'shopping', world: 4, unlockShift: 32 },
  { id: 'nx_vestido', singular: 'vestido', plural: 'vestidos', gender: 'm', englishSg: 'dress', englishPl: 'dresses', category: 'object', domain: 'shopping', world: 4, unlockShift: 32 },
  { id: 'nx_bolso', singular: 'bolso', plural: 'bolsos', gender: 'm', englishSg: 'bag', englishPl: 'bags', category: 'object', domain: 'shopping', world: 4, unlockShift: 32 },
  { id: 'nx_talla', singular: 'talla', plural: 'tallas', gender: 'f', englishSg: 'size', englishPl: 'sizes', category: 'object', domain: 'shopping', world: 4, unlockShift: 32 },

  // World 5 · Shift 41–43: Travel, Directions & Weather
  { id: 'nx_tren', singular: 'tren', plural: 'trenes', gender: 'm', englishSg: 'train', englishPl: 'trains', category: 'object', domain: 'travel', world: 5, unlockShift: 41 },
  { id: 'nx_autobus', singular: 'autobús', plural: 'autobuses', gender: 'm', englishSg: 'bus', englishPl: 'buses', category: 'object', domain: 'travel', world: 5, unlockShift: 41 },
  { id: 'nx_metro', singular: 'metro', plural: 'metros', gender: 'm', englishSg: 'subway', englishPl: 'subways', category: 'object', domain: 'travel', world: 5, unlockShift: 41 },
  { id: 'nx_avion', singular: 'avión', plural: 'aviones', gender: 'm', englishSg: 'airplane', englishPl: 'airplanes', category: 'object', domain: 'travel', world: 5, unlockShift: 41 },
  { id: 'nx_coche', singular: 'coche', plural: 'coches', gender: 'm', englishSg: 'car', englishPl: 'cars', category: 'object', domain: 'travel', world: 5, unlockShift: 41 },
  { id: 'nx_bicicleta', singular: 'bicicleta', plural: 'bicicletas', gender: 'f', englishSg: 'bicycle', englishPl: 'bicycles', category: 'object', domain: 'travel', world: 5, unlockShift: 41 },
  { id: 'nx_estacion', singular: 'estación', plural: 'estaciones', gender: 'f', englishSg: 'station', englishPl: 'stations', category: 'place', domain: 'travel', world: 5, unlockShift: 41 },
  { id: 'nx_aeropuerto', singular: 'aeropuerto', plural: 'aeropuertos', gender: 'm', englishSg: 'airport', englishPl: 'airports', category: 'place', domain: 'travel', world: 5, unlockShift: 41 },
  { id: 'nx_parada', singular: 'parada', plural: 'paradas', gender: 'f', englishSg: 'bus stop', englishPl: 'bus stops', category: 'place', domain: 'travel', world: 5, unlockShift: 41 },
  { id: 'nx_billete', singular: 'billete', plural: 'billetes', gender: 'm', englishSg: 'ticket', englishPl: 'tickets', category: 'object', domain: 'travel', world: 5, unlockShift: 41 },
  { id: 'nx_maleta', singular: 'maleta', plural: 'maletas', gender: 'f', englishSg: 'suitcase', englishPl: 'suitcases', category: 'object', domain: 'travel', world: 5, unlockShift: 41 },
  { id: 'nx_viaje', singular: 'viaje', plural: 'viajes', gender: 'm', englishSg: 'trip', englishPl: 'trips', category: 'object', domain: 'travel', world: 5, unlockShift: 41 },
  { id: 'nx_esquina', singular: 'esquina', plural: 'esquinas', gender: 'f', englishSg: 'corner', englishPl: 'corners', category: 'place', domain: 'travel', world: 5, unlockShift: 42 },
  { id: 'nx_semaforo', singular: 'semáforo', plural: 'semáforos', gender: 'm', englishSg: 'traffic light', englishPl: 'traffic lights', category: 'object', domain: 'travel', world: 5, unlockShift: 42 },
  { id: 'nx_museo', singular: 'museo', plural: 'museos', gender: 'm', englishSg: 'museum', englishPl: 'museums', category: 'place', domain: 'travel', world: 5, unlockShift: 42 },
  { id: 'nx_hotel', singular: 'hotel', plural: 'hoteles', gender: 'm', englishSg: 'hotel', englishPl: 'hotels', category: 'place', domain: 'travel', world: 5, unlockShift: 42 },
  { id: 'nx_mapa', singular: 'mapa', plural: 'mapas', gender: 'm', englishSg: 'map', englishPl: 'maps', category: 'object', domain: 'travel', world: 5, unlockShift: 42 },
  { id: 'nx_sol', singular: 'sol', plural: 'soles', gender: 'm', englishSg: 'sun', englishPl: 'suns', category: 'object', domain: 'weather', world: 5, unlockShift: 43 },
  { id: 'nx_lluvia', singular: 'lluvia', plural: 'lluvias', gender: 'f', englishSg: 'rain', englishPl: 'rains', category: 'object', domain: 'weather', world: 5, unlockShift: 43 },
  { id: 'nx_viento', singular: 'viento', plural: 'vientos', gender: 'm', englishSg: 'wind', englishPl: 'winds', category: 'object', domain: 'weather', world: 5, unlockShift: 43 },
  { id: 'nx_nieve', singular: 'nieve', plural: 'nieves', gender: 'f', englishSg: 'snow', englishPl: 'snows', category: 'object', domain: 'weather', world: 5, unlockShift: 43 },
  { id: 'nx_nube', singular: 'nube', plural: 'nubes', gender: 'f', englishSg: 'cloud', englishPl: 'clouds', category: 'object', domain: 'weather', world: 5, unlockShift: 43 },
  { id: 'nx_primavera', singular: 'primavera', plural: 'primaveras', gender: 'f', englishSg: 'spring', englishPl: 'springs', category: 'object', domain: 'weather', world: 5, unlockShift: 43 },
  { id: 'nx_verano', singular: 'verano', plural: 'veranos', gender: 'm', englishSg: 'summer', englishPl: 'summers', category: 'object', domain: 'weather', world: 5, unlockShift: 43 },
  { id: 'nx_otono', singular: 'otoño', plural: 'otoños', gender: 'm', englishSg: 'autumn', englishPl: 'autumns', category: 'object', domain: 'weather', world: 5, unlockShift: 43 },
  { id: 'nx_invierno', singular: 'invierno', plural: 'inviernos', gender: 'm', englishSg: 'winter', englishPl: 'winters', category: 'object', domain: 'weather', world: 5, unlockShift: 43 },

  // World 6 · Shift 51–52: Work, School & Hobbies
  { id: 'nx_oficina', singular: 'oficina', plural: 'oficinas', gender: 'f', englishSg: 'office', englishPl: 'offices', category: 'place', domain: 'work_school', world: 6, unlockShift: 51 },
  { id: 'nx_empresa', singular: 'empresa', plural: 'empresas', gender: 'f', englishSg: 'company', englishPl: 'companies', category: 'place', domain: 'work_school', world: 6, unlockShift: 51 },
  { id: 'nx_reunion', singular: 'reunión', plural: 'reuniones', gender: 'f', englishSg: 'meeting', englishPl: 'meetings', category: 'object', domain: 'work_school', world: 6, unlockShift: 51 },
  { id: 'nx_correo', singular: 'correo', plural: 'correos', gender: 'm', englishSg: 'email', englishPl: 'emails', category: 'object', domain: 'work_school', world: 6, unlockShift: 51 },
  { id: 'nx_ordenador', singular: 'ordenador', plural: 'ordenadores', gender: 'm', englishSg: 'computer', englishPl: 'computers', category: 'object', domain: 'work_school', world: 6, unlockShift: 51 },
  { id: 'nx_clase', singular: 'clase', plural: 'clases', gender: 'f', englishSg: 'class', englishPl: 'classes', category: 'object', domain: 'work_school', world: 6, unlockShift: 51 },
  { id: 'nx_examen', singular: 'examen', plural: 'exámenes', gender: 'm', englishSg: 'exam', englishPl: 'exams', category: 'object', domain: 'work_school', world: 6, unlockShift: 51 },
  { id: 'nx_tarea', singular: 'tarea', plural: 'tareas', gender: 'f', englishSg: 'homework', englishPl: 'assignments', category: 'object', domain: 'work_school', world: 6, unlockShift: 51 },
  { id: 'nx_pregunta', singular: 'pregunta', plural: 'preguntas', gender: 'f', englishSg: 'question', englishPl: 'questions', category: 'object', domain: 'work_school', world: 6, unlockShift: 51 },
  { id: 'nx_respuesta', singular: 'respuesta', plural: 'respuestas', gender: 'f', englishSg: 'answer', englishPl: 'answers', category: 'object', domain: 'work_school', world: 6, unlockShift: 51 },
  { id: 'nx_companero', singular: 'compañero', plural: 'compañeros', gender: 'm', englishSg: 'colleague / classmate', englishPl: 'colleagues', category: 'person', domain: 'work_school', world: 6, unlockShift: 51 },
  { id: 'nx_horario', singular: 'horario', plural: 'horarios', gender: 'm', englishSg: 'schedule', englishPl: 'schedules', category: 'object', domain: 'work_school', world: 6, unlockShift: 51 },
  { id: 'nx_cine', singular: 'cine', plural: 'cines', gender: 'm', englishSg: 'cinema', englishPl: 'cinemas', category: 'place', domain: 'hobbies', world: 6, unlockShift: 52 },
  { id: 'nx_pelicula', singular: 'película', plural: 'películas', gender: 'f', englishSg: 'movie', englishPl: 'movies', category: 'object', domain: 'hobbies', world: 6, unlockShift: 52 },
  { id: 'nx_musica', singular: 'música', plural: 'músicas', gender: 'f', englishSg: 'music', englishPl: 'music', category: 'object', domain: 'hobbies', world: 6, unlockShift: 52 },
  { id: 'nx_deporte', singular: 'deporte', plural: 'deportes', gender: 'm', englishSg: 'sport', englishPl: 'sports', category: 'object', domain: 'hobbies', world: 6, unlockShift: 52 },
  { id: 'nx_futbol', singular: 'fútbol', plural: 'fútboles', gender: 'm', englishSg: 'soccer', englishPl: 'soccer', category: 'object', domain: 'hobbies', world: 6, unlockShift: 52 },
  { id: 'nx_guitarra', singular: 'guitarra', plural: 'guitarras', gender: 'f', englishSg: 'guitar', englishPl: 'guitars', category: 'object', domain: 'hobbies', world: 6, unlockShift: 52 },
  { id: 'nx_fiesta', singular: 'fiesta', plural: 'fiestas', gender: 'f', englishSg: 'party', englishPl: 'parties', category: 'object', domain: 'hobbies', world: 6, unlockShift: 52 },
  { id: 'nx_concierto', singular: 'concierto', plural: 'conciertos', gender: 'm', englishSg: 'concert', englishPl: 'concerts', category: 'object', domain: 'hobbies', world: 6, unlockShift: 52 },
  { id: 'nx_foto', singular: 'foto', plural: 'fotos', gender: 'f', englishSg: 'photo', englishPl: 'photos', category: 'object', domain: 'hobbies', world: 6, unlockShift: 52 },

  // World 7 · Shift 61: Health & Body
  { id: 'nx_cabeza', singular: 'cabeza', plural: 'cabezas', gender: 'f', englishSg: 'head', englishPl: 'heads', category: 'object', domain: 'health', world: 7, unlockShift: 61 },
  { id: 'nx_estomago', singular: 'estómago', plural: 'estómagos', gender: 'm', englishSg: 'stomach', englishPl: 'stomachs', category: 'object', domain: 'health', world: 7, unlockShift: 61 },
  { id: 'nx_garganta', singular: 'garganta', plural: 'gargantas', gender: 'f', englishSg: 'throat', englishPl: 'throats', category: 'object', domain: 'health', world: 7, unlockShift: 61 },
  { id: 'nx_espalda', singular: 'espalda', plural: 'espaldas', gender: 'f', englishSg: 'back', englishPl: 'backs', category: 'object', domain: 'health', world: 7, unlockShift: 61 },
  { id: 'nx_pie', singular: 'pie', plural: 'pies', gender: 'm', englishSg: 'foot', englishPl: 'feet', category: 'object', domain: 'health', world: 7, unlockShift: 61 },
  { id: 'nx_mano', singular: 'mano', plural: 'manos', gender: 'f', englishSg: 'hand', englishPl: 'hands', category: 'object', domain: 'health', world: 7, unlockShift: 61 },
  { id: 'nx_fiebre', singular: 'fiebre', plural: 'fiebres', gender: 'f', englishSg: 'fever', englishPl: 'fevers', category: 'object', domain: 'health', world: 7, unlockShift: 61 },
  { id: 'nx_dolor', singular: 'dolor', plural: 'dolores', gender: 'm', englishSg: 'pain / ache', englishPl: 'pains', category: 'object', domain: 'health', world: 7, unlockShift: 61 },
  { id: 'nx_farmacia', singular: 'farmacia', plural: 'farmacias', gender: 'f', englishSg: 'pharmacy', englishPl: 'pharmacies', category: 'place', domain: 'health', world: 7, unlockShift: 61 },
  { id: 'nx_medicina', singular: 'medicina', plural: 'medicinas', gender: 'f', englishSg: 'medicine', englishPl: 'medicines', category: 'object', domain: 'health', world: 7, unlockShift: 61 },

  // World 8 · Shift 71: Memories & Milestones
  { id: 'nx_nino', singular: 'niño', plural: 'niños', gender: 'm', englishSg: 'child / boy', englishPl: 'children', category: 'person', domain: 'family', world: 8, unlockShift: 71 },
  { id: 'nx_barrio', singular: 'barrio', plural: 'barrios', gender: 'm', englishSg: 'neighborhood', englishPl: 'neighborhoods', category: 'place', domain: 'home', world: 8, unlockShift: 71 },
  { id: 'nx_colegio', singular: 'colegio', plural: 'colegios', gender: 'm', englishSg: 'school', englishPl: 'schools', category: 'place', domain: 'work_school', world: 8, unlockShift: 71 },
  { id: 'nx_vacaciones', singular: 'vacación', plural: 'vacaciones', gender: 'f', englishSg: 'vacation', englishPl: 'vacations', category: 'object', domain: 'travel', world: 8, unlockShift: 71 },
  { id: 'nx_recuerdo', singular: 'recuerdo', plural: 'recuerdos', gender: 'm', englishSg: 'memory', englishPl: 'memories', category: 'object', domain: 'family', world: 8, unlockShift: 71 },
  { id: 'nx_costumbre', singular: 'costumbre', plural: 'costumbres', gender: 'f', englishSg: 'habit / custom', englishPl: 'customs', category: 'object', domain: 'family', world: 8, unlockShift: 71 },
  { id: 'nx_cumpleanos', singular: 'cumpleaños', plural: 'cumpleaños', gender: 'm', englishSg: 'birthday', englishPl: 'birthdays', category: 'object', domain: 'family', world: 8, unlockShift: 71 },
  { id: 'nx_regalo', singular: 'regalo', plural: 'regalos', gender: 'm', englishSg: 'gift', englishPl: 'gifts', category: 'object', domain: 'shopping', world: 8, unlockShift: 71 },
];

export const EXPANSION_ADJECTIVES: AdjectiveEntry[] = [
  // World 7 · Shift 61–62: Health & Feelings
  { id: 'ax_enfermo', m_sg: 'enfermo', f_sg: 'enferma', m_pl: 'enfermos', f_pl: 'enfermas', english: 'sick / ill', copula: 'estar', applicableCategories: ['person'], domain: 'health', world: 7, unlockShift: 61 },
  { id: 'ax_feliz', m_sg: 'feliz', f_sg: 'feliz', m_pl: 'felices', f_pl: 'felices', english: 'happy', copula: 'estar', applicableCategories: ['person'], domain: 'health', world: 7, unlockShift: 62 },
  { id: 'ax_triste', m_sg: 'triste', f_sg: 'triste', m_pl: 'tristes', f_pl: 'tristes', english: 'sad', copula: 'estar', applicableCategories: ['person'], domain: 'health', world: 7, unlockShift: 62 },
  { id: 'ax_preocupado', m_sg: 'preocupado', f_sg: 'preocupada', m_pl: 'preocupados', f_pl: 'preocupadas', english: 'worried', copula: 'estar', applicableCategories: ['person'], domain: 'health', world: 7, unlockShift: 62 },
  { id: 'ax_sorprendido', m_sg: 'sorprendido', f_sg: 'sorprendida', m_pl: 'sorprendidos', f_pl: 'sorprendidas', english: 'surprised', copula: 'estar', applicableCategories: ['person'], domain: 'health', world: 7, unlockShift: 62 },
  { id: 'ax_aburrido', m_sg: 'aburrido', f_sg: 'aburrida', m_pl: 'aburridos', f_pl: 'aburridas', english: 'bored', copula: 'estar', applicableCategories: ['person'], domain: 'hobbies', world: 7, unlockShift: 62 },
];

export const EXPANSION_VERBS: VerbEntry[] = [
  // World 4 · Shift 31: pagar
  {
    id: 'vx_pagar', infinitive: 'pagar', englishInf: 'pay', englishGerund: 'paying', englishPast: 'paid',
    type: 'ar', gerund: 'pagando', participle: 'pagado', domain: 'shopping', world: 4, unlockShift: 31,
    present: { 'yo': 'pago', 'tú': 'pagas', 'él/ella/ud.': 'paga', 'nosotros': 'pagamos', 'vosotros': 'pagáis', 'ellos/ellas/uds.': 'pagan' },
    preterite: { 'yo': 'pagué', 'tú': 'pagaste', 'él/ella/ud.': 'pagó', 'nosotros': 'pagamos', 'vosotros': 'pagasteis', 'ellos/ellas/uds.': 'pagaron' },
    imperfect: { 'yo': 'pagaba', 'tú': 'pagabas', 'él/ella/ud.': 'pagaba', 'nosotros': 'pagábamos', 'vosotros': 'pagabais', 'ellos/ellas/uds.': 'pagaban' },
    sampleObjects: [{ es: 'la cuenta', en: 'the bill', dop: 'la' }, { es: 'la camisa', en: 'the shirt', dop: 'la' }],
  },
  // World 6 · Shift 52: viajar, bailar
  {
    id: 'vx_viajar', infinitive: 'viajar', englishInf: 'travel', englishGerund: 'traveling', englishPast: 'traveled',
    type: 'ar', gerund: 'viajando', participle: 'viajado', domain: 'travel', world: 6, unlockShift: 52,
    present: { 'yo': 'viajo', 'tú': 'viajas', 'él/ella/ud.': 'viaja', 'nosotros': 'viajamos', 'vosotros': 'viajáis', 'ellos/ellas/uds.': 'viajan' },
    preterite: { 'yo': 'viajé', 'tú': 'viajaste', 'él/ella/ud.': 'viajó', 'nosotros': 'viajamos', 'vosotros': 'viajasteis', 'ellos/ellas/uds.': 'viajaron' },
    imperfect: { 'yo': 'viajaba', 'tú': 'viajabas', 'él/ella/ud.': 'viajaba', 'nosotros': 'viajábamos', 'vosotros': 'viajabais', 'ellos/ellas/uds.': 'viajaban' },
    sampleObjects: [{ es: 'en tren', en: 'by train', dop: 'lo' }],
  },
  {
    id: 'vx_bailar', infinitive: 'bailar', englishInf: 'dance', englishGerund: 'dancing', englishPast: 'danced',
    type: 'ar', gerund: 'bailando', participle: 'bailado', domain: 'hobbies', world: 6, unlockShift: 52,
    present: { 'yo': 'bailo', 'tú': 'bailas', 'él/ella/ud.': 'baila', 'nosotros': 'bailamos', 'vosotros': 'bailáis', 'ellos/ellas/uds.': 'bailan' },
    preterite: { 'yo': 'bailé', 'tú': 'bailaste', 'él/ella/ud.': 'bailó', 'nosotros': 'bailamos', 'vosotros': 'bailasteis', 'ellos/ellas/uds.': 'bailaron' },
    imperfect: { 'yo': 'bailaba', 'tú': 'bailabas', 'él/ella/ud.': 'bailaba', 'nosotros': 'bailábamos', 'vosotros': 'bailabais', 'ellos/ellas/uds.': 'bailaban' },
    sampleObjects: [{ es: 'en la fiesta', en: 'at the party', dop: 'la' }],
  },
  // World 7 · Shift 62: descansar
  {
    id: 'vx_descansar', infinitive: 'descansar', englishInf: 'rest', englishGerund: 'resting', englishPast: 'rested',
    type: 'ar', gerund: 'descansando', participle: 'descansado', domain: 'health', world: 7, unlockShift: 62,
    present: { 'yo': 'descanso', 'tú': 'descansas', 'él/ella/ud.': 'descansa', 'nosotros': 'descansamos', 'vosotros': 'descansáis', 'ellos/ellas/uds.': 'descansan' },
    preterite: { 'yo': 'descansé', 'tú': 'descansaste', 'él/ella/ud.': 'descansó', 'nosotros': 'descansamos', 'vosotros': 'descansasteis', 'ellos/ellas/uds.': 'descansaron' },
    imperfect: { 'yo': 'descansaba', 'tú': 'descansabas', 'él/ella/ud.': 'descansaba', 'nosotros': 'descansábamos', 'vosotros': 'descansabais', 'ellos/ellas/uds.': 'descansaban' },
    sampleObjects: [{ es: 'en casa', en: 'at home', dop: 'la' }],
  },
  // World 8 · Shift 71: celebrar
  {
    id: 'vx_celebrar', infinitive: 'celebrar', englishInf: 'celebrate', englishGerund: 'celebrating', englishPast: 'celebrated',
    type: 'ar', gerund: 'celebrando', participle: 'celebrado', domain: 'family', world: 8, unlockShift: 71,
    present: { 'yo': 'celebro', 'tú': 'celebras', 'él/ella/ud.': 'celebra', 'nosotros': 'celebramos', 'vosotros': 'celebráis', 'ellos/ellas/uds.': 'celebran' },
    preterite: { 'yo': 'celebré', 'tú': 'celebraste', 'él/ella/ud.': 'celebró', 'nosotros': 'celebramos', 'vosotros': 'celebrasteis', 'ellos/ellas/uds.': 'celebraron' },
    imperfect: { 'yo': 'celebraba', 'tú': 'celebrabas', 'él/ella/ud.': 'celebraba', 'nosotros': 'celebrábamos', 'vosotros': 'celebrabais', 'ellos/ellas/uds.': 'celebraban' },
    sampleObjects: [{ es: 'el cumpleaños', en: 'the birthday', dop: 'lo' }],
  },
];

/**
 * Greetings, Numbers, Calendar, Prepositions, Routine & Discourse Phrases (Worlds 1–8)
 */
export const PHRASE_LEXICON: PhraseEntry[] = [
  // World 1 · Shift 1: First Hellos
  { id: 'p_hola', spanish: 'hola', english: 'hello', wordType: 'phrase', domain: 'greetings', world: 1, unlockShift: 1, partOfSpeechLabel: 'greeting', exampleEs: '¡Hola, amigo!', exampleEn: 'Hello, friend!' },
  { id: 'p_adios', spanish: 'adiós', english: 'goodbye', wordType: 'phrase', domain: 'greetings', world: 1, unlockShift: 1, partOfSpeechLabel: 'greeting', exampleEs: '¡Adiós, gracias!', exampleEn: 'Goodbye, thank you!' },
  { id: 'p_buenos_dias', spanish: 'buenos días', english: 'good morning', wordType: 'phrase', domain: 'greetings', world: 1, unlockShift: 1, partOfSpeechLabel: 'greeting', exampleEs: 'Buenos días, señor.', exampleEn: 'Good morning, sir.' },
  { id: 'p_buenas_tardes', spanish: 'buenas tardes', english: 'good afternoon', wordType: 'phrase', domain: 'greetings', world: 1, unlockShift: 1, partOfSpeechLabel: 'greeting', exampleEs: 'Buenas tardes a todos.', exampleEn: 'Good afternoon everyone.' },
  { id: 'p_por_favor', spanish: 'por favor', english: 'please', wordType: 'phrase', domain: 'greetings', world: 1, unlockShift: 1, partOfSpeechLabel: 'polite phrase', exampleEs: 'Un café, por favor.', exampleEn: 'A coffee, please.' },
  { id: 'p_gracias', spanish: 'gracias', english: 'thank you', wordType: 'phrase', domain: 'greetings', world: 1, unlockShift: 1, partOfSpeechLabel: 'polite phrase', exampleEs: 'Muchas gracias.', exampleEn: 'Thank you very much.' },
  { id: 'p_si', spanish: 'sí', english: 'yes', wordType: 'phrase', domain: 'greetings', world: 1, unlockShift: 1, partOfSpeechLabel: 'adverb', exampleEs: 'Sí, por favor.', exampleEn: 'Yes, please.' },
  { id: 'p_no', spanish: 'no', english: 'no / not', wordType: 'phrase', domain: 'greetings', world: 1, unlockShift: 1, partOfSpeechLabel: 'adverb', exampleEs: 'No, gracias.', exampleEn: 'No, thank you.' },

  // World 1 · Shift 8: Numbers 1–20
  { id: 'p_uno', spanish: 'uno', english: 'one', wordType: 'phrase', domain: 'numbers_time', world: 1, unlockShift: 8, partOfSpeechLabel: 'number', exampleEs: 'Un café, por favor.', exampleEn: 'One coffee, please.', extraForms: ['un', 'una'] },
  { id: 'p_dos', spanish: 'dos', english: 'two', wordType: 'phrase', domain: 'numbers_time', world: 1, unlockShift: 8, partOfSpeechLabel: 'number', exampleEs: 'Dos tazas de té.', exampleEn: 'Two cups of tea.' },
  { id: 'p_tres', spanish: 'tres', english: 'three', wordType: 'phrase', domain: 'numbers_time', world: 1, unlockShift: 8, partOfSpeechLabel: 'number', exampleEs: 'Tres mesas libres.', exampleEn: 'Three free tables.' },
  { id: 'p_cuatro', spanish: 'cuatro', english: 'four', wordType: 'phrase', domain: 'numbers_time', world: 1, unlockShift: 8, partOfSpeechLabel: 'number', exampleEs: 'Cuatro vasos de agua.', exampleEn: 'Four glasses of water.' },
  { id: 'p_cinco', spanish: 'cinco', english: 'five', wordType: 'phrase', domain: 'numbers_time', world: 1, unlockShift: 8, partOfSpeechLabel: 'number', exampleEs: 'Cinco manzanas.', exampleEn: 'Five apples.' },
  { id: 'p_diez', spanish: 'diez', english: 'ten', wordType: 'phrase', domain: 'numbers_time', world: 1, unlockShift: 8, partOfSpeechLabel: 'number', exampleEs: 'Diez minutos.', exampleEn: 'Ten minutes.' },
  { id: 'p_quince', spanish: 'quince', english: 'fifteen', wordType: 'phrase', domain: 'numbers_time', world: 1, unlockShift: 8, partOfSpeechLabel: 'number', exampleEs: 'Quince euros.', exampleEn: 'Fifteen euros.' },
  { id: 'p_veinte', spanish: 'veinte', english: 'twenty', wordType: 'phrase', domain: 'numbers_time', world: 1, unlockShift: 8, partOfSpeechLabel: 'number', exampleEs: 'Veinte sillas.', exampleEn: 'Twenty chairs.' },

  // World 1 · Shift 10: Basic Connectors
  { id: 'p_y', spanish: 'y', english: 'and', wordType: 'phrase', domain: 'connectors', world: 1, unlockShift: 10, partOfSpeechLabel: 'conjunction', exampleEs: 'Café y pan.', exampleEn: 'Coffee and bread.' },
  { id: 'p_con', spanish: 'con', english: 'with', wordType: 'phrase', domain: 'connectors', world: 1, unlockShift: 10, partOfSpeechLabel: 'preposition', exampleEs: 'Café con leche.', exampleEn: 'Coffee with milk.' },
  { id: 'p_sin', spanish: 'sin', english: 'without', wordType: 'phrase', domain: 'connectors', world: 1, unlockShift: 10, partOfSpeechLabel: 'preposition', exampleEs: 'Té sin azúcar.', exampleEn: 'Tea without sugar.' },

  // World 2 · Shift 11 & 13 & 16 & 17: Pronouns, Possessives, Locations
  { id: 'p_yo', spanish: 'yo', english: 'I', wordType: 'phrase', domain: 'grammar_words', world: 2, unlockShift: 11, partOfSpeechLabel: 'pronoun', exampleEs: 'Yo soy estudiante.', exampleEn: 'I am a student.' },
  { id: 'p_tu', spanish: 'tú', english: 'you (informal)', wordType: 'phrase', domain: 'grammar_words', world: 2, unlockShift: 11, partOfSpeechLabel: 'pronoun', exampleEs: 'Tú eres amable.', exampleEn: 'You are kind.' },
  { id: 'p_el', spanish: 'él', english: 'he', wordType: 'phrase', domain: 'grammar_words', world: 2, unlockShift: 11, partOfSpeechLabel: 'pronoun', exampleEs: 'Él es mi hermano.', exampleEn: 'He is my brother.' },
  { id: 'p_ella', spanish: 'ella', english: 'she', wordType: 'phrase', domain: 'grammar_words', world: 2, unlockShift: 11, partOfSpeechLabel: 'pronoun', exampleEs: 'Ella es médica.', exampleEn: 'She is a doctor.' },
  { id: 'p_nosotros', spanish: 'nosotros', english: 'we', wordType: 'phrase', domain: 'grammar_words', world: 2, unlockShift: 11, partOfSpeechLabel: 'pronoun', exampleEs: 'Nosotros estamos aquí.', exampleEn: 'We are here.', extraForms: ['nosotras'] },
  { id: 'p_ellos', spanish: 'ellos', english: 'they', wordType: 'phrase', domain: 'grammar_words', world: 2, unlockShift: 11, partOfSpeechLabel: 'pronoun', exampleEs: 'Ellos son amigos.', exampleEn: 'They are friends.', extraForms: ['ellas', 'ustedes'] },
  { id: 'p_mi', spanish: 'mi', english: 'my', wordType: 'phrase', domain: 'grammar_words', world: 2, unlockShift: 13, partOfSpeechLabel: 'possessive', exampleEs: 'Mi casa es grande.', exampleEn: 'My house is large.', extraForms: ['mis'] },
  { id: 'p_tu_pos', spanish: 'tu', english: 'your (informal)', wordType: 'phrase', domain: 'grammar_words', world: 2, unlockShift: 13, partOfSpeechLabel: 'possessive', exampleEs: 'Tu hermano está aquí.', exampleEn: 'Your brother is here.', extraForms: ['tus'] },
  { id: 'p_su', spanish: 'su', english: 'his / her / their / your', wordType: 'phrase', domain: 'grammar_words', world: 2, unlockShift: 13, partOfSpeechLabel: 'possessive', exampleEs: 'Su piso es nuevo.', exampleEn: 'Her apartment is new.', extraForms: ['sus'] },
  { id: 'p_nuestro', spanish: 'nuestro', english: 'our', wordType: 'phrase', domain: 'grammar_words', world: 2, unlockShift: 13, partOfSpeechLabel: 'possessive', exampleEs: 'Nuestra familia es grande.', exampleEn: 'Our family is big.', extraForms: ['nuestra', 'nuestros', 'nuestras'] },
  { id: 'p_aqui', spanish: 'aquí', english: 'here', wordType: 'phrase', domain: 'home', world: 2, unlockShift: 16, partOfSpeechLabel: 'adverb', exampleEs: 'La llave está aquí.', exampleEn: 'The key is here.' },
  { id: 'p_alli', spanish: 'allí', english: 'over there', wordType: 'phrase', domain: 'home', world: 2, unlockShift: 16, partOfSpeechLabel: 'adverb', exampleEs: 'El parque está allí.', exampleEn: 'The park is over there.' },
  { id: 'p_cerca', spanish: 'cerca', english: 'near / nearby', wordType: 'phrase', domain: 'home', world: 2, unlockShift: 16, partOfSpeechLabel: 'adverb', exampleEs: 'Vivo cerca de la plaza.', exampleEn: 'I live near the square.' },
  { id: 'p_lejos', spanish: 'lejos', english: 'far', wordType: 'phrase', domain: 'home', world: 2, unlockShift: 16, partOfSpeechLabel: 'adverb', exampleEs: 'El hospital está lejos.', exampleEn: 'The hospital is far.' },
  { id: 'p_mucho', spanish: 'mucho', english: 'a lot / many', wordType: 'phrase', domain: 'grammar_words', world: 2, unlockShift: 17, partOfSpeechLabel: 'quantifier', exampleEs: 'Hay mucha gente.', exampleEn: 'There are many people.', extraForms: ['mucha', 'muchos', 'muchas'] },
  { id: 'p_poco', spanish: 'poco', english: 'a little / few', wordType: 'phrase', domain: 'grammar_words', world: 2, unlockShift: 17, partOfSpeechLabel: 'quantifier', exampleEs: 'Hay pocos vasos.', exampleEn: 'There are few glasses.', extraForms: ['poca', 'pocos', 'pocas'] },

  // World 3 · Shift 21–22 & 27–28: Days, Time, Months, Frequency, Obligation
  { id: 'p_lunes', spanish: 'lunes', english: 'Monday', wordType: 'phrase', domain: 'numbers_time', world: 3, unlockShift: 21, partOfSpeechLabel: 'day', exampleEs: 'Trabajo el lunes.', exampleEn: 'I work on Monday.' },
  { id: 'p_martes', spanish: 'martes', english: 'Tuesday', wordType: 'phrase', domain: 'numbers_time', world: 3, unlockShift: 21, partOfSpeechLabel: 'day', exampleEs: 'El martes estudio.', exampleEn: 'On Tuesday I study.' },
  { id: 'p_miercoles', spanish: 'miércoles', english: 'Wednesday', wordType: 'phrase', domain: 'numbers_time', world: 3, unlockShift: 21, partOfSpeechLabel: 'day', exampleEs: 'Nos vemos el miércoles.', exampleEn: 'See you on Wednesday.' },
  { id: 'p_jueves', spanish: 'jueves', english: 'Thursday', wordType: 'phrase', domain: 'numbers_time', world: 3, unlockShift: 21, partOfSpeechLabel: 'day', exampleEs: 'El jueves voy al mercado.', exampleEn: 'On Thursday I go to the market.' },
  { id: 'p_viernes', spanish: 'viernes', english: 'Friday', wordType: 'phrase', domain: 'numbers_time', world: 3, unlockShift: 21, partOfSpeechLabel: 'day', exampleEs: 'Hoy es viernes.', exampleEn: 'Today is Friday.' },
  { id: 'p_sabado', spanish: 'sábado', english: 'Saturday', wordType: 'phrase', domain: 'numbers_time', world: 3, unlockShift: 21, partOfSpeechLabel: 'day', exampleEs: 'El sábado descanso.', exampleEn: 'On Saturday I rest.' },
  { id: 'p_domingo', spanish: 'domingo', english: 'Sunday', wordType: 'phrase', domain: 'numbers_time', world: 3, unlockShift: 21, partOfSpeechLabel: 'day', exampleEs: 'El domingo visito a mi familia.', exampleEn: 'On Sunday I visit my family.' },
  { id: 'p_hoy', spanish: 'hoy', english: 'today', wordType: 'phrase', domain: 'numbers_time', world: 3, unlockShift: 21, partOfSpeechLabel: 'time adverb', exampleEs: 'Hoy hace buen tiempo.', exampleEn: 'Today the weather is nice.' },
  { id: 'p_manana', spanish: 'mañana', english: 'tomorrow / morning', wordType: 'phrase', domain: 'numbers_time', world: 3, unlockShift: 21, partOfSpeechLabel: 'time adverb', exampleEs: 'Mañana trabajo temprano.', exampleEn: 'Tomorrow I work early.' },
  { id: 'p_ayer', spanish: 'ayer', english: 'yesterday', wordType: 'phrase', domain: 'numbers_time', world: 3, unlockShift: 21, partOfSpeechLabel: 'time adverb', exampleEs: 'Ayer compré pan.', exampleEn: 'Yesterday I bought bread.' },
  { id: 'p_enero', spanish: 'enero', english: 'January', wordType: 'phrase', domain: 'numbers_time', world: 3, unlockShift: 22, partOfSpeechLabel: 'month', exampleEs: 'En enero hace frío.', exampleEn: 'In January it is cold.' },
  { id: 'p_mayo', spanish: 'mayo', english: 'May', wordType: 'phrase', domain: 'numbers_time', world: 3, unlockShift: 22, partOfSpeechLabel: 'month', exampleEs: 'En mayo hay flores.', exampleEn: 'In May there are flowers.' },
  { id: 'p_julio', spanish: 'julio', english: 'July', wordType: 'phrase', domain: 'numbers_time', world: 3, unlockShift: 22, partOfSpeechLabel: 'month', exampleEs: 'Viajo en julio.', exampleEn: 'I travel in July.' },
  { id: 'p_octubre', spanish: 'octubre', english: 'October', wordType: 'phrase', domain: 'numbers_time', world: 3, unlockShift: 22, partOfSpeechLabel: 'month', exampleEs: 'Las clases empiezan en octubre.', exampleEn: 'Classes start in October.' },
  { id: 'p_media', spanish: 'y media', english: 'thirty (:30)', wordType: 'phrase', domain: 'numbers_time', world: 3, unlockShift: 22, partOfSpeechLabel: 'time phrase', exampleEs: 'Son las tres y media.', exampleEn: 'It is three thirty.', extraForms: ['media'] },
  { id: 'p_cuarto', spanish: 'y cuarto', english: 'quarter past (:15)', wordType: 'phrase', domain: 'numbers_time', world: 3, unlockShift: 22, partOfSpeechLabel: 'time phrase', exampleEs: 'Es la una y cuarto.', exampleEn: 'It is a quarter past one.', extraForms: ['cuarto'] },
  { id: 'p_temprano', spanish: 'temprano', english: 'early', wordType: 'phrase', domain: 'numbers_time', world: 3, unlockShift: 27, partOfSpeechLabel: 'adverb', exampleEs: 'Me levanto temprano.', exampleEn: 'I get up early.' },
  { id: 'p_siempre', spanish: 'siempre', english: 'always', wordType: 'phrase', domain: 'numbers_time', world: 3, unlockShift: 27, partOfSpeechLabel: 'frequency', exampleEs: 'Siempre tomo café.', exampleEn: 'I always drink coffee.' },
  { id: 'p_nunca', spanish: 'nunca', english: 'never', wordType: 'phrase', domain: 'numbers_time', world: 3, unlockShift: 27, partOfSpeechLabel: 'frequency', exampleEs: 'Nunca llego tarde.', exampleEn: 'I never arrive late.' },
  { id: 'p_a_veces', spanish: 'a veces', english: 'sometimes', wordType: 'phrase', domain: 'numbers_time', world: 3, unlockShift: 27, partOfSpeechLabel: 'frequency', exampleEs: 'A veces cocino en casa.', exampleEn: 'Sometimes I cook at home.' },
  { id: 'p_tener_que', spanish: 'tener que', english: 'to have to', wordType: 'phrase', domain: 'grammar_words', world: 3, unlockShift: 28, partOfSpeechLabel: 'obligation', exampleEs: 'Tengo que estudiar hoy.', exampleEn: 'I have to study today.' },
  { id: 'p_hay_que', spanish: 'hay que', english: 'one must / we need to', wordType: 'phrase', domain: 'grammar_words', world: 3, unlockShift: 28, partOfSpeechLabel: 'obligation', exampleEs: 'Hay que limpiar la mesa.', exampleEn: 'We need to clean the table.' },

  // World 4 · Shift 31, 35, 37, 38: Large Numbers, Demonstratives, Comparatives, Por/Para
  { id: 'p_cincuenta', spanish: 'cincuenta', english: 'fifty (50)', wordType: 'phrase', domain: 'numbers_time', world: 4, unlockShift: 31, partOfSpeechLabel: 'number', exampleEs: 'Cuesta cincuenta euros.', exampleEn: 'It costs fifty euros.' },
  { id: 'p_cien', spanish: 'cien', english: 'one hundred (100)', wordType: 'phrase', domain: 'numbers_time', world: 4, unlockShift: 31, partOfSpeechLabel: 'number', exampleEs: 'Son cien euros.', exampleEn: 'That is one hundred euros.', extraForms: ['ciento'] },
  { id: 'p_efectivo', spanish: 'efectivo', english: 'cash', wordType: 'phrase', domain: 'shopping', world: 4, unlockShift: 31, partOfSpeechLabel: 'noun phrase', exampleEs: 'Pago en efectivo.', exampleEn: 'I pay in cash.' },
  { id: 'p_este', spanish: 'este', english: 'this (masc.)', wordType: 'phrase', domain: 'grammar_words', world: 4, unlockShift: 35, partOfSpeechLabel: 'demonstrative', exampleEs: 'Este bolso es barato.', exampleEn: 'This bag is cheap.', extraForms: ['esta', 'estos', 'estas'] },
  { id: 'p_ese', spanish: 'ese', english: 'that (masc.)', wordType: 'phrase', domain: 'grammar_words', world: 4, unlockShift: 35, partOfSpeechLabel: 'demonstrative', exampleEs: 'Esa camisa es bonita.', exampleEn: 'That shirt is pretty.', extraForms: ['esa', 'esos', 'esas'] },
  { id: 'p_aquel', spanish: 'aquel', english: 'that over there', wordType: 'phrase', domain: 'grammar_words', world: 4, unlockShift: 35, partOfSpeechLabel: 'demonstrative', exampleEs: 'Aquella mesa está libre.', exampleEn: 'That table over there is free.', extraForms: ['aquella', 'aquellos', 'aquellas'] },
  { id: 'p_mejor', spanish: 'mejor', english: 'better / best', wordType: 'phrase', domain: 'grammar_words', world: 4, unlockShift: 37, partOfSpeechLabel: 'comparative', exampleEs: 'Este té es mejor.', exampleEn: 'This tea is better.' },
  { id: 'p_peor', spanish: 'peor', english: 'worse / worst', wordType: 'phrase', domain: 'grammar_words', world: 4, unlockShift: 37, partOfSpeechLabel: 'comparative', exampleEs: 'El tráfico está peor hoy.', exampleEn: 'Traffic is worse today.' },
  { id: 'p_por', spanish: 'por', english: 'for (exchange/reason/through)', wordType: 'phrase', domain: 'grammar_words', world: 4, unlockShift: 38, partOfSpeechLabel: 'preposition', exampleEs: 'Pagué veinte euros por el libro.', exampleEn: 'I paid 20 euros for the book.' },
  { id: 'p_para', spanish: 'para', english: 'for (recipient/goal/deadline)', wordType: 'phrase', domain: 'grammar_words', world: 4, unlockShift: 38, partOfSpeechLabel: 'preposition', exampleEs: 'Este regalo es para mi madre.', exampleEn: 'This gift is for my mother.' },

  // World 5 · Shift 42–43: Directions & Weather Expressions
  { id: 'p_izquierda', spanish: 'a la izquierda', english: 'to the left', wordType: 'phrase', domain: 'travel', world: 5, unlockShift: 42, partOfSpeechLabel: 'direction', exampleEs: 'Gira a la izquierda.', exampleEn: 'Turn left.', extraForms: ['izquierda'] },
  { id: 'p_derecha', spanish: 'a la derecha', english: 'to the right', wordType: 'phrase', domain: 'travel', world: 5, unlockShift: 42, partOfSpeechLabel: 'direction', exampleEs: 'La farmacia está a la derecha.', exampleEn: 'The pharmacy is on the right.', extraForms: ['derecha'] },
  { id: 'p_recto', spanish: 'todo recto', english: 'straight ahead', wordType: 'phrase', domain: 'travel', world: 5, unlockShift: 42, partOfSpeechLabel: 'direction', exampleEs: 'Sigue todo recto.', exampleEn: 'Go straight ahead.', extraForms: ['recto'] },
  { id: 'p_hace_sol', spanish: 'hace sol', english: 'it is sunny', wordType: 'phrase', domain: 'weather', world: 5, unlockShift: 43, partOfSpeechLabel: 'weather', exampleEs: 'Hoy hace sol en la ciudad.', exampleEn: 'Today it is sunny in the city.' },
  { id: 'p_hace_frio', spanish: 'hace frío', english: 'it is cold (weather)', wordType: 'phrase', domain: 'weather', world: 5, unlockShift: 43, partOfSpeechLabel: 'weather', exampleEs: 'En invierno hace frío.', exampleEn: 'In winter it is cold.' },
  { id: 'p_llueve', spanish: 'llueve', english: 'it rains / is raining', wordType: 'phrase', domain: 'weather', world: 5, unlockShift: 43, partOfSpeechLabel: 'weather', exampleEs: 'Llueve mucho en otoño.', exampleEn: 'It rains a lot in autumn.', extraForms: ['llover', 'llovía'] },

  // World 6 · Shift 53–54: Saber/Conocer & Indefinites
  { id: 'p_saber', spanish: 'saber', english: 'to know (facts / how to)', wordType: 'verb', domain: 'work_school', world: 6, unlockShift: 53, partOfSpeechLabel: 'verb', exampleEs: 'Yo sé cocinar bien.', exampleEn: 'I know how to cook well.', extraForms: ['sé', 'sabes', 'sabe', 'sabemos', 'saben'] },
  { id: 'p_conocer', spanish: 'conocer', english: 'to know (people / places)', wordType: 'verb', domain: 'work_school', world: 6, unlockShift: 53, partOfSpeechLabel: 'verb', exampleEs: 'Conozco Madrid.', exampleEn: 'I know Madrid.', extraForms: ['conozco', 'conoces', 'conoce', 'conocemos', 'conocen'] },
  { id: 'p_algo', spanish: 'algo', english: 'something', wordType: 'phrase', domain: 'grammar_words', world: 6, unlockShift: 54, partOfSpeechLabel: 'indefinite', exampleEs: '¿Quieres comer algo?', exampleEn: 'Do you want to eat something?' },
  { id: 'p_nada', spanish: 'nada', english: 'nothing', wordType: 'phrase', domain: 'grammar_words', world: 6, unlockShift: 54, partOfSpeechLabel: 'negative', exampleEs: 'No tengo nada.', exampleEn: 'I have nothing.' },
  { id: 'p_alguien', spanish: 'alguien', english: 'someone', wordType: 'phrase', domain: 'grammar_words', world: 6, unlockShift: 54, partOfSpeechLabel: 'indefinite', exampleEs: 'Hay alguien en la puerta.', exampleEn: 'Someone is at the door.' },
  { id: 'p_nadie', spanish: 'nadie', english: 'nobody / no one', wordType: 'phrase', domain: 'grammar_words', world: 6, unlockShift: 54, partOfSpeechLabel: 'negative', exampleEs: 'No vino nadie hoy.', exampleEn: 'Nobody came today.' },
  { id: 'p_tambien', spanish: 'también', english: 'also / too', wordType: 'phrase', domain: 'connectors', world: 6, unlockShift: 54, partOfSpeechLabel: 'adverb', exampleEs: 'Yo también estudio español.', exampleEn: 'I also study Spanish.' },
  { id: 'p_tampoco', spanish: 'tampoco', english: 'neither / not either', wordType: 'phrase', domain: 'connectors', world: 6, unlockShift: 54, partOfSpeechLabel: 'adverb', exampleEs: 'Yo tampoco tengo coche.', exampleEn: 'I do not have a car either.' },

  // World 7 · Shift 62 & 66: Past Time Markers
  { id: 'p_anoche', spanish: 'anoche', english: 'last night', wordType: 'phrase', domain: 'numbers_time', world: 7, unlockShift: 62, partOfSpeechLabel: 'time marker', exampleEs: 'Anoche vi una película.', exampleEn: 'Last night I watched a movie.' },
  { id: 'p_semana_pasada', spanish: 'la semana pasada', english: 'last week', wordType: 'phrase', domain: 'numbers_time', world: 7, unlockShift: 62, partOfSpeechLabel: 'time marker', exampleEs: 'La semana pasada viajé en tren.', exampleEn: 'Last week I traveled by train.', extraForms: ['pasada', 'pasado'] },
  { id: 'p_todavia', spanish: 'todavía', english: 'still / yet', wordType: 'phrase', domain: 'numbers_time', world: 7, unlockShift: 66, partOfSpeechLabel: 'adverb', exampleEs: 'Todavía no ha llegado.', exampleEn: 'He still has not arrived.' },
  { id: 'p_ya', spanish: 'ya', english: 'already', wordType: 'phrase', domain: 'numbers_time', world: 7, unlockShift: 66, partOfSpeechLabel: 'adverb', exampleEs: 'Ya he terminado la tarea.', exampleEn: 'I have already finished the homework.' },

  // World 8 · Shift 74: Discourse Connectors
  { id: 'p_porque', spanish: 'porque', english: 'because', wordType: 'phrase', domain: 'connectors', world: 8, unlockShift: 74, partOfSpeechLabel: 'connector', exampleEs: 'Descanso porque estoy cansado.', exampleEn: 'I rest because I am tired.' },
  { id: 'p_por_eso', spanish: 'por eso', english: 'therefore / so', wordType: 'phrase', domain: 'connectors', world: 8, unlockShift: 74, partOfSpeechLabel: 'connector', exampleEs: 'Llueve mucho; por eso voy en metro.', exampleEn: 'It is raining hard; so I take the subway.' },
  { id: 'p_pero', spanish: 'pero', english: 'but', wordType: 'phrase', domain: 'connectors', world: 8, unlockShift: 74, partOfSpeechLabel: 'connector', exampleEs: 'Es pequeño, pero bonito.', exampleEn: 'It is small, but pretty.' },
  { id: 'p_sin_embargo', spanish: 'sin embargo', english: 'however', wordType: 'phrase', domain: 'connectors', world: 8, unlockShift: 74, partOfSpeechLabel: 'connector', exampleEs: 'Es tarde; sin embargo seguimos abiertos.', exampleEn: 'It is late; however we stay open.' },
  { id: 'p_ademas', spanish: 'además', english: 'in addition / besides', wordType: 'phrase', domain: 'connectors', world: 8, unlockShift: 74, partOfSpeechLabel: 'connector', exampleEs: 'Además, el café es barato.', exampleEn: 'Besides, the coffee is cheap.' },
  { id: 'p_aunque', spanish: 'aunque', english: 'although / even though', wordType: 'phrase', domain: 'connectors', world: 8, unlockShift: 74, partOfSpeechLabel: 'connector', exampleEs: 'Salimos aunque hace frío.', exampleEn: 'We go out even though it is cold.' },
  { id: 'p_mientras', spanish: 'mientras', english: 'while', wordType: 'phrase', domain: 'connectors', world: 8, unlockShift: 74, partOfSpeechLabel: 'connector', exampleEs: 'Mientras cocinaba, sonó el teléfono.', exampleEn: 'While I was cooking, the phone rang.' },
];
