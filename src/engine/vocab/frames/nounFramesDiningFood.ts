import type { ContextualFrame } from '../specialNounFrames';

export const NOUN_FRAMES_DINING_FOOD: Record<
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
};
