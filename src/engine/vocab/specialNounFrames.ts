export interface ContextualFrame {
  frameId: string;
  mode: 'CLOZE' | 'FOUR_CHOICE' | 'SCRAMBLE';
  englishPrompt: string;
  spanishPrompt: string;
  correctAnswer: string;
  acceptedAlternatives?: string[];
  choices?: string[];
  scrambleTokens?: string[];
  strictAccent?: boolean;
  explanation: string;
}

export const SPECIAL_NOUN_FRAMES: Record<
  string,
  Array<() => Omit<ContextualFrame, 'mode' | 'choices' | 'scrambleTokens'>>
> = {
  nx_semana: [
    () => ({
      frameId: 'sp_nx_semana_1',
      englishPrompt: 'I work five days every week. (week)',
      spanishPrompt: 'Trabajo cinco días cada ___.',
      correctAnswer: 'semana',
      explanation: '"Semana" means "week".',
    }),
    () => ({
      frameId: 'sp_nx_semana_2',
      englishPrompt: 'This week I have a lot of work. (week)',
      spanishPrompt: 'Esta ___ tengo mucho trabajo.',
      correctAnswer: 'semana',
      explanation: '"Esta semana" means "this week".',
    }),
  ],
  nx_dia: [
    () => ({
      frameId: 'sp_nx_dia_1',
      englishPrompt: 'Today is a very nice day! (day)',
      spanishPrompt: '¡Hoy es un ___ muy bonito!',
      correctAnswer: 'día',
      strictAccent: true,
      explanation: '"Día" means "day" (masculine despite ending in -a!).',
    }),
    () => ({
      frameId: 'sp_nx_dia_2',
      englishPrompt: 'I drink coffee every day. (day)',
      spanishPrompt: 'Tomo café cada ___.',
      correctAnswer: 'día',
      strictAccent: true,
      explanation: '"Cada día" means "every day".',
    }),
  ],
  nx_hora: [
    () => ({
      frameId: 'sp_nx_hora_1',
      englishPrompt: 'What time is it right now? (time / hour)',
      spanishPrompt: '¿Qué ___ es ahora?',
      correctAnswer: 'hora',
      explanation: '"¿Qué hora es?" asks "What time is it?"',
    }),
  ],
  nx_minuto: [
    () => ({
      frameId: 'sp_nx_minuto_1',
      englishPrompt: 'Just one minute, please. (minute)',
      spanishPrompt: 'Un ___, por favor.',
      correctAnswer: 'minuto',
      explanation: '"Minuto" means "minute".',
    }),
  ],
  nx_tarde: [
    () => ({
      frameId: 'sp_nx_tarde_1',
      englishPrompt: 'We study Spanish in the afternoon. (afternoon)',
      spanishPrompt: 'Estudiamos español por la ___.',
      correctAnswer: 'tarde',
      explanation: '"Por la tarde" means "in the afternoon".',
    }),
  ],
  nx_noche: [
    () => ({
      frameId: 'sp_nx_noche_1',
      englishPrompt: 'My family eats dinner at night. (night)',
      spanishPrompt: 'Mi familia cena por la ___.',
      correctAnswer: 'noche',
      explanation: '"Por la noche" means "at night".',
    }),
  ],
  nx_manana_n: [
    () => ({
      frameId: 'sp_nx_manana_n_1',
      englishPrompt: 'I work in the morning. (morning)',
      spanishPrompt: 'Trabajo por la ___.',
      correctAnswer: 'mañana',
      strictAccent: true,
      explanation: '"Por la mañana" means "in the morning".',
    }),
  ],
  nx_vez: [
    () => ({
      frameId: 'sp_nx_vez_1',
      englishPrompt: 'One more time, please. (time / occasion)',
      spanishPrompt: 'Otra ___, por favor.',
      correctAnswer: 'vez',
      explanation: '"Otra vez" means "again / one more time".',
    }),
  ],
  nx_momento: [
    () => ({
      frameId: 'sp_nx_momento_1',
      englishPrompt: 'Wait a moment, please. (moment)',
      spanishPrompt: 'Espera un ___, por favor.',
      correctAnswer: 'momento',
      explanation: '"Un momento" means "a moment".',
    }),
  ],
  nx_cosa: [
    () => ({
      frameId: 'sp_nx_cosa_1',
      englishPrompt: 'This thing is very important. (thing)',
      spanishPrompt: 'Esta ___ es muy importante.',
      correctAnswer: 'cosa',
      explanation: '"La cosa" means "the thing".',
    }),
  ],
  nx_nombre: [
    () => ({
      frameId: 'sp_nx_nombre_1',
      englishPrompt: 'Write your name here, please. (name)',
      spanishPrompt: 'Escribe tu ___ aquí, por favor.',
      correctAnswer: 'nombre',
      explanation: '"El nombre" means "name".',
    }),
  ],
  nx_gente: [
    () => ({
      frameId: 'sp_nx_gente_1',
      englishPrompt: 'There are many people in the café today. (people)',
      spanishPrompt: 'Hoy hay mucha ___ en el café.',
      correctAnswer: 'gente',
      explanation: '"La gente" means "people" and takes feminine singular agreement.',
    }),
  ],
  nx_mundo: [
    () => ({
      frameId: 'sp_nx_mundo_1',
      englishPrompt: 'I want to travel around the whole world. (world)',
      spanishPrompt: 'Quiero viajar por todo el ___.',
      correctAnswer: 'mundo',
      explanation: '"El mundo" means "the world".',
    }),
  ],
  nx_verdad: [
    () => ({
      frameId: 'sp_nx_verdad_1',
      englishPrompt: 'Always tell the truth. (truth)',
      spanishPrompt: 'Di siempre la ___.',
      correctAnswer: 'verdad',
      explanation: '"La verdad" means "the truth".',
    }),
  ],
  nx_color: [
    () => ({
      frameId: 'sp_nx_color_1',
      englishPrompt: 'What is your favorite color? (color)',
      spanishPrompt: '¿Cuál es tu ___ favorito?',
      correctAnswer: 'color',
      explanation: '"El color" means "color".',
    }),
  ],
  nx_salud: [
    () => ({
      frameId: 'sp_nx_salud_1',
      englishPrompt: 'Good food is important for health. (health)',
      spanishPrompt: 'La buena comida es importante para la ___.',
      correctAnswer: 'salud',
      explanation: '"La salud" means "health".',
    }),
  ],
  nx_cuerpo: [
    () => ({
      frameId: 'sp_nx_cuerpo_1',
      englishPrompt: 'Exercise is good for the body. (body)',
      spanishPrompt: 'El deporte es bueno para el ___.',
      correctAnswer: 'cuerpo',
      explanation: '"El cuerpo" means "body".',
    }),
  ],
  nx_idioma: [
    () => ({
      frameId: 'sp_nx_idioma_1',
      englishPrompt: 'Spanish is a very useful language. (language)',
      spanishPrompt: 'El español es un ___ muy útil.',
      correctAnswer: 'idioma',
      explanation: '"El idioma" means "language" (masculine despite ending in -a!).',
    }),
  ],
  nx_problema: [
    () => ({
      frameId: 'sp_nx_problema_1',
      englishPrompt: 'There is no problem with the table. (problem)',
      spanishPrompt: 'No hay ningún ___ con la mesa.',
      correctAnswer: 'problema',
      explanation: '"El problema" is masculine despite ending in -a.',
    }),
  ],
  nx_idea: [
    () => ({
      frameId: 'sp_nx_idea_1',
      englishPrompt: 'Ordering hot soup is a very good idea. (idea)',
      spanishPrompt: 'Pedir sopa caliente es una muy buena ___.',
      correctAnswer: 'idea',
      explanation: '"La idea" means "idea".',
    }),
  ],
  nx_vida: [
    () => ({
      frameId: 'sp_nx_vida_1',
      englishPrompt: 'Life in this neighborhood is very calm. (life)',
      spanishPrompt: 'La ___ en este barrio es muy tranquila.',
      correctAnswer: 'vida',
      explanation: '"La vida" means "life".',
    }),
  ],
  nx_ropa: [
    () => ({
      frameId: 'sp_nx_ropa_1',
      englishPrompt: 'I buy warm clothes for winter. (clothes)',
      spanishPrompt: 'Compro ___ de abrigo para el invierno.',
      correctAnswer: 'ropa',
      explanation: '"La ropa" is singular in Spanish even though "clothes" is plural in English.',
    }),
  ],
  nx_euro: [
    () => ({
      frameId: 'sp_nx_euro_1',
      englishPrompt: 'The cake costs five euros. (euros)',
      spanishPrompt: 'El pastel cuesta cinco ___.',
      correctAnswer: 'euros',
      acceptedAlternatives: ['euro'],
      explanation: '"Euro / euros" is the currency unit.',
    }),
  ],
  nx_dinero: [
    () => ({
      frameId: 'sp_nx_dinero_1',
      englishPrompt: 'I do not have much money today. (money)',
      spanishPrompt: 'Hoy no tengo mucho ___.',
      correctAnswer: 'dinero',
      explanation: '"Dinero" means "money".',
    }),
  ],
  nx_precio: [
    () => ({
      frameId: 'sp_nx_precio_1',
      englishPrompt: 'What is the price of this shirt? (price)',
      spanishPrompt: '¿Cuál es el ___ de esta camisa?',
      correctAnswer: 'precio',
      explanation: '"Precio" means "price".',
    }),
  ],
  nx_talla: [
    () => ({
      frameId: 'sp_nx_talla_1',
      englishPrompt: 'What size do you need? (size)',
      spanishPrompt: '¿Qué ___ necesitas?',
      correctAnswer: 'talla',
      explanation: '"Talla" means clothing "size".',
    }),
  ],
  nx_sol: [
    () => ({
      frameId: 'sp_nx_sol_1',
      englishPrompt: 'Today it is very sunny! (sun)',
      spanishPrompt: '¡Hoy hace mucho ___!',
      correctAnswer: 'sol',
      explanation: '"Hace sol" means "it is sunny".',
    }),
  ],
  nx_lluvia: [
    () => ({
      frameId: 'sp_nx_lluvia_1',
      englishPrompt: 'With this rain, I take the subway. (rain)',
      spanishPrompt: 'Con esta ___, tomo el metro.',
      correctAnswer: 'lluvia',
      explanation: '"Lluvia" means "rain".',
    }),
  ],
  nx_viento: [
    () => ({
      frameId: 'sp_nx_viento_1',
      englishPrompt: 'It is windy in the square today. (wind)',
      spanishPrompt: 'Hoy hace mucho ___ en la plaza.',
      correctAnswer: 'viento',
      explanation: '"Hace viento" means "it is windy".',
    }),
  ],
  nx_nieve: [
    () => ({
      frameId: 'sp_nx_nieve_1',
      englishPrompt: 'In winter there is snow in the street. (snow)',
      spanishPrompt: 'En invierno hay ___ en la calle.',
      correctAnswer: 'nieve',
      explanation: '"Nieve" means "snow".',
    }),
  ],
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
