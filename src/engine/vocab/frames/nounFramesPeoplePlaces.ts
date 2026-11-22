import type { ContextualFrame } from '../specialNounFrames';

export const NOUN_FRAMES_PEOPLE_PLACES: Record<
  string,
  Array<() => Omit<ContextualFrame, 'mode' | 'choices' | 'scrambleTokens'>>
> = {
  nx_nube: [
    () => ({
      frameId: 'sp_nx_nube_1',
      englishPrompt: 'There is a big cloud in the sky. (cloud)',
      spanishPrompt: 'Hay una ___ grande en el cielo.',
      correctAnswer: 'nube',
      explanation: '"Nube" means "cloud".',
    }),
  ],
  nx_primavera: [
    () => ({
      frameId: 'sp_nx_primavera_1',
      englishPrompt: 'In spring the weather is nice. (spring)',
      spanishPrompt: 'En ___ hace buen tiempo.',
      correctAnswer: 'primavera',
      explanation: '"Primavera" means "spring".',
    }),
  ],
  nx_verano: [
    () => ({
      frameId: 'sp_nx_verano_1',
      englishPrompt: 'In summer it is very hot. (summer)',
      spanishPrompt: 'En ___ hace mucho calor.',
      correctAnswer: 'verano',
      explanation: '"Verano" means "summer".',
    }),
  ],
  nx_otono: [
    () => ({
      frameId: 'sp_nx_otono_1',
      englishPrompt: 'In autumn it rains often. (autumn)',
      spanishPrompt: 'En ___ llueve mucho.',
      correctAnswer: 'otoño',
      strictAccent: true,
      explanation: '"Otoño" means "autumn / fall".',
    }),
  ],
  nx_invierno: [
    () => ({
      frameId: 'sp_nx_invierno_1',
      englishPrompt: 'In winter we drink hot tea. (winter)',
      spanishPrompt: 'En ___ bebemos té caliente.',
      correctAnswer: 'invierno',
      explanation: '"Invierno" means "winter".',
    }),
  ],
  nx_fiebre: [
    () => ({
      frameId: 'sp_nx_fiebre_1',
      englishPrompt: 'I cannot work because I have a fever. (fever)',
      spanishPrompt: 'No puedo trabajar porque tengo ___.',
      correctAnswer: 'fiebre',
      explanation: '"Fiebre" means "fever".',
    }),
  ],
  nx_dolor: [
    () => ({
      frameId: 'sp_nx_dolor_1',
      englishPrompt: 'I have a strong pain today. (pain / ache)',
      spanishPrompt: 'Hoy tengo mucho ___.',
      correctAnswer: 'dolor',
      explanation: '"Dolor" means "pain / ache".',
    }),
  ],
  nx_cabeza: [
    () => ({
      frameId: 'sp_nx_cabeza_1',
      englishPrompt: 'My head hurts a lot today. (head)',
      spanishPrompt: 'Hoy me duele mucho la ___.',
      correctAnswer: 'cabeza',
      explanation: '"Cabeza" means "head".',
    }),
  ],
  nx_estomago: [
    () => ({
      frameId: 'sp_nx_estomago_1',
      englishPrompt: 'My stomach hurts after eating. (stomach)',
      spanishPrompt: 'Me duele el ___ después de comer.',
      correctAnswer: 'estómago',
      explanation: '"Estómago" means "stomach".',
    }),
  ],
  nx_garganta: [
    () => ({
      frameId: 'sp_nx_garganta_1',
      englishPrompt: 'My throat hurts; I want warm tea. (throat)',
      spanishPrompt: 'Me duele la ___; quiero té caliente.',
      correctAnswer: 'garganta',
      explanation: '"Garganta" means "throat".',
    }),
  ],
  nx_espalda: [
    () => ({
      frameId: 'sp_nx_espalda_1',
      englishPrompt: 'My back hurts today. (back)',
      spanishPrompt: 'Hoy me duele la ___.',
      correctAnswer: 'espalda',
      explanation: '"Espalda" means "back".',
    }),
  ],
  nx_pie: [
    () => ({
      frameId: 'sp_nx_pie_1',
      englishPrompt: 'My foot hurts after walking. (foot)',
      spanishPrompt: 'Me duele el ___ después de caminar.',
      correctAnswer: 'pie',
      explanation: '"Pie" means "foot".',
    }),
  ],
  nx_mano: [
    () => ({
      frameId: 'sp_nx_mano_1',
      englishPrompt: 'I wash my hands before cooking. (hands)',
      spanishPrompt: 'Me lavo las ___ antes de cocinar.',
      correctAnswer: 'manos',
      acceptedAlternatives: ['mano'],
      explanation: '"La mano / las manos" means "hand / hands" (feminine!).',
    }),
  ],
  nx_mes: [
    () => ({
      frameId: 'sp_nx_mes_1',
      englishPrompt: 'March is the third month of the year. (month)',
      spanishPrompt: 'Marzo es el tercer ___ del año.',
      correctAnswer: 'mes',
      explanation: '"Mes" means "month" (plural: "meses").',
    }),
  ],
  nx_ano: [
    () => ({
      frameId: 'sp_nx_ano_1',
      englishPrompt: 'Next year we are traveling to Spain. (year)',
      spanishPrompt: 'El próximo ___ viajamos a España.',
      correctAnswer: 'año',
      strictAccent: true,
      explanation: '"Año" means "year".',
    }),
  ],
  nx_estacion_ano: [
    () => ({
      frameId: 'sp_nx_estacion_ano_1',
      englishPrompt: 'Spring is my favorite season. (season)',
      spanishPrompt: 'La primavera es mi ___ favorita.',
      correctAnswer: 'estación',
      explanation: '"La estación" means "season" (and also "station").',
    }),
  ],
  nx_hambre: [
    () => ({
      frameId: 'sp_nx_hambre_1',
      englishPrompt: 'I am very hungry right now! (hunger)',
      spanishPrompt: '¡Tengo mucha ___ ahora mismo!',
      correctAnswer: 'hambre',
      explanation: '"Tener hambre" means "to be hungry" (feminine noun taking "el hambre" / "mucha hambre").',
    }),
  ],
  nx_sed: [
    () => ({
      frameId: 'sp_nx_sed_1',
      englishPrompt: 'We are thirsty after running. (thirst)',
      spanishPrompt: 'Tenemos mucha ___ después de correr.',
      correctAnswer: 'sed',
      explanation: '"Tener sed" means "to be thirsty".',
    }),
  ],
  nx_sueno: [
    () => ({
      frameId: 'sp_nx_sueno_1',
      englishPrompt: 'It is late and I am sleepy. (sleepiness)',
      spanishPrompt: 'Es tarde y tengo mucho ___.',
      correctAnswer: 'sueño',
      strictAccent: true,
      explanation: '"Tener sueño" means "to be sleepy".',
    }),
  ],
  nx_miedo: [
    () => ({
      frameId: 'sp_nx_miedo_1',
      englishPrompt: 'Do not be afraid! (fear)',
      spanishPrompt: '¡No tengas ___!',
      correctAnswer: 'miedo',
      explanation: '"Tener miedo" means "to be afraid".',
    }),
  ],
  nx_prisa: [
    () => ({
      frameId: 'sp_nx_prisa_1',
      englishPrompt: 'Let us walk fast; I am in a hurry. (hurry)',
      spanishPrompt: 'Caminemos rápido; tengo mucha ___.',
      correctAnswer: 'prisa',
      explanation: '"Tener prisa" means "to be in a hurry".',
    }),
  ],
  nx_razon: [
    () => ({
      frameId: 'sp_nx_razon_1',
      englishPrompt: 'Yes, you are right about the schedule. (right / reason)',
      spanishPrompt: 'Sí, tienes ___ con el horario.',
      correctAnswer: 'razón',
      explanation: '"Tener razón" means "to be right".',
    }),
  ],
  nx_suerte: [
    () => ({
      frameId: 'sp_nx_suerte_1',
      englishPrompt: 'Good luck on the exam today! (luck)',
      spanishPrompt: '¡Mucha ___ en el examen hoy!',
      correctAnswer: 'suerte',
      explanation: '"Suerte" means "luck" (e.g., "¡Buena suerte!").',
    }),
  ],
  nx_calor: [
    () => ({
      frameId: 'sp_nx_calor_1',
      englishPrompt: 'In August it is very hot here. (heat)',
      spanishPrompt: 'En agosto hace mucho ___ aquí.',
      correctAnswer: 'calor',
      explanation: '"Hacer calor" (weather) and "tener calor" (a person) use "calor".',
    }),
  ],
  nx_reunion: [
    () => ({
      frameId: 'sp_nx_reunion_1',
      englishPrompt: 'We have a meeting at ten o’clock. (meeting)',
      spanishPrompt: 'Tenemos una ___ a las diez.',
      correctAnswer: 'reunión',
      explanation: '"Reunión" means "meeting".',
    }),
  ],
  nx_correo: [
    () => ({
      frameId: 'sp_nx_correo_1',
      englishPrompt: 'I sent an email to my boss. (email)',
      spanishPrompt: 'Envié un ___ a mi jefa.',
      correctAnswer: 'correo',
      explanation: '"Correo" means "email / mail".',
    }),
  ],
  nx_clase: [
    () => ({
      frameId: 'sp_nx_clase_1',
      englishPrompt: 'Spanish class starts at nine. (class)',
      spanishPrompt: 'La ___ de español empieza a las nueve.',
      correctAnswer: 'clase',
      explanation: '"La clase" means "class".',
    }),
  ],
  nx_examen: [
    () => ({
      frameId: 'sp_nx_examen_1',
      englishPrompt: 'Tomorrow I have an important exam. (exam)',
      spanishPrompt: 'Mañana tengo un ___ importante.',
      correctAnswer: 'examen',
      explanation: '"Examen" means "exam".',
    }),
  ],
  nx_tarea: [
    () => ({
      frameId: 'sp_nx_tarea_1',
      englishPrompt: 'I finished my homework before dinner. (homework / task)',
      spanishPrompt: 'Terminé mi ___ antes de cenar.',
      correctAnswer: 'tarea',
      explanation: '"La tarea" means "homework / task".',
    }),
  ],
  nx_pregunta: [
    () => ({
      frameId: 'sp_nx_pregunta_1',
      englishPrompt: 'Excuse me, I have a question. (question)',
      spanishPrompt: 'Perdón, tengo una ___.',
      correctAnswer: 'pregunta',
      explanation: '"Una pregunta" means "a question".',
    }),
  ],
  nx_respuesta: [
    () => ({
      frameId: 'sp_nx_respuesta_1',
      englishPrompt: 'Do you know the correct answer? (answer)',
      spanishPrompt: '¿Sabes la ___ correcta?',
      correctAnswer: 'respuesta',
      explanation: '"La respuesta" means "the answer / reply".',
    }),
  ],
  nx_horario: [
    () => ({
      frameId: 'sp_nx_horario_1',
      englishPrompt: 'Look at the new train schedule. (schedule)',
      spanishPrompt: 'Mira el ___ nuevo del tren.',
      correctAnswer: 'horario',
      explanation: '"El horario" means "schedule / timetable".',
    }),
  ],
  nx_pelicula: [
    () => ({
      frameId: 'sp_nx_pelicula_1',
      englishPrompt: 'Tonight we are watching a Spanish movie. (movie)',
      spanishPrompt: 'Esta noche vemos una ___ española.',
      correctAnswer: 'película',
      explanation: '"La película" means "movie / film".',
    }),
  ],
  nx_musica: [
    () => ({
      frameId: 'sp_nx_musica_1',
      englishPrompt: 'I love listening to live music. (music)',
      spanishPrompt: 'Me encanta escuchar ___ en vivo.',
      correctAnswer: 'música',
      explanation: '"La música" means "music".',
    }),
  ],
};
