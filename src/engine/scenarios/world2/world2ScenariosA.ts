import { ScenarioBlueprint, pick, shuffle } from '../types';

export const WORLD_2_SCENARIOS_A: ScenarioBlueprint[] = [
  {
    id: 'w2_apt_intro',
    minWorld: 2,
    build: () => {
      const role = pick([
        { es: 'estudiante', en: 'a student' },
        { es: 'profesor de español', en: 'a Spanish teacher' },
        { es: 'médico', en: 'a doctor' },
        { es: 'cocinero', en: 'a chef' },
      ]);
      const home = pick([
        { es: 'un piso pequeño', en: 'a small apartment' },
        { es: 'una casa grande', en: 'a large house' },
        { es: 'una casa bonita', en: 'a pretty house' },
      ]);
      const nearby = pick([
        { noun: 'un parque bonito', en: 'a nice park', isPl: false },
        { noun: 'una escuela nueva', en: 'a new school', isPl: false },
        { noun: 'tres tiendas', en: 'three shops', isPl: true },
        { noun: 'dos cafés', en: 'two cafés', isPl: true },
      ]);
      return {
        title: 'Neighborhood Intro',
        englishPrompt: `Complete the note: "I am ${role.en}. My family lives in ${home.en} and there ${nearby.isPl ? 'are' : 'is'} ${nearby.en} nearby."`,
        messageSegments: ['¡Hola! ', ` ${role.es}. `, ` familia vive en ${home.es} y `, ` ${nearby.noun} cerca.`],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['Soy', 'Estoy', 'Hay', 'Son']),
            correctAnswer: 'Soy',
            explanation: 'Identity and professions use "ser" → Soy.',
          },
          {
            id: 'b2',
            choices: shuffle(['Mi', 'Mis', 'Nuestros', 'Tus']),
            correctAnswer: 'Mi',
            explanation: '"Familia" is singular, so "my" is "Mi".',
          },
          {
            id: 'b3',
            choices: shuffle(['hay', nearby.isPl ? 'están' : 'está', nearby.isPl ? 'son' : 'es', 'tienen']),
            correctAnswer: 'hay',
            explanation: 'Existence ("there is / there are") always uses invariable "hay".',
          },
        ],
      };
    },
  },
  {
    id: 'w2_missing_pet',
    minWorld: 2,
    build: () => {
      const pet = pick([
        { es: 'perro', en: 'dog', art: 'nuestro' },
        { es: 'gato', en: 'cat', art: 'nuestro' },
      ]);
      const room = pick([
        { es: 'en el jardín', en: 'in the garden' },
        { es: 'en el salón', en: 'in the living room' },
        { es: 'en la cocina', en: 'in the kitchen' },
      ]);
      const member = pick([
        { rest: 'madre', en: 'my mother', isPl: false, poss: 'Mi', adj: 'contenta', adjEn: 'happy' },
        { rest: 'hermano', en: 'my brother', isPl: false, poss: 'Mi', adj: 'ocupado', adjEn: 'busy' },
        { rest: 'abuelos', en: 'my grandparents', isPl: true, poss: 'Mis', adj: 'contentos', adjEn: 'happy' },
      ]);
      const estarAns = member.isPl ? 'están' : 'está';
      return {
        title: 'Where Is Everyone?',
        englishPrompt: `Complete the note: "Where is our ${pet.en}? He is ${room.en}, and ${member.en} ${member.isPl ? 'are' : 'is'} at home feeling ${member.adjEn}."`,
        messageSegments: ['¿Dónde ', ` ${pet.art} ${pet.es}? Él está ${room.es}. `, ` ${member.rest} `, ` en casa y hoy está${member.isPl ? 'n' : ''} ${member.adj}.`],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['está', 'es', 'hay', 'son']),
            correctAnswer: 'está',
            explanation: 'Location always uses "estar" → está.',
          },
          {
            id: 'b2',
            choices: shuffle([member.poss, member.isPl ? 'Mi' : 'Mis', 'Nuestra', 'Tus']),
            correctAnswer: member.poss,
            explanation: `"${member.rest}" takes "${member.poss}".`,
          },
          {
            id: 'b3',
            choices: shuffle([estarAns, member.isPl ? 'son' : 'es', 'hay', 'estoy']),
            correctAnswer: estarAns,
            explanation: `Location at home uses "estar" → "${estarAns}".`,
          },
        ],
      };
    },
  },
  {
    id: 'w2_lost_keys',
    minWorld: 2,
    build: () => {
      const item = pick([
        { es: 'llave', en: 'key', art: 'la', isPl: false },
        { es: 'llaves', en: 'keys', art: 'las', isPl: true },
        { es: 'servilleta', en: 'napkin', art: 'la', isPl: false },
      ]);
      const spot = pick([
        { es: 'la mesa', en: 'the table' },
        { es: 'la silla', en: 'the chair' },
        { es: 'el dormitorio', en: 'the bedroom' },
      ]);
      const verbLoc = item.isPl ? 'están' : 'está';
      const pluralCheck = pick([
        { qEs: '¿Dónde ___ los vasos?', ans: 'están', en: 'Where are the glasses?' },
        { qEs: 'En la cocina ___ un vaso limpio.', ans: 'hay', en: 'There is a clean glass in the kitchen.' },
      ]);
      return {
        title: 'Lost Keys Memo',
        englishPrompt: `Complete the note: "The ${item.en} ${item.isPl ? 'are' : 'is'} not on ${spot.en}. ${pluralCheck.en}"`,
        messageSegments: ['', ` ${item.es} no `, ` en ${spot.es}. `, ` ${pluralCheck.qEs.replace('___', '')}`].slice(0, 4).length === 4
          ? ['', ` ${item.es} no `, ` en ${spot.es}. ${pluralCheck.qEs.split('___')[0]}`, `${pluralCheck.qEs.split('___')[1]}`]
          : ['', ` ${item.es} no `, ` en ${spot.es}.`, ''],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['La', 'Las', 'El', 'Los']),
            correctAnswer: item.isPl ? 'Las' : 'La',
            explanation: `"${item.es}" is feminine ${item.isPl ? 'plural' : 'singular'}.`,
          },
          {
            id: 'b2',
            choices: shuffle([verbLoc, item.isPl ? 'son' : 'es', 'hay', item.isPl ? 'está' : 'están']),
            correctAnswer: verbLoc,
            explanation: `Location uses "estar" → "${verbLoc}".`,
          },
          {
            id: 'b3',
            choices: shuffle(pluralCheck.ans === 'hay' ? ['hay', 'es', 'está', 'son'] : ['están', 'son', 'hay', 'está']),
            correctAnswer: pluralCheck.ans,
            explanation: pluralCheck.ans === 'hay' ? '"There is" uses "hay".' : 'Plural location uses "están".',
          },
        ],
      };
    },
  },
  {
    id: 'w2_family_brunch',
    minWorld: 2,
    build: () => {
      const food = pick([
        { es: 'sopa', en: 'soup', gen: 'f', adj: 'caliente', adjEn: 'hot' },
        { es: 'taza de café', en: 'cup of coffee', gen: 'f', adj: 'lista', adjEn: 'ready' },
        { es: 'ensalada', en: 'salad', gen: 'f', adj: 'fresca', adjEn: 'fresh' },
      ]);
      const who = pick([
        { es: 'Mis padres', en: 'My parents', ser: 'son', role: 'muy amables', roleEn: 'very kind' },
        { es: 'Nuestros amigos', en: 'Our friends', ser: 'son', role: 'españoles', roleEn: 'Spanish' },
      ]);
      return {
        title: 'Sunday Brunch Note',
        englishPrompt: `Complete the note: "${who.en} are ${who.roleEn}. Today our table is ready and the ${food.en} is ${food.adjEn}!"`,
        messageSegments: [`${who.es} `, ` ${who.role}. Hoy `, ' mesa está lista y la ', ` está ${food.adj}.`],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['son', 'están', 'hay', 'somos']),
            correctAnswer: who.ser,
            explanation: 'Permanent traits and nationality use "ser" → son.',
          },
          {
            id: 'b2',
            choices: shuffle(['nuestra', 'nuestro', 'nuestras', 'mis']),
            correctAnswer: 'nuestra',
            explanation: '"Mesa" is feminine singular → "nuestra mesa".',
          },
          {
            id: 'b3',
            choices: shuffle([food.es, 'queso', 'plato', 'vaso']),
            correctAnswer: food.es,
            explanation: `"La ${food.es}" matches feminine singular "la" and "${food.adj}".`,
          },
        ],
      };
    },
  },
  {
    id: 'w2_new_neighbor',
    minWorld: 2,
    build: () => {
      const city = pick(['Madrid', 'Valencia', 'Sevilla', 'México']);
      const place = pick([
        { art: 'un', noun: 'mercado antiguo', en: 'an old market' },
        { art: 'una', noun: 'plaza grande', en: 'a big square' },
        { art: 'un', noun: 'hospital nuevo', en: 'a new hospital' },
      ]);
      return {
        title: 'Welcome, Neighbor!',
        englishPrompt: `Complete the note: "Our neighbor is from ${city}. She is a teacher, and there is ${place.en} near her house."`,
        messageSegments: ['Nuestra vecina ', ` de ${city}. Ella es profesora y `, ` ${place.art} ${place.noun} cerca de `, ' casa.'],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['es', 'está', 'hay', 'son']),
            correctAnswer: 'es',
            explanation: 'Origin ("is from...") always uses "ser" → es.',
          },
          {
            id: 'b2',
            choices: shuffle(['hay', 'está', 'es', 'tiene']),
            correctAnswer: 'hay',
            explanation: '"There is" uses "hay".',
          },
          {
            id: 'b3',
            choices: shuffle(['su', 'sus', 'nuestro', 'mis']),
            correctAnswer: 'su',
            explanation: '"Her house" (singular) uses "su casa".',
          },
        ],
      };
    },
  },
  {
    id: 'w2_cafe_reservation',
    minWorld: 2,
    build: () => {
      const count = pick([
        { es: 'cuatro', en: 'four' },
        { es: 'tres', en: 'three' },
        { es: 'cinco', en: 'five' },
      ]);
      const drink = pick([
        { es: 'té caliente', en: 'hot tea', art: 'un' },
        { es: 'agua fría', en: 'cold water', art: 'un vaso de' },
        { es: 'café con leche', en: 'coffee with milk', art: 'un' },
      ]);
      return {
        title: 'Table Reservation Card',
        englishPrompt: `Complete the note: "There are ${count.en} free tables on the patio. Your guests are here and want ${drink.en}."`,
        messageSegments: ['', ` ${count.es} mesas libres en el jardín. `, ' invitados ya están aquí y quieren ', ` ${drink.es}.`],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['Hay', 'Están', 'Son', 'Está']),
            correctAnswer: 'Hay',
            explanation: '"There are" always uses invariable "Hay".',
          },
          {
            id: 'b2',
            choices: shuffle(['Tus', 'Tu', 'Su', 'Nuestro']),
            correctAnswer: 'Tus',
            explanation: '"Invitados" is plural → "Tus invitados".',
          },
          {
            id: 'b3',
            choices: shuffle([drink.art, 'una', 'unas', 'la']),
            correctAnswer: drink.art,
            explanation: `Masculine singular indefinite article is "${drink.art}".`,
          },
        ],
      };
    },
  },
  {
    id: 'w2_kitchen_checklist',
    minWorld: 2,
    build: () => {
      const item = pick([
        { es: 'platos', art: 'Los', en: 'plates', adj: 'limpios', adjEn: 'clean' },
        { es: 'vasos', art: 'Los', en: 'glasses', adj: 'listos', adjEn: 'ready' },
        { es: 'cucharas', art: 'Las', en: 'spoons', adj: 'limpias', adjEn: 'clean' },
      ]);
      const state = pick([
        { es: 'cerrada', en: 'closed' },
        { es: 'abierta', en: 'open' },
      ]);
      return {
        title: 'Kitchen Opening Checklist',
        englishPrompt: `Complete the checklist: "The ${item.en} are ${item.adjEn} in the kitchen, and the oven door is ${state.en}."`,
        messageSegments: [`${item.art} ${item.es} `, ` ${item.adj} en la cocina, y `, ` puerta del horno está `, '.'],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['están', 'son', 'está', 'hay']),
            correctAnswer: 'están',
            explanation: `Current state (${item.adjEn}) of plural items uses "están".`,
          },
          {
            id: 'b2',
            choices: shuffle(['la', 'el', 'las', 'una']),
            correctAnswer: 'la',
            explanation: '"Puerta" is feminine singular → "la puerta".',
          },
          {
            id: 'b3',
            choices: shuffle([state.es, state.es.slice(0, -1) + 'o', 'cerrados', 'abiertos']),
            correctAnswer: state.es,
            explanation: `"La puerta" is feminine singular, so the adjective is "${state.es}".`,
          },
        ],
      };
    },
  },
  {
    id: 'w2_sick_relative',
    minWorld: 2,
    build: () => {
      const person = pick([
        { name: 'Mi abuela', en: 'My grandmother', f: true },
        { name: 'Mi hermana', en: 'My sister', f: true },
        { name: 'Mi padre', en: 'My father', f: false },
      ]);
      const state = person.f
        ? pick([{ es: 'cansada', en: 'tired' }, { es: 'ocupada', en: 'busy' }])
        : pick([{ es: 'cansado', en: 'tired' }, { es: 'ocupado', en: 'busy' }]);
      return {
        title: 'Home Care Note',
        englishPrompt: `Complete the note: "${person.en} is ${state.en} today, so she/he is in the bedroom with hot tea."`,
        messageSegments: [`${person.name} `, ` muy ${state.es} hoy. Ahora está en `, ' dormitorio con un té ', '.'],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['está', 'es', 'hay', 'son']),
            correctAnswer: 'está',
            explanation: `Temporary feeling (${state.en}) uses "estar" → está.`,
          },
          {
            id: 'b2',
            choices: shuffle(['el', 'la', 'los', 'un']),
            correctAnswer: 'el',
            explanation: '"Dormitorio" is masculine singular → "el dormitorio".',
          },
          {
            id: 'b3',
            choices: shuffle(['caliente', 'fría', 'dulces', 'nueva']),
            correctAnswer: 'caliente',
            explanation: '"Té" (masculine singular) takes "caliente".',
          },
        ],
      };
    },
  },
];
