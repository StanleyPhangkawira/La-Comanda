import type { ContextualFrame } from '../specialNounFrames';

export const NOUN_FRAMES_OBJECTS_ABSTRACT: Record<
  string,
  Array<() => Omit<ContextualFrame, 'mode' | 'choices' | 'scrambleTokens'>>
> = {
  nx_deporte: [
    () => ({
      frameId: 'sp_nx_deporte_1',
      englishPrompt: 'They play sports every weekend. (sports)',
      spanishPrompt: 'Ellos hacen ___ cada fin de semana.',
      correctAnswer: 'deporte',
      explanation: '"Hacer deporte" means "to play / do sports".',
    }),
  ],
  nx_futbol: [
    () => ({
      frameId: 'sp_nx_futbol_1',
      englishPrompt: 'On Sundays we watch soccer together. (soccer)',
      spanishPrompt: 'Los domingos vemos un partido de ___.',
      correctAnswer: 'fútbol',
      explanation: '"Fútbol" means "soccer / football".',
    }),
  ],
  nx_fiesta: [
    () => ({
      frameId: 'sp_nx_fiesta_1',
      englishPrompt: 'There is a party at our house on Saturday. (party)',
      spanishPrompt: 'El sábado hay una ___ en nuestra casa.',
      correctAnswer: 'fiesta',
      explanation: '"La fiesta" means "party".',
    }),
  ],
  nx_concierto: [
    () => ({
      frameId: 'sp_nx_concierto_1',
      englishPrompt: 'We bought tickets for the concert. (concert)',
      spanishPrompt: 'Compramos entradas para el ___.',
      correctAnswer: 'concierto',
      explanation: '"El concierto" means "concert".',
    }),
  ],
  nx_gafas: [
    () => ({
      frameId: 'sp_nx_gafas_1',
      englishPrompt: 'I need my glasses to read the menu. (glasses)',
      spanishPrompt: 'Necesito mis ___ para leer la carta.',
      correctAnswer: 'gafas',
      acceptedAlternatives: ['lentes', 'anteojos'],
      explanation: '"Las gafas" (or "lentes / anteojos") means "glasses".',
    }),
  ],
  nx_algodon: [
    () => ({
      frameId: 'sp_nx_algodon_1',
      englishPrompt: 'This shirt is made of soft cotton. (cotton)',
      spanishPrompt: 'Esta camisa es de ___ suave.',
      correctAnswer: 'algodón',
      explanation: '"De algodón" means "made of cotton".',
    }),
  ],
  nx_lana: [
    () => ({
      frameId: 'sp_nx_lana_1',
      englishPrompt: 'In winter I wear a wool sweater. (wool)',
      spanishPrompt: 'En invierno llevo un jersey de ___.',
      correctAnswer: 'lana',
      explanation: '"De lana" means "made of wool".',
    }),
  ],
  nx_cuero: [
    () => ({
      frameId: 'sp_nx_cuero_1',
      englishPrompt: 'These boots are made of leather. (leather)',
      spanishPrompt: 'Estas botas son de ___.',
      correctAnswer: 'cuero',
      explanation: '"De cuero" means "made of leather".',
    }),
  ],
  nx_madera: [
    () => ({
      frameId: 'sp_nx_madera_1',
      englishPrompt: 'The big table is made of wood. (wood)',
      spanishPrompt: 'La mesa grande es de ___.',
      correctAnswer: 'madera',
      explanation: '"De madera" means "made of wood".',
    }),
  ],
  nx_ojo: [
    () => ({
      frameId: 'sp_nx_ojo_1',
      englishPrompt: 'She has brown eyes. (eyes)',
      spanishPrompt: 'Ella tiene los ___ marrones.',
      correctAnswer: 'ojos',
      acceptedAlternatives: ['ojo'],
      explanation: '"El ojo / los ojos" means "eye / eyes".',
    }),
  ],
  nx_boca: [
    () => ({
      frameId: 'sp_nx_boca_1',
      englishPrompt: 'The dentist checks my mouth today. (mouth)',
      spanishPrompt: 'El dentista mira mi ___ hoy.',
      correctAnswer: 'boca',
      explanation: '"La boca" means "mouth".',
    }),
  ],
  nx_nariz: [
    () => ({
      frameId: 'sp_nx_nariz_1',
      englishPrompt: 'My nose is cold from the winter wind. (nose)',
      spanishPrompt: 'Tengo la ___ fría por el viento.',
      correctAnswer: 'nariz',
      explanation: '"La nariz" means "nose".',
    }),
  ],
  nx_oreja: [
    () => ({
      frameId: 'sp_nx_oreja_1',
      englishPrompt: 'My left ear hurts a little today. (ear)',
      spanishPrompt: 'Hoy me duele la ___ izquierda.',
      correctAnswer: 'oreja',
      explanation: '"La oreja" means "(outer) ear".',
    }),
  ],
  nx_brazo: [
    () => ({
      frameId: 'sp_nx_brazo_1',
      englishPrompt: 'My arm hurts after carrying the suitcase. (arm)',
      spanishPrompt: 'Me duele el ___ después de llevar la maleta.',
      correctAnswer: 'brazo',
      explanation: '"El brazo" means "arm".',
    }),
  ],
  nx_pierna: [
    () => ({
      frameId: 'sp_nx_pierna_1',
      englishPrompt: 'My legs hurt after walking so much. (legs)',
      spanishPrompt: 'Me duelen las ___ después de caminar tanto.',
      correctAnswer: 'piernas',
      acceptedAlternatives: ['pierna'],
      explanation: '"La pierna / las piernas" means "leg / legs".',
    }),
  ],
  nx_corazon: [
    () => ({
      frameId: 'sp_nx_corazon_1',
      englishPrompt: 'Exercise is very good for the heart. (heart)',
      spanishPrompt: 'El deporte es muy bueno para el ___.',
      correctAnswer: 'corazón',
      explanation: '"El corazón" means "heart".',
    }),
  ],
  nx_gripe: [
    () => ({
      frameId: 'sp_nx_gripe_1',
      englishPrompt: 'She stayed home because she has the flu. (flu)',
      spanishPrompt: 'Se quedó en casa porque tiene ___.',
      correctAnswer: 'gripe',
      explanation: '"La gripe" means "the flu".',
    }),
  ],
  nx_resfriado: [
    () => ({
      frameId: 'sp_nx_resfriado_1',
      englishPrompt: 'With this cold, I drink hot tea with honey. (cold [illness])',
      spanishPrompt: 'Con este ___, tomo té caliente.',
      correctAnswer: 'resfriado',
      explanation: '"El resfriado" means "a cold (illness)".',
    }),
  ],
  nx_pastilla: [
    () => ({
      frameId: 'sp_nx_pastilla_1',
      englishPrompt: 'Take one pill after breakfast. (pill)',
      spanishPrompt: 'Toma una ___ después del desayuno.',
      correctAnswer: 'pastilla',
      explanation: '"La pastilla" means "pill / tablet".',
    }),
  ],
  nx_cita: [
    () => ({
      frameId: 'sp_nx_cita_1',
      englishPrompt: 'I have an appointment with the doctor at four. (appointment)',
      spanishPrompt: 'Tengo una ___ con el médico a las cuatro.',
      correctAnswer: 'cita',
      explanation: '"Una cita" means "an appointment / date".',
    }),
  ],
  nx_viaje: [
    () => ({
      frameId: 'sp_nx_viaje_1',
      englishPrompt: 'Have a great trip to Madrid! (trip)',
      spanishPrompt: '¡Buen ___ a Madrid!',
      correctAnswer: 'viaje',
      explanation: '"El viaje" means "trip / journey".',
    }),
  ],
  nx_cielo: [
    () => ({
      frameId: 'sp_nx_cielo_1',
      englishPrompt: 'Today the sky is very blue. (sky)',
      spanishPrompt: 'Hoy el ___ está muy azul.',
      correctAnswer: 'cielo',
      explanation: '"El cielo" means "sky".',
    }),
  ],
  nx_estrella: [
    () => ({
      frameId: 'sp_nx_estrella_1',
      englishPrompt: 'At night you can see many stars. (stars)',
      spanishPrompt: 'Por la noche se ven muchas ___.',
      correctAnswer: 'estrellas',
      acceptedAlternatives: ['estrella'],
      explanation: '"La estrella / las estrellas" means "star / stars".',
    }),
  ],
  nx_proyecto: [
    () => ({
      frameId: 'sp_nx_proyecto_1',
      englishPrompt: 'We are going to finish this project tomorrow. (project)',
      spanishPrompt: 'Mañana terminaremos este ___.',
      correctAnswer: 'proyecto',
      explanation: '"El proyecto" means "project".',
    }),
  ],
  nx_sueldo: [
    () => ({
      frameId: 'sp_nx_sueldo_1',
      englishPrompt: 'The new job offers a good salary. (salary)',
      spanishPrompt: 'El trabajo nuevo ofrece un buen ___.',
      correctAnswer: 'sueldo',
      explanation: '"El sueldo" means "salary / wage".',
    }),
  ],
  nx_entrevista: [
    () => ({
      frameId: 'sp_nx_entrevista_1',
      englishPrompt: 'Tomorrow I have a job interview. (interview)',
      spanishPrompt: 'Mañana tengo una ___ de trabajo.',
      correctAnswer: 'entrevista',
      explanation: '"Una entrevista" means "an interview".',
    }),
  ],
  nx_carrera: [
    () => ({
      frameId: 'sp_nx_carrera_1',
      englishPrompt: 'She studied a university degree in Madrid. (degree / career)',
      spanishPrompt: 'Ella estudió una ___ universitaria en Madrid.',
      correctAnswer: 'carrera',
      explanation: '"La carrera" means "degree / career / race".',
    }),
  ],
  nx_vacaciones: [
    () => ({
      frameId: 'sp_nx_vacaciones_1',
      englishPrompt: 'In July we go on vacation to the beach. (vacation)',
      spanishPrompt: 'En julio vamos de ___ a la playa.',
      correctAnswer: 'vacaciones',
      explanation: '"Las vacaciones" (plural) means "vacation / holidays".',
    }),
  ],
  nx_recuerdo: [
    () => ({
      frameId: 'sp_nx_recuerdo_1',
      englishPrompt: 'That trip left us a wonderful memory. (memory / souvenir)',
      spanishPrompt: 'Ese viaje nos dejó un ___ bonito.',
      correctAnswer: 'recuerdo',
      explanation: '"Un recuerdo" means "a memory / souvenir".',
    }),
  ],
  nx_costumbre: [
    () => ({
      frameId: 'sp_nx_costumbre_1',
      englishPrompt: 'Drinking coffee after lunch is a local custom. (custom / habit)',
      spanishPrompt: 'Tomar café después de comer es una ___ aquí.',
      correctAnswer: 'costumbre',
      explanation: '"La costumbre" means "custom / habit".',
    }),
  ],
  nx_cumpleanos: [
    () => ({
      frameId: 'sp_nx_cumpleanos_1',
      englishPrompt: 'Tomorrow is my sister’s birthday! (birthday)',
      spanishPrompt: '¡Mañana es el ___ de mi hermana!',
      correctAnswer: 'cumpleaños',
      strictAccent: true,
      explanation: '"El cumpleaños" means "birthday" (invariable in singular and plural).',
    }),
  ],
};
