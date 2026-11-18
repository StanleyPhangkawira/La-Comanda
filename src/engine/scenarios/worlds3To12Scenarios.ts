import { ALL_VERBS } from '../../data/vocabCatalog';
import { VerbPerson } from '../../types/game';
import { ScenarioBlueprint, pick, shuffle } from './types';

export const WORLDS_3_TO_12_SCENARIOS: ScenarioBlueprint[] = [
  // =========================================================================
  // WORLD 3+ SCENARIOS (DAILY ROUTINE, VERBS, OBLIGATION)
  // =========================================================================
  {
    id: 'w3_weekly_routine',
    minWorld: 6,
    build: () => {
      const day = pick([
        { es: 'Los lunes', en: 'On Mondays' },
        { es: 'Los miércoles', en: 'On Wednesdays' },
        { es: 'Los viernes', en: 'On Fridays' },
      ]);
      const isNosotros = Math.random() < 0.45;
      const pk: VerbPerson = isNosotros ? 'nosotros' : 'yo';
      const refl = isNosotros ? 'nos levantamos' : 'me levanto';
      const act = pick([
        { verbId: 'v6', objEs: 'un café con leche', objEn: 'drink a coffee with milk' },
        { verbId: 'v8', objEs: 'pan con queso', objEn: 'eat bread with cheese' },
        { verbId: 'v_leer', objEs: 'un libro', objEn: 'read a book' },
      ]);
      const actVerb = ALL_VERBS.find((v) => v.id === act.verbId)!;
      const actConj = actVerb.present[pk];
      const actDist = Array.from(new Set(Object.values(actVerb.present)))
        .filter((f) => f !== actConj)
        .slice(0, 3);
      const tenerQue = isNosotros ? 'tenemos que' : 'tengo que';
      return {
        title: 'Weekly Routine Text',
        englishPrompt: `Complete the schedule: "${day.en} ${isNosotros ? 'we' : 'I'} get up early. Always ${isNosotros ? 'we' : 'I'} ${act.objEn} and then have to work."`,
        messageSegments: [
          `${day.es} ${isNosotros ? 'nosotros' : 'yo'} `,
          ' temprano. Siempre ',
          ` ${act.objEs} y luego `,
          ' trabajar en la oficina.',
        ],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle([
              refl,
              isNosotros ? 'me levanto' : 'se levanta',
              isNosotros ? 'levantamos' : 'levanto',
              'se lavan',
            ]),
            correctAnswer: refl,
            explanation: `Reflexive "levantarse" for "${isNosotros ? 'nosotros' : 'yo'}" is "${refl}".`,
          },
          {
            id: 'b2',
            choices: shuffle([actConj, ...actDist]),
            correctAnswer: actConj,
            explanation: `"${actVerb.infinitive}" for "${isNosotros ? 'nosotros' : 'yo'}" is "${actConj}".`,
          },
          {
            id: 'b3',
            choices: shuffle([tenerQue, isNosotros ? 'tengo que' : 'tenemos que', 'hay que', 'tienes que']),
            correctAnswer: tenerQue,
            explanation: `Personal obligation uses "${tenerQue}".`,
          },
        ],
      };
    },
  },
  {
    id: 'w3_opening_cafe',
    minWorld: 3,
    build: () => {
      return {
        title: 'Morning Shift Handoff',
        englishPrompt:
          'Complete the handoff: "At seven, I open the door, clean the tables, and we need to prepare fresh bread."',
        messageSegments: [
          'A las siete yo ',
          ' la puerta, ',
          ' las mesas y siempre ',
          ' preparar pan fresco.',
        ],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['abro', 'abre', 'abrimos', 'abrir']),
            correctAnswer: 'abro',
            explanation: '"Abrir" for "yo" is "abro".',
          },
          {
            id: 'b2',
            choices: shuffle(['limpio', 'limpias', 'limpia', 'limpiamos']),
            correctAnswer: 'limpio',
            explanation: '"Limpiar" for "yo" is "limpio".',
          },
          {
            id: 'b3',
            choices: shuffle(['hay que', 'tienes que', 'tiene que', 'voy']),
            correctAnswer: 'hay que',
            explanation: 'General necessity without a specific subject uses "hay que".',
          },
        ],
      };
    },
  },
  {
    id: 'w3_evening_study',
    minWorld: 6,
    build: () => {
      return {
        title: 'Evening Study Plan',
        englishPrompt:
          'Complete the note: "On Tuesdays my sister and I study Spanish, eat empanadas, and go to bed at ten."',
        messageSegments: [
          'Los martes mi hermana y yo ',
          ' español, ',
          ' empanadas y luego ',
          ' acostamos a las diez.',
        ],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['estudiamos', 'estudio', 'estudian', 'estudia']),
            correctAnswer: 'estudiamos',
            explanation: '"Mi hermana y yo" = nosotros → "estudiamos".',
          },
          {
            id: 'b2',
            choices: shuffle(['comemos', 'como', 'comen', 'come']),
            correctAnswer: 'comemos',
            explanation: '"Comer" for nosotros is "comemos".',
          },
          {
            id: 'b3',
            choices: shuffle(['nos', 'me', 'se', 'te']),
            correctAnswer: 'nos',
            explanation: 'Reflexive pronoun for nosotros is "nos".',
          },
        ],
      };
    },
  },

  // =========================================================================
  // WORLD 4+ SCENARIOS (SHOPPING, STEM-CHANGERS, GUSTAR, POR/PARA)
  // =========================================================================
  {
    id: 'w4_gift_note',
    minWorld: 7,
    build: () => {
      const item = pick([
        { es: 'esta camisa azul', en: 'this blue shirt', isPl: false, comp: 'más barata que la chaqueta' },
        { es: 'estos zapatos rojos', en: 'these red shoes', isPl: true, comp: 'mejores que los negros' },
        { es: 'este vestido blanco', en: 'this white dress', isPl: false, comp: 'tan bonito como aquel' },
      ]);
      const gustaAns = item.isPl ? 'gustan' : 'gusta';
      return {
        title: 'Shopping & Gift Note',
        englishPrompt: `Complete the note: "I want to buy ${item.en} for my mother. I like it/them, and I paid twenty euros for the gift."`,
        messageSegments: [
          'Yo ',
          ` comprar ${item.es} `,
          ' mi madre. ¡Me ',
          ` mucho y pagué veinte euros por el regalo porque es ${item.comp}!`,
        ],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['quiero', 'quiere', 'queremos', 'quieres']),
            correctAnswer: 'quiero',
            explanation: '"Querer" (e → ie) for "yo" is "quiero".',
          },
          {
            id: 'b2',
            choices: shuffle(['para', 'por', 'al', 'del']),
            correctAnswer: 'para',
            explanation: 'Recipients always take "para".',
          },
          {
            id: 'b3',
            choices: shuffle([gustaAns, item.isPl ? 'gusta' : 'gustan', 'quiero', 'encantamos']),
            correctAnswer: gustaAns,
            explanation: `"${item.es}" is ${item.isPl ? 'plural' : 'singular'} → "${gustaAns}".`,
          },
        ],
      };
    },
  },
  {
    id: 'w4_boutique_exchange',
    minWorld: 5,
    build: () => {
      return {
        title: 'Boutique Exchange Slip',
        englishPrompt:
          'Complete the note: "Can we pay by card? I prefer those black jackets because they are better than the green ones."',
        messageSegments: [
          '¿',
          ' pagar con tarjeta nosotros? Yo ',
          ' esas chaquetas negras porque son ',
          ' que las verdes.',
        ],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['Podemos', 'Puedo', 'Pueden', 'Puede']),
            correctAnswer: 'Podemos',
            explanation: '"Poder" (o → ue) keeps -o- for nosotros → "Podemos".',
          },
          {
            id: 'b2',
            choices: shuffle(['prefiero', 'prefero', 'prefiere', 'preferimos']),
            correctAnswer: 'prefiero',
            explanation: '"Preferir" (e → ie) for "yo" is "prefiero".',
          },
          {
            id: 'b3',
            choices: shuffle(['mejores', 'mejor', 'más buenas', 'buenas']),
            correctAnswer: 'mejores',
            explanation: 'Plural "mejor" for plural jackets is "mejores".',
          },
        ],
      };
    },
  },

  // =========================================================================
  // WORLD 5+ SCENARIOS (TRAVEL, WEATHER, COMMANDS, IR A, CONTINUOUS)
  // =========================================================================
  {
    id: 'w5_travel_weather',
    minWorld: 4,
    build: () => {
      const weather = pick([
        { es: 'llueve', en: 'it is raining', wrong: ['hace sol', 'nieva', 'lloviendo'] },
        { es: 'hace frío', en: 'it is cold', wrong: ['llueve', 'está frío', 'es frío'] },
        { es: 'hace sol', en: 'it is sunny', wrong: ['está sol', 'llueve', 'nieva'] },
      ]);
      const dir = pick([
        { verb: 'gira', en: 'turn', phrase: 'a la izquierda en la esquina', wrong: ['giro', 'girar', 'giran'] },
        { verb: 'sigue', en: 'go straight', phrase: 'todo recto hasta la estación', wrong: ['sigo', 'seguir', 'sigues'] },
      ]);
      return {
        title: 'Travel & Weather Text',
        englishPrompt: `Complete the text: "Today ${weather.en}, so we are going to take the subway. Leave the hotel and ${dir.en}!"`,
        messageSegments: [
          'Hoy ',
          ' mucho en la ciudad; por eso nosotros ',
          ' a tomar el metro. Sal del hotel y ',
          ` ${dir.phrase}.`,
        ],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle([weather.es, ...weather.wrong]),
            correctAnswer: weather.es,
            explanation: `Weather expression "${weather.en}" uses "${weather.es}".`,
          },
          {
            id: 'b2',
            choices: shuffle(['vamos', 'voy', 'van', 'estamos']),
            correctAnswer: 'vamos',
            explanation: 'Near future for "nosotros" uses "vamos a + infinitive".',
          },
          {
            id: 'b3',
            choices: shuffle([dir.verb, ...dir.wrong]),
            correctAnswer: dir.verb,
            explanation: `Informal command for directions is "${dir.verb}".`,
          },
        ],
      };
    },
  },
  {
    id: 'w5_airport_rush',
    minWorld: 4,
    build: () => {
      return {
        title: 'Airport Check-In Text',
        englishPrompt:
          'Complete the text: "I am leaving the hotel now with my suitcase. We are waiting at the station and tomorrow we go to Madrid."',
        messageSegments: [
          'Ahora yo ',
          ' del hotel con mi maleta. Mis amigos están ',
          ' en la estación y mañana ',
          ' a viajar juntos.',
        ],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['salgo', 'salo', 'salimos', 'sales']),
            correctAnswer: 'salgo',
            explanation: '"Salir" has irregular yo form "salgo".',
          },
          {
            id: 'b2',
            choices: shuffle(['esperando', 'esperado', 'esperar', 'esperan']),
            correctAnswer: 'esperando',
            explanation: 'Present continuous uses estar + -ando → "esperando".',
          },
          {
            id: 'b3',
            choices: shuffle(['vamos', 'voy', 'ir', 'van']),
            correctAnswer: 'vamos',
            explanation: '"We are going to travel" = "vamos a viajar".',
          },
        ],
      };
    },
  },

  // =========================================================================
  // WORLD 6+ SCENARIOS (OFFICE, SABER/CONOCER, INDEFINITES, DOP/IOP)
  // =========================================================================
  {
    id: 'w6_party_invite',
    minWorld: 7,
    build: () => {
      return {
        title: 'Party & Coffee Invite',
        englishPrompt:
          'Complete the invite: "Do you know the new café? On Saturday we want to invite you. Can you bring something?"',
        messageSegments: [
          '¡Hola! ¿',
          ' el café nuevo? El sábado hacemos una reunión y queremos ',
          ' con nosotros. ¿Puedes traer ',
          ' de música o comida?',
        ],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['Conoces', 'Sabes', 'Conozco', 'Sé']),
            correctAnswer: 'Conoces',
            explanation: 'Familiarity with a place for "tú" uses "Conoces".',
          },
          {
            id: 'b2',
            choices: shuffle(['invitarte', 'te invitar', 'invitarlo', 'invitarles']),
            correctAnswer: 'invitarte',
            explanation: 'Attach "te" to the end of the infinitive → "invitarte".',
          },
          {
            id: 'b3',
            choices: shuffle(['algo', 'nada', 'nadie', 'tampoco']),
            correctAnswer: 'algo',
            explanation: '"Something" in a friendly question is "algo".',
          },
        ],
      };
    },
  },
  {
    id: 'w6_office_handoff',
    minWorld: 7,
    build: () => {
      const doc = pick([
        { es: 'el horario', dop: 'lo' },
        { es: 'la tarea', dop: 'la' },
        { es: 'las respuestas', dop: 'las' },
      ]);
      return {
        title: 'Office Desk Note',
        englishPrompt:
          'Complete the note: "I prepared the file this morning and now I send it/them to my boss. Nobody is here yet, but I can finish early."',
        messageSegments: [
          `Preparé ${doc.es} esta mañana y ahora `,
          ' envío a mi jefe. Todavía no hay ',
          ' en la oficina, pero ',
          ' terminar temprano.',
        ],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['lo', 'la', 'los', 'las']),
            correctAnswer: doc.dop,
            explanation: `"${doc.es}" takes direct object pronoun "${doc.dop}".`,
          },
          {
            id: 'b2',
            choices: shuffle(['nadie', 'alguien', 'nada', 'algo']),
            correctAnswer: 'nadie',
            explanation: 'After "no", "anyone / nobody" is "nadie".',
          },
          {
            id: 'b3',
            choices: shuffle(['puedo', 'sé', 'conozco', 'tengo']),
            correctAnswer: 'puedo',
            explanation: '"I can finish" = "puedo terminar".',
          },
        ],
      };
    },
  },

  // =========================================================================
  // WORLD 7+ SCENARIOS (PRETERITE, HEALTH, PRESENT PERFECT)
  // =========================================================================
  {
    id: 'w7_sick_note',
    minWorld: 8,
    build: () => {
      const part = pick([
        { es: 'la cabeza', en: 'head', isPl: false },
        { es: 'la garganta', en: 'throat', isPl: false },
        { es: 'los pies', en: 'feet', isPl: true },
      ]);
      const dueleAns = part.isPl ? 'duelen' : 'duele';
      return {
        title: 'Sick Day Message',
        englishPrompt: `Complete the sick note: "Last night I had a fever. Today my ${part.en} hurts, so I have rested at home."`,
        messageSegments: [
          'Ayer caminé bajo la lluvia y anoche ',
          ' fiebre. Hoy me ',
          ` ${part.es}; por eso ya `,
          ' descansado en casa.',
        ],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['tuve', 'tengo', 'tenía', 'tuvo']),
            correctAnswer: 'tuve',
            explanation: 'Completed past of "tener" for "yo" is "tuve".',
          },
          {
            id: 'b2',
            choices: shuffle([dueleAns, part.isPl ? 'duele' : 'duelen', 'doler', 'gusta']),
            correctAnswer: dueleAns,
            explanation: `"${part.es}" is ${part.isPl ? 'plural' : 'singular'} → "${dueleAns}".`,
          },
          {
            id: 'b3',
            choices: shuffle(['he', 'ha', 'has', 'fui']),
            correctAnswer: 'he',
            explanation: 'Present Perfect for "yo" uses "he + participle".',
          },
        ],
      };
    },
  },
  {
    id: 'w7_weekend_recap',
    minWorld: 8,
    build: () => {
      return {
        title: 'Weekend Story Text',
        englishPrompt:
          'Complete the recap: "Last Saturday we went to the cinema and ate tacos. Today I have written an email to my friends."',
        messageSegments: [
          'El sábado pasado nosotros ',
          ' al cine y ',
          ' tacos con amigos. Hoy ya he ',
          ' un correo a todos.',
        ],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['fuimos', 'vamos', 'íbamos', 'fueron']),
            correctAnswer: 'fuimos',
            explanation: 'Completed past of "ir" for "nosotros" is "fuimos".',
          },
          {
            id: 'b2',
            choices: shuffle(['comimos', 'comemos', 'comieron', 'comíamos']),
            correctAnswer: 'comimos',
            explanation: 'Preterite of "comer" for "nosotros" is "comimos".',
          },
          {
            id: 'b3',
            choices: shuffle(['escrito', 'escribido', 'escribiendo', 'escribí']),
            correctAnswer: 'escrito',
            explanation: 'Irregular past participle of "escribir" is "escrito".',
          },
        ],
      };
    },
  },

  // =========================================================================
  // WORLD 8 SCENARIOS (IMPERFECT VS PRETERITE, CONNECTORS, DOUBLE PRONOUNS)
  // =========================================================================
  {
    id: 'w8_childhood_gift',
    minWorld: 11,
    build: () => {
      const gift = pick([
        { es: 'un regalo', dop: 'lo' },
        { es: 'una camisa', dop: 'la' },
        { es: 'unos libros', dop: 'los' },
      ]);
      const doubleAns = `se ${gift.dop}`;
      return {
        title: 'Birthday Postcard',
        englishPrompt:
          'Complete the postcard: "When I was a child, we used to travel in summer. Yesterday I bought a gift because it is her birthday, and tomorrow I give it to her."',
        messageSegments: [
          'Cuando era niño, nosotros siempre ',
          ` juntos en verano. Ayer compré ${gift.es} para mi madre `,
          ' es su cumpleaños. ¡Mañana ',
          ' doy en la fiesta!',
        ],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['viajábamos', 'viajamos', 'viajaremos', 'viajan']),
            correctAnswer: 'viajábamos',
            explanation: 'Childhood habits take the Imperfect → "viajábamos".',
          },
          {
            id: 'b2',
            choices: shuffle(['porque', 'por eso', 'sin embargo', 'aunque']),
            correctAnswer: 'porque',
            explanation: '"Porque" introduces the reason.',
          },
          {
            id: 'b3',
            choices: shuffle([doubleAns, `le ${gift.dop}`, `se ${gift.dop === 'lo' ? 'la' : 'lo'}`, `${gift.dop} se`]),
            correctAnswer: doubleAns,
            explanation: `"Le" becomes "se" before "${gift.dop}" → "${doubleAns}".`,
          },
        ],
      };
    },
  },
  {
    id: 'w8_rainy_opening',
    minWorld: 9,
    build: () => {
      return {
        title: 'Story of the Rainy Shift',
        englishPrompt:
          'Complete the story: "While we were preparing dinner, a surprise friend arrived. However, we finished everything on time and had a great evening."',
        messageSegments: [
          'Mientras ',
          ' la cena, llegó un amigo sorpresa. ',
          ', terminamos todo a tiempo y ',
          ' muy contentos.',
        ],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['preparábamos', 'preparamos', 'prepararon', 'preparan']),
            correctAnswer: 'preparábamos',
            explanation: 'Ongoing action after "mientras" uses the Imperfect.',
          },
          {
            id: 'b2',
            choices: shuffle(['Sin embargo', 'Porque', 'Por eso', 'Mientras']),
            correctAnswer: 'Sin embargo',
            explanation: '"However" contrasting with an unexpected interruption is "Sin embargo".',
          },
          {
            id: 'b3',
            choices: shuffle(['estuvimos', 'somos', 'hemos', 'era']),
            correctAnswer: 'estuvimos',
            explanation: 'Completed past mood/event uses Preterite of estar → "estuvimos".',
          },
        ],
      };
    },
  },

  // =========================================================================
  // WORLD 9+ SCENARIOS (DATES, CLOCK TIME, INTERROGATIVES, TENER IDIOMS)
  // =========================================================================
  {
    id: 'w9_reservation_call',
    minWorld: 3,
    build: () => {
      const month = pick([
        { es: 'mayo', en: 'May' },
        { es: 'septiembre', en: 'September' },
        { es: 'noviembre', en: 'November' },
      ]);
      const time = pick([
        { es: 'las ocho y media', en: '8:30', wrong: ['la ocho y media', 'las ocho menos media', 'son ocho y media'] },
        { es: 'las nueve menos cuarto', en: '8:45 (quarter to nine)', wrong: ['las nueve y cuarto', 'la nueve menos cuarto', 'nueve menos cuarto'] },
      ]);
      return {
        title: 'Dinner Reservation Note',
        englishPrompt: `Complete the call note: "When is the dinner? On the fifteenth of ${month.en} at ${time.en}. Are you all in a hurry or hungry right now?"`,
        messageSegments: [
          '¿',
          ` es la cena? Es el quince de ${month.es} a `,
          '. Ahora tenemos mucha ',
          '; ¡pidamos algo!',
        ],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['Cuándo', 'Cuando', 'Dónde', 'Cuánto']),
            correctAnswer: 'Cuándo',
            explanation: 'Question word "when?" always carries a written accent: "Cuándo".',
          },
          {
            id: 'b2',
            choices: shuffle([time.es, ...time.wrong]),
            correctAnswer: time.es,
            explanation: `Clock time "${time.en}" uses "las" → "${time.es}".`,
          },
          {
            id: 'b3',
            choices: shuffle(['hambre', 'frío', 'miedo', 'razón']),
            correctAnswer: 'hambre',
            explanation: '"Tener mucha hambre" means "to be very hungry" (matching "¡pidamos algo!").',
          },
        ],
      };
    },
  },
  {
    id: 'w9_hotel_concierge',
    minWorld: 5,
    build: () => {
      return {
        title: 'Concierge Question Slip',
        englishPrompt:
          'Complete the message: "Which museum do you want to visit first, and why are you sleepy already?"',
        messageSegments: [
          '¿',
          ' museo quieres visitar primero? El ',
          ' día vamos al museo del Prado. ¿Por ',
          ' tienes sueño tan temprano?',
        ],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['Qué', 'Cuál', 'Quién', 'Dónde']),
            correctAnswer: 'Qué',
            explanation: 'Before a noun ("museo"), "which / what" uses "Qué".',
          },
          {
            id: 'b2',
            choices: shuffle(['primer', 'primero', 'primera', 'tres']),
            correctAnswer: 'primer',
            explanation: '"Primero" shortens to "primer" before a masculine singular noun ("primer día").',
          },
          {
            id: 'b3',
            choices: shuffle(['qué', 'que', 'cuál', 'quién']),
            correctAnswer: 'qué',
            explanation: '"Why?" in a question is two words with an accent: "¿Por qué?".',
          },
        ],
      };
    },
  },

  // =========================================================================
  // WORLD 10+ SCENARIOS (PREPOSITIONS, E->I/U->UE, PRETERITE SPELLING)
  // =========================================================================
  {
    id: 'w10_lost_keys_desk',
    minWorld: 9,
    build: () => {
      return {
        title: 'Lost Keys at the Cafe',
        englishPrompt:
          'Complete the note: "Yesterday I looked for my keys underneath the sofa. Then I asked the waiter and played music with my friends."',
        messageSegments: [
          'Ayer ',
          ' mis llaves ',
          ' del sofá, pero no estaban allí. Luego le ',
          ' ayuda al camarero.',
        ],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['busqué', 'buscé', 'busco', 'buscaba']),
            correctAnswer: 'busqué',
            explanation: '-car verbs change c → qu in the yo preterite: "busqué".',
          },
          {
            id: 'b2',
            choices: shuffle(['debajo', 'entre', 'sobre', 'hacia']),
            correctAnswer: 'debajo',
            explanation: '"Underneath" uses "debajo de".',
          },
          {
            id: 'b3',
            choices: shuffle(['pedí', 'pidió', 'pido', 'pedía']),
            correctAnswer: 'pedí',
            explanation: '"Pedir" for "yo" in the preterite is regular "pedí" (no sandal change in yo).',
          },
        ],
      };
    },
  },
  {
    id: 'w10_rainy_soccer',
    minWorld: 9,
    build: () => {
      return {
        title: 'Weekend Sports & Rain',
        englishPrompt:
          'Complete the note: "Last night the students read the schedule, and today they are playing soccer in front of the school."',
        messageSegments: [
          'Anoche los estudiantes ',
          ' el horario de la escuela. Hoy ellos ',
          ' al fútbol ',
          ' de la escuela nueva.',
        ],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['leyeron', 'leieron', 'leían', 'leen']),
            correctAnswer: 'leyeron',
            explanation: '3rd-person plural preterite of "leer" changes i → y: "leyeron".',
          },
          {
            id: 'b2',
            choices: shuffle(['juegan', 'jugan', 'jugaron', 'jugamos']),
            correctAnswer: 'juegan',
            explanation: '"Jugar" (u → ue) for "ellos" in the present is "juegan".',
          },
          {
            id: 'b3',
            choices: shuffle(['delante', 'entre', 'sobre', 'hasta']),
            correctAnswer: 'delante',
            explanation: '"In front of" uses "delante de".',
          },
        ],
      };
    },
  },

  // =========================================================================
  // WORLD 11+ SCENARIOS (FUTURE, CONDITIONAL, NEGATIVE COMMANDS, CONMIGO)
  // =========================================================================
  {
    id: 'w11_polite_booking',
    minWorld: 11,
    build: () => {
      return {
        title: 'Weekend Booking Request',
        englishPrompt:
          'Complete the message: "Would you like to come with me tomorrow? I will make dinner early; please do not tell anyone yet!"',
        messageSegments: [
          '¿Te ',
          ' cenar ',
          ' mañana en casa? Yo haré la cena temprano; por favor, ¡no se lo ',
          ' a nadie todavía!',
        ],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['gustaría', 'gusta', 'gustará', 'gustó']),
            correctAnswer: 'gustaría',
            explanation: 'Polite "would you like?" is "¿Te gustaría...?".',
          },
          {
            id: 'b2',
            choices: shuffle(['conmigo', 'con yo', 'contigo', 'para mí']),
            correctAnswer: 'conmigo',
            explanation: '"With me" is always one word: "conmigo".',
          },
          {
            id: 'b3',
            choices: shuffle(['digas', 'dices', 'di', 'dirás']),
            correctAnswer: 'digas',
            explanation: 'Negative tú command of "decir" uses subjunctive: "no ... digas".',
          },
        ],
      };
    },
  },
  {
    id: 'w11_birthday_gift',
    minWorld: 10,
    build: () => {
      return {
        title: 'Best Cake in the City',
        englishPrompt:
          'Complete the note: "This bakery is very famous, and its chocolate cake is the best in the city! Tomorrow we will bring two boxes."',
        messageSegments: [
          'Esta pastelería es ',
          ' famosa, y su pastel es ',
          ' de toda la ciudad. Mañana nosotros ',
          ' dos cajas a la fiesta.',
        ],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['muy', 'mucho', 'mucha', 'más']),
            correctAnswer: 'muy',
            explanation: 'Before adjectives ("famosa"), always use "muy".',
          },
          {
            id: 'b2',
            choices: shuffle(['el mejor', 'el más bueno', 'mejor que', 'la mejor']),
            correctAnswer: 'el mejor',
            explanation: 'Superlative "the best" for masculine "el pastel" is "el mejor".',
          },
          {
            id: 'b3',
            choices: shuffle(['llevaremos', 'llevamos', 'llevábamos', 'llevaríamos']),
            correctAnswer: 'llevaremos',
            explanation: 'Simple Future for "nosotros" is "llevaremos".',
          },
        ],
      };
    },
  },

  // =========================================================================
  // WORLD 12 SCENARIOS (PERIPHRASES, RELATIVE PRONOUNS, A2 SYNTHESIS)
  // =========================================================================
  {
    id: 'w12_cafe_story',
    minWorld: 11,
    build: () => {
      return {
        title: 'Returning to Our Favorite Café',
        englishPrompt:
          'Complete the note: "I just arrived at the café where we met last year! My friend who lives nearby is going to visit again tomorrow."',
        messageSegments: [
          '',
          ' llegar al café ',
          ' comimos el año pasado. Mi amiga, ',
          ' vive cerca de aquí, volverá a visitarnos mañana.',
        ],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['Acabo de', 'Vuelvo a', 'Empiezo a', 'Dejo de']),
            correctAnswer: 'Acabo de',
            explanation: '"Acabar de + infinitive" expresses "have just done something".',
          },
          {
            id: 'b2',
            choices: shuffle(['donde', 'quien', 'cuando', 'cual']),
            correctAnswer: 'donde',
            explanation: 'Relative pronoun for a location ("el café") is "donde".',
          },
          {
            id: 'b3',
            choices: shuffle(['quien', 'donde', 'cuyo', 'como']),
            correctAnswer: 'quien',
            explanation: 'After a comma referring to a person ("mi amiga"), "who" is "quien" (or "que").',
          },
        ],
      };
    },
  },
  {
    id: 'w12_new_habit',
    minWorld: 11,
    build: () => {
      return {
        title: 'Healthy Routine Update',
        englishPrompt:
          'Complete the message: "Last month I stopped drinking too much coffee and started walking in the park that is near my office."',
        messageSegments: [
          'El mes pasado ',
          ' tomar demasiado café y ',
          ' caminar todos los días por el parque ',
          ' está delante de mi oficina.',
        ],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['dejé de', 'acabé de', 'volví a', 'tengo que']),
            correctAnswer: 'dejé de',
            explanation: '"Dejar de + infinitive" means "to stop / quit doing something".',
          },
          {
            id: 'b2',
            choices: shuffle(['empecé a', 'empecé de', 'acabo de', 'vuelvo']),
            correctAnswer: 'empecé a',
            explanation: '"Empezar a + infinitive" means "to start doing something" (preterite yo: "empecé").',
          },
          {
            id: 'b3',
            choices: shuffle(['que', 'quien', 'cuál', 'cómo']),
            correctAnswer: 'que',
            explanation: 'Restrictive relative clause referring to a thing ("el parque") uses "que".',
          },
        ],
      };
    },
  },
];
