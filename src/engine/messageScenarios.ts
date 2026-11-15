import { ALL_VERBS } from '../data/vocabCatalog';
import { WORLDS } from '../data/curriculum';
import { MessageBlankSpec, TicketQuestion, VerbPerson } from '../types/game';
import { drawNextScenarioId, ShiftSessionTracker } from './shiftSession';
import { buildProceduralNarrativeScenario } from './narrativeEngine';

export interface ModularMessageResult {
  frameId: string;
  title: string;
  englishPrompt: string;
  messageSegments: string[];
  messageBlanks: MessageBlankSpec[];
}

interface ScenarioBlueprint {
  id: string;
  minWorld: number;
  maxWorld?: number;
  build: () => Omit<ModularMessageResult, 'frameId'>;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const SCENARIO_BLUEPRINTS: ScenarioBlueprint[] = [
  // =========================================================================
  // WORLD 2+ SCENARIOS (28 DISTINCT MODULAR SCENARIOS AVAILABLE FOR LEVEL 18)
  // =========================================================================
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
  {
    id: 'w2_school_errand',
    minWorld: 2,
    build: () => {
      const place = pick([
        { es: 'escuela', art: 'la', en: 'school', adj: 'nueva', adjEn: 'new' },
        { es: 'tienda', art: 'la', en: 'shop', adj: 'pequeña', adjEn: 'small' },
        { es: 'banco', art: 'el', en: 'bank', adj: 'grande', adjEn: 'large' },
      ]);
      return {
        title: 'Errand Reminder',
        englishPrompt: `Complete the note: "The ${place.adjEn} ${place.en} is near the park, and my sister is a student there."`,
        messageSegments: [`${place.art.charAt(0).toUpperCase() + place.art.slice(1)} ${place.es} ${place.adj} `, ' cerca del parque. ', ' hermana ', ' estudiante allí.'],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['está', 'es', 'hay', 'están']),
            correctAnswer: 'está',
            explanation: 'Location ("cerca del parque") always uses "estar" → está.',
          },
          {
            id: 'b2',
            choices: shuffle(['Mi', 'Mis', 'Nuestros', 'Su']),
            correctAnswer: 'Mi',
            explanation: '"Hermana" is singular → "Mi hermana".',
          },
          {
            id: 'b3',
            choices: shuffle(['es', 'está', 'soy', 'hay']),
            correctAnswer: 'es',
            explanation: 'Professions and student status use "ser" → es.',
          },
        ],
      };
    },
  },
  {
    id: 'w2_bakery_delivery',
    minWorld: 2,
    build: () => {
      const sweet = pick([
        { es: 'pastel', art: 'El', adj: 'dulce', en: 'cake', adjEn: 'sweet' },
        { es: 'pan', art: 'El', adj: 'fresco', en: 'bread', adjEn: 'fresh' },
      ]);
      return {
        title: 'Morning Bakery Note',
        englishPrompt: `Complete the note: "There are ten loaves/cakes in the oven! The ${sweet.en} is ${sweet.adjEn} and our bakery is open."`,
        messageSegments: ['', ` diez piezas en el horno. ${sweet.art} ${sweet.es} es ${sweet.adj} y `, ' cocina está ', '.'],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['Hay', 'Son', 'Están', 'Está']),
            correctAnswer: 'Hay',
            explanation: '"There are" is always "Hay".',
          },
          {
            id: 'b2',
            choices: shuffle(['nuestra', 'nuestro', 'nuestros', 'mis']),
            correctAnswer: 'nuestra',
            explanation: '"Cocina" is feminine singular → "nuestra cocina".',
          },
          {
            id: 'b3',
            choices: shuffle(['abierta', 'abierto', 'abiertas', 'cerrado']),
            correctAnswer: 'abierta',
            explanation: '"Cocina" is feminine singular → "abierta".',
          },
        ],
      };
    },
  },
  {
    id: 'w2_grandparents_visit',
    minWorld: 2,
    build: () => {
      const adj = pick([
        { es: 'contentos', en: 'happy' },
        { es: 'cansados', en: 'tired' },
      ]);
      return {
        title: 'Grandparents Visiting',
        englishPrompt: `Complete the note: "Our grandparents are in the garden. They are ${adj.en}, and their cups of tea are hot."`,
        messageSegments: ['', ' abuelos están en el jardín. Ellos están ', ` y sus tazas de té `, ' calientes.'],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['Nuestros', 'Nuestro', 'Nuestra', 'Nuestras']),
            correctAnswer: 'Nuestros',
            explanation: '"Abuelos" is masculine plural → "Nuestros".',
          },
          {
            id: 'b2',
            choices: shuffle([adj.es, adj.es.slice(0, -1), adj.es.slice(0, -2) + 'a', 'amable']),
            correctAnswer: adj.es,
            explanation: `"Ellos" is masculine plural → "${adj.es}".`,
          },
          {
            id: 'b3',
            choices: shuffle(['están', 'son', 'está', 'hay']),
            correctAnswer: 'están',
            explanation: 'Temperature of plural drinks uses "están".',
          },
        ],
      };
    },
  },
  {
    id: 'w2_city_postcard',
    minWorld: 2,
    build: () => {
      const spot = pick([
        { es: 'plaza', en: 'town square', adj: 'antigua', adjEn: 'historic' },
        { es: 'ciudad', en: 'city', adj: 'grande', adjEn: 'big' },
      ]);
      return {
        title: 'City Postcard',
        englishPrompt: `Complete the postcard: "This ${spot.en} is ${spot.adjEn}. There are many small cafés and our hotel is near here."`,
        messageSegments: [`La ${spot.es} `, ` muy ${spot.adj}. `, ' muchos cafés pequeños y nuestro hotel ', ' cerca de aquí.'],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['es', 'está', 'hay', 'son']),
            correctAnswer: 'es',
            explanation: `Inherent trait ("${spot.adjEn}") uses "ser" → es.`,
          },
          {
            id: 'b2',
            choices: shuffle(['Hay', 'Están', 'Son', 'Está']),
            correctAnswer: 'Hay',
            explanation: '"There are" always uses "Hay".',
          },
          {
            id: 'b3',
            choices: shuffle(['está', 'es', 'hay', 'están']),
            correctAnswer: 'está',
            explanation: 'Location ("cerca de aquí") always uses "estar" → está.',
          },
        ],
      };
    },
  },
  {
    id: 'w2_chef_note',
    minWorld: 2,
    build: () => {
      const chef = pick([
        { es: 'cocinero', en: 'chef', art: 'El', adj: 'mexicano', adjEn: 'Mexican' },
        { es: 'cocinera', en: 'chef', art: 'La', adj: 'española', adjEn: 'Spanish' },
      ]);
      return {
        title: "Chef's Pass Note",
        englishPrompt: `Complete the note: "The ${chef.en} is ${chef.adjEn}. The fish dish is ready, and the waiter is in the kitchen."`,
        messageSegments: [`${chef.art} ${chef.es} `, ` ${chef.adj}. El pescado `, ' listo, y el camarero está en ', ' cocina.'],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['es', 'está', 'hay', 'son']),
            correctAnswer: 'es',
            explanation: 'Nationality uses "ser" → es.',
          },
          {
            id: 'b2',
            choices: shuffle(['está', 'es', 'están', 'hay']),
            correctAnswer: 'está',
            explanation: 'Being ready right now uses "estar" → está.',
          },
          {
            id: 'b3',
            choices: shuffle(['la', 'el', 'una', 'un']),
            correctAnswer: 'la',
            explanation: '"Cocina" is feminine singular → "la cocina".',
          },
        ],
      };
    },
  },
  {
    id: 'w2_table_feedback',
    minWorld: 2,
    build: () => {
      const utensil = pick([
        { es: 'cuchara', art: 'esta', en: 'spoon', adj: 'sucia', adjEn: 'dirty' },
        { es: 'taza', art: 'esta', en: 'cup', adj: 'vacía', adjEn: 'empty' },
        { es: 'sopa', art: 'la', en: 'soup', adj: 'fría', adjEn: 'cold' },
      ]);
      return {
        title: 'Polite Table Request',
        englishPrompt: `Complete the note: "Excuse me, the ${utensil.en} is ${utensil.adjEn}. Is there a clean fork on the other table?"`,
        messageSegments: ['Perdón, la ', ` está ${utensil.adj}. ¿`, ' un tenedor ', ' en la otra mesa?'],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle([utensil.es, 'tenedor', 'vaso', 'plato']),
            correctAnswer: utensil.es,
            explanation: `Matches feminine singular "la ... ${utensil.adj}".`,
          },
          {
            id: 'b2',
            choices: shuffle(['Hay', 'Es', 'Está', 'Son']),
            correctAnswer: 'Hay',
            explanation: '"Is there...?" uses "Hay".',
          },
          {
            id: 'b3',
            choices: shuffle(['limpio', 'limpia', 'limpios', 'limpias']),
            correctAnswer: 'limpio',
            explanation: '"Un tenedor" is masculine singular → "limpio".',
          },
        ],
      };
    },
  },
  {
    id: 'w2_roommate_chore',
    minWorld: 2,
    build: () => {
      const room = pick([
        { es: 'baño', art: 'el', adj: 'limpio', en: 'bathroom', adjEn: 'clean' },
        { es: 'salón', art: 'el', adj: 'ordenado', en: 'living room', adjEn: 'tidy' },
      ]);
      return {
        title: 'Roommate Sticky Note',
        englishPrompt: `Complete the note: "Today our apartment is clean! The ${room.en} is clean and the windows are open."`,
        messageSegments: ['Hoy ', ' piso está limpio. El ', ` está limpio y las ventanas `, ' abiertas.'],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['nuestro', 'nuestra', 'nuestros', 'nuestras']),
            correctAnswer: 'nuestro',
            explanation: '"Piso" is masculine singular → "nuestro piso".',
          },
          {
            id: 'b2',
            choices: shuffle([room.es, 'cocina', 'mesa', 'casa']),
            correctAnswer: room.es,
            explanation: `Matches masculine singular "El ... limpio".`,
          },
          {
            id: 'b3',
            choices: shuffle(['están', 'son', 'está', 'hay']),
            correctAnswer: 'están',
            explanation: 'Open/closed state of plural windows uses "están".',
          },
        ],
      };
    },
  },
  {
    id: 'w2_family_jobs',
    minWorld: 2,
    build: () => {
      return {
        title: 'Family Portrait Note',
        englishPrompt: 'Complete the note: "My father is a baker, my mother is a doctor, and we are very happy today."',
        messageSegments: ['Mi padre ', ' panadero, ', ' madre es médica, y nosotros ', ' muy contentos hoy.'],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['es', 'está', 'hay', 'son']),
            correctAnswer: 'es',
            explanation: 'Professions use "ser" → es.',
          },
          {
            id: 'b2',
            choices: shuffle(['mi', 'mis', 'nuestros', 'sus']),
            correctAnswer: 'mi',
            explanation: '"Madre" is singular → "mi madre".',
          },
          {
            id: 'b3',
            choices: shuffle(['estamos', 'somos', 'están', 'son']),
            correctAnswer: 'estamos',
            explanation: 'Feeling happy today uses "estar" → estamos.',
          },
        ],
      };
    },
  },
  {
    id: 'w2_patio_pets',
    minWorld: 2,
    build: () => {
      return {
        title: 'Patio Guest Note',
        englishPrompt: 'Complete the note: "There are two cats near the table. They are small, and my coffee is on the chair!"',
        messageSegments: ['', ' dos gatos cerca de la mesa. Ellos ', ' pequeños, y mi café ', ' en la silla.'],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['Hay', 'Son', 'Están', 'Está']),
            correctAnswer: 'Hay',
            explanation: '"There are" always uses "Hay".',
          },
          {
            id: 'b2',
            choices: shuffle(['son', 'están', 'hay', 'es']),
            correctAnswer: 'son',
            explanation: 'Physical size ("pequeños") uses "ser" → son.',
          },
          {
            id: 'b3',
            choices: shuffle(['está', 'es', 'hay', 'están']),
            correctAnswer: 'está',
            explanation: 'Location ("on the chair") uses "estar" → está.',
          },
        ],
      };
    },
  },
  {
    id: 'w2_bank_errand',
    minWorld: 2,
    build: () => {
      return {
        title: 'Neighborhood Map Note',
        englishPrompt: 'Complete the note: "Is there a bank near the restaurant? Yes, it is behind the big square."',
        messageSegments: ['¿', ' un banco cerca del restaurante? Sí, ', ' detrás de la plaza ', '.'],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['Hay', 'Está', 'Es', 'Son']),
            correctAnswer: 'Hay',
            explanation: '"Is there...?" uses "Hay".',
          },
          {
            id: 'b2',
            choices: shuffle(['está', 'es', 'hay', 'están']),
            correctAnswer: 'está',
            explanation: 'Specific location uses "estar" → está.',
          },
          {
            id: 'b3',
            choices: shuffle(['grande', 'pequeño', 'nuevos', 'antiguo']),
            correctAnswer: 'grande',
            explanation: '"La plaza" is feminine singular; "grande" matches cleanly.',
          },
        ],
      };
    },
  },
  {
    id: 'w2_dinner_party',
    minWorld: 2,
    build: () => {
      return {
        title: 'Dinner Table Seating',
        englishPrompt: 'Complete the note: "Our guests are in the living room. There are four clean plates and cold bottles of water on the table."',
        messageSegments: ['', ' invitados están en el salón. ', ' cuatro platos limpios y botellas de agua ', ' en la mesa.'],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['Nuestros', 'Nuestro', 'Nuestra', 'Mi']),
            correctAnswer: 'Nuestros',
            explanation: '"Invitados" is masculine plural → "Nuestros".',
          },
          {
            id: 'b2',
            choices: shuffle(['Hay', 'Son', 'Están', 'Está']),
            correctAnswer: 'Hay',
            explanation: '"There are" uses "Hay".',
          },
          {
            id: 'b3',
            choices: shuffle(['fría', 'frío', 'fríos', 'frías']),
            correctAnswer: 'fría',
            explanation: 'Although "el agua" uses "el", "agua" is feminine singular → "agua fría".',
          },
        ],
      };
    },
  },
  {
    id: 'w2_shop_hours',
    minWorld: 2,
    build: () => {
      return {
        title: 'Shop Window Sign',
        englishPrompt: 'Complete the sign: "Our shop is open today! The bread is fresh and there are many sweet cakes."',
        messageSegments: ['Nuestra tienda ', ' abierta hoy. El pan ', ' fresco y ', ' muchos pasteles dulces.'],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['está', 'es', 'hay', 'son']),
            correctAnswer: 'está',
            explanation: 'Open/closed state uses "estar" → está.',
          },
          {
            id: 'b2',
            choices: shuffle(['es', 'está', 'son', 'hay']),
            correctAnswer: 'es',
            explanation: 'Characteristic ("fresh") uses "ser" → es.',
          },
          {
            id: 'b3',
            choices: shuffle(['hay', 'están', 'son', 'es']),
            correctAnswer: 'hay',
            explanation: '"There are" always uses "hay".',
          },
        ],
      };
    },
  },
  {
    id: 'w2_garden_tea',
    minWorld: 2,
    build: () => {
      return {
        title: 'Garden Tea Tray',
        englishPrompt: 'Complete the note: "My sister is in the garden. Her cups are ready, and there is sugar on the tray."',
        messageSegments: ['Mi hermana ', ' en el jardín. ', ' tazas están listas y ', ' azúcar en la mesa.'],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['está', 'es', 'hay', 'son']),
            correctAnswer: 'está',
            explanation: 'Location uses "estar" → está.',
          },
          {
            id: 'b2',
            choices: shuffle(['Sus', 'Su', 'Mi', 'Nuestra']),
            correctAnswer: 'Sus',
            explanation: '"Tazas" is plural → "Sus tazas".',
          },
          {
            id: 'b3',
            choices: shuffle(['hay', 'es', 'está', 'están']),
            correctAnswer: 'hay',
            explanation: '"There is" uses "hay".',
          },
        ],
      };
    },
  },
  {
    id: 'w2_clinic_note',
    minWorld: 2,
    build: () => {
      return {
        title: 'Clinic Desk Note',
        englishPrompt: 'Complete the note: "The doctor is very kind. He is in the hospital right now, and there are five patients waiting."',
        messageSegments: ['El médico ', ' muy amable. Él ', ' en el hospital ahora y ', ' cinco clientes cerca.'],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['es', 'está', 'hay', 'son']),
            correctAnswer: 'es',
            explanation: 'Personality trait ("kind") uses "ser" → es.',
          },
          {
            id: 'b2',
            choices: shuffle(['está', 'es', 'hay', 'son']),
            correctAnswer: 'está',
            explanation: 'Current location uses "estar" → está.',
          },
          {
            id: 'b3',
            choices: shuffle(['hay', 'son', 'están', 'está']),
            correctAnswer: 'hay',
            explanation: '"There are" uses "hay".',
          },
        ],
      };
    },
  },
  {
    id: 'w2_broken_chair',
    minWorld: 2,
    build: () => {
      return {
        title: 'Dining Room Repair',
        englishPrompt: 'Complete the note: "The small chair is broken, but there are two new chairs in the kitchen."',
        messageSegments: ['La silla ', ' está ', ', pero hay dos sillas ', ' en la cocina.'],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['pequeña', 'pequeño', 'pequeños', 'pequeñas']),
            correctAnswer: 'pequeña',
            explanation: '"La silla" is feminine singular → "pequeña".',
          },
          {
            id: 'b2',
            choices: shuffle(['rota', 'roto', 'rotas', 'rotos']),
            correctAnswer: 'rota',
            explanation: '"La silla" is feminine singular → "rota".',
          },
          {
            id: 'b3',
            choices: shuffle(['nuevas', 'nueva', 'nuevo', 'nuevos']),
            correctAnswer: 'nuevas',
            explanation: '"Dos sillas" is feminine plural → "nuevas".',
          },
        ],
      };
    },
  },
  {
    id: 'w2_breakfast_tray',
    minWorld: 2,
    build: () => {
      return {
        title: 'Morning Breakfast Tray',
        englishPrompt: 'Complete the note: "Good morning! Your eggs are hot, the apple is sweet, and my glass of juice is here."',
        messageSegments: ['¡Buenos días! Tus huevos ', ' calientes, la manzana ', ' dulce, y ', ' vaso de zumo está aquí.'],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['están', 'son', 'está', 'hay']),
            correctAnswer: 'están',
            explanation: 'Temperature ("hot") of plural eggs uses "están".',
          },
          {
            id: 'b2',
            choices: shuffle(['es', 'está', 'son', 'hay']),
            correctAnswer: 'es',
            explanation: 'Natural flavor ("sweet") uses "ser" → es.',
          },
          {
            id: 'b3',
            choices: shuffle(['mi', 'mis', 'nuestra', 'tu']),
            correctAnswer: 'mi',
            explanation: '"My glass" (singular) uses "mi vaso".',
          },
        ],
      };
    },
  },
  {
    id: 'w2_street_directions',
    minWorld: 2,
    build: () => {
      return {
        title: 'Street Corner Note',
        englishPrompt: 'Complete the note: "Our street is quiet. The park is far, but there is a small restaurant right here."',
        messageSegments: ['', ' calle es tranquila. El parque ', ' lejos, pero ', ' un restaurante pequeño aquí.'],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['Nuestra', 'Nuestro', 'Nuestras', 'Mis']),
            correctAnswer: 'Nuestra',
            explanation: '"Calle" is feminine singular → "Nuestra calle".',
          },
          {
            id: 'b2',
            choices: shuffle(['está', 'es', 'hay', 'están']),
            correctAnswer: 'está',
            explanation: 'Distance/location ("far") uses "estar" → está.',
          },
          {
            id: 'b3',
            choices: shuffle(['hay', 'es', 'está', 'son']),
            correctAnswer: 'hay',
            explanation: '"There is" uses "hay".',
          },
        ],
      };
    },
  },
  {
    id: 'w2_host_welcome',
    minWorld: 2,
    build: () => {
      return {
        title: 'Café Host Welcome',
        englishPrompt: 'Complete the welcome: "Hello, friends! We are your waiters today. The menus are on the table and the soup is delicious."',
        messageSegments: ['¡Hola, amigos! Nosotros ', ' vuestros camareros hoy. Los menús ', ' en la mesa y la sopa es ', '.'],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['somos', 'estamos', 'son', 'hay']),
            correctAnswer: 'somos',
            explanation: 'Role/identity for "nosotros" uses "somos".',
          },
          {
            id: 'b2',
            choices: shuffle(['están', 'son', 'está', 'hay']),
            correctAnswer: 'están',
            explanation: 'Location of plural menus uses "están".',
          },
          {
            id: 'b3',
            choices: shuffle(['deliciosa', 'delicioso', 'deliciosas', 'deliciosos']),
            correctAnswer: 'deliciosa',
            explanation: '"La sopa" is feminine singular → "deliciosa".',
          },
        ],
      };
    },
  },
  {
    id: 'w2_moving_day',
    minWorld: 2,
    build: () => {
      return {
        title: 'Moving Day Note',
        englishPrompt: 'Complete the note: "My new bed is in the bedroom. There are four boxes here, and our friends are very kind!"',
        messageSegments: ['Mi cama ', ' está en el dormitorio. ', ' cuatro cajas aquí y nuestros amigos ', ' muy amables.'],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['nueva', 'nuevo', 'nuevas', 'nuevos']),
            correctAnswer: 'nueva',
            explanation: '"Mi cama" is feminine singular → "nueva".',
          },
          {
            id: 'b2',
            choices: shuffle(['Hay', 'Son', 'Están', 'Está']),
            correctAnswer: 'Hay',
            explanation: '"There are" uses "Hay".',
          },
          {
            id: 'b3',
            choices: shuffle(['son', 'están', 'hay', 'somos']),
            correctAnswer: 'son',
            explanation: 'Inherent trait ("amables") uses "ser" → son.',
          },
        ],
      };
    },
  },
  {
    id: 'w2_weekend_visitors',
    minWorld: 2,
    build: () => {
      return {
        title: 'Visitors in Town',
        englishPrompt: 'Complete the note: "My friends from Mexico are at our house. They are young, and the house is full of music!"',
        messageSegments: ['', ' amigos de México ', ' en nuestra casa. Ellos son jóvenes y la casa está ', ' de alegría.'],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle(['Mis', 'Mi', 'Nuestro', 'Tu']),
            correctAnswer: 'Mis',
            explanation: '"Amigos" is plural → "Mis amigos".',
          },
          {
            id: 'b2',
            choices: shuffle(['están', 'son', 'hay', 'está']),
            correctAnswer: 'están',
            explanation: 'Location ("in our house") uses "estar" → están.',
          },
          {
            id: 'b3',
            choices: shuffle(['llena', 'lleno', 'llenas', 'llenos']),
            correctAnswer: 'llena',
            explanation: '"La casa" is feminine singular → "llena".',
          },
        ],
      };
    },
  },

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
      const actDist = Array.from(new Set(Object.values(actVerb.present))).filter((f) => f !== actConj).slice(0, 3);
      const tenerQue = isNosotros ? 'tenemos que' : 'tengo que';
      return {
        title: 'Weekly Routine Text',
        englishPrompt: `Complete the schedule: "${day.en} ${isNosotros ? 'we' : 'I'} get up early. Always ${isNosotros ? 'we' : 'I'} ${act.objEn} and then have to work."`,
        messageSegments: [`${day.es} ${isNosotros ? 'nosotros' : 'yo'} `, ' temprano. Siempre ', ` ${act.objEs} y luego `, ' trabajar en la oficina.'],
        messageBlanks: [
          {
            id: 'b1',
            choices: shuffle([refl, isNosotros ? 'me levanto' : 'se levanta', isNosotros ? 'levantamos' : 'levanto', 'se lavan']),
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
        englishPrompt: 'Complete the handoff: "At seven, I open the door, clean the tables, and we need to prepare fresh bread."',
        messageSegments: ['A las siete yo ', ' la puerta, ', ' las mesas y siempre ', ' preparar pan fresco.'],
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
        englishPrompt: 'Complete the note: "On Tuesdays my sister and I study Spanish, eat empanadas, and go to bed at ten."',
        messageSegments: ['Los martes mi hermana y yo ', ' español, ', ' empanadas y luego ', ' acostamos a las diez.'],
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
        messageSegments: ['Yo ', ` comprar ${item.es} `, ' mi madre. ¡Me ', ` mucho y pagué veinte euros por el regalo porque es ${item.comp}!`],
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
        englishPrompt: 'Complete the note: "Can we pay by card? I prefer those black jackets because they are better than the green ones."',
        messageSegments: ['¿', ' pagar con tarjeta nosotros? Yo ', ' esas chaquetas negras porque son ', ' que las verdes.'],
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
        messageSegments: ['Hoy ', ' mucho en la ciudad; por eso nosotros ', ' a tomar el metro. Sal del hotel y ', ` ${dir.phrase}.`],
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
        englishPrompt: 'Complete the text: "I am leaving the hotel now with my suitcase. We are waiting at the station and tomorrow we go to Madrid."',
        messageSegments: ['Ahora yo ', ' del hotel con mi maleta. Mis amigos están ', ' en la estación y mañana ', ' a viajar juntos.'],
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
        englishPrompt: 'Complete the invite: "Do you know the new café? On Saturday we want to invite you. Can you bring something?"',
        messageSegments: ['¡Hola! ¿', ' el café nuevo? El sábado hacemos una reunión y queremos ', ' con nosotros. ¿Puedes traer ', ' de música o comida?'],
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
        englishPrompt: 'Complete the note: "I prepared the file this morning and now I send it/them to my boss. Nobody is here yet, but I can finish early."',
        messageSegments: [`Preparé ${doc.es} esta mañana y ahora `, ' envío a mi jefe. Todavía no hay ', ' en la oficina, pero ', ' terminar temprano.'],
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
        messageSegments: ['Ayer caminé bajo la lluvia y anoche ', ' fiebre. Hoy me ', ` ${part.es}; por eso ya `, ' descansado en casa.'],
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
        englishPrompt: 'Complete the recap: "Last Saturday we went to the cinema and ate tacos. Today I have written an email to my friends."',
        messageSegments: ['El sábado pasado nosotros ', ' al cine y ', ' tacos con amigos. Hoy ya he ', ' un correo a todos.'],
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
        englishPrompt: 'Complete the postcard: "When I was a child, we used to travel in summer. Yesterday I bought a gift because it is her birthday, and tomorrow I give it to her."',
        messageSegments: ['Cuando era niño, nosotros siempre ', ` juntos en verano. Ayer compré ${gift.es} para mi madre `, ' es su cumpleaños. ¡Mañana ', ' doy en la fiesta!'],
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
        englishPrompt: 'Complete the story: "While we were preparing dinner, a surprise friend arrived. However, we finished everything on time and had a great evening."',
        messageSegments: ['Mientras ', ' la cena, llegó un amigo sorpresa. ', ', terminamos todo a tiempo y ', ' muy contentos.'],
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
        englishPrompt: 'Complete the message: "Which museum do you want to visit first, and why are you sleepy already?"',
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
        englishPrompt: 'Complete the note: "Yesterday I looked for my keys underneath the sofa. Then I asked the waiter and played music with my friends."',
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
        englishPrompt: 'Complete the note: "Last night the students read the schedule, and today they are playing soccer in front of the school."',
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
        englishPrompt: 'Complete the message: "Would you like to come with me tomorrow? I will make dinner early; please do not tell anyone yet!"',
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
        englishPrompt: 'Complete the note: "This bakery is very famous, and its chocolate cake is the best in the city! Tomorrow we will bring two boxes."',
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
        englishPrompt: 'Complete the note: "I just arrived at the café where we met last year! My friend who lives nearby is going to visit again tomorrow."',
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
        englishPrompt: 'Complete the message: "Last month I stopped drinking too much coffee and started walking in the park that is near my office."',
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

export function getEligibleScenarioIdsForWorld(worldNumber: number): string[] {
  const targetWorld = Math.max(2, Math.min(WORLDS.length, worldNumber));
  return SCENARIO_BLUEPRINTS.filter(
    (s) => s.minWorld <= targetWorld && (s.maxWorld === undefined || s.maxWorld >= targetWorld)
  ).map((s) => s.id);
}

export function buildModularMessageCloze(
  shiftNumber: number,
  worldNumber: number,
  tracker?: ShiftSessionTracker,
  evenAcrossWorlds: boolean = false,
  discoveredWordIds: string[] = [],
  wrongQuestions: TicketQuestion[] = []
): {
  frameId: string;
  question: Omit<TicketQuestion, 'featuredWordIds'>;
} {
  const targetWorld = Math.max(2, Math.min(WORLDS.length, worldNumber));
  const eligible = SCENARIO_BLUEPRINTS.filter(
    (s) => s.minWorld <= targetWorld && (s.maxWorld === undefined || s.maxWorld >= targetWorld)
  );

  const unusedEligible = tracker
    ? eligible.filter((s) => !tracker.usedFrameIds.has(s.id))
    : eligible;

  // Blend procedural NarrativeContext scenarios (~38% of draws or whenever static blueprints for this shift are exhausted)
  const useProcedural =
    unusedEligible.length === 0 || (!evenAcrossWorlds && Math.random() < 0.38);

  if (useProcedural) {
    const proc = buildProceduralNarrativeScenario(
      targetWorld,
      tracker,
      discoveredWordIds,
      wrongQuestions
    );
    const zones = ['MESA', 'MESA', 'BARRA', 'TERRAZA'];
    const tableLabel = `${pick(zones)} ${String(Math.floor(Math.random() * 14) + 1).padStart(2, '0')}`;
    return {
      frameId: proc.frameId,
      question: {
        id: `qm_${shiftNumber}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        stepId: 40,
        stepTitle: `Mini-Note · ${proc.title}`,
        inputMode: 'MESSAGE_CLOZE',
        tableLabel,
        dishName: proc.title,
        englishPrompt: proc.englishPrompt,
        spanishPrompt: proc.messageSegments.join(' ___ '),
        messageSegments: proc.messageSegments,
        messageBlanks: proc.messageBlanks,
        correctAnswer: proc.messageBlanks.map((b) => b.correctAnswer).join(' / '),
        explanation:
          proc.messageBlanks[0]?.explanation ||
          'Read all sentences together to match tense and agreement.',
      },
    };
  }

  // In Worlds 3+, give preference to unused scenarios created specifically for the active world,
  // unless evenAcrossWorlds is set (e.g. Recipe #40 practice) where all scenarios rotate evenly.
  const unusedWorldSpecific = !evenAcrossWorlds
    ? eligible
        .filter((s) => s.minWorld === targetWorld && (!tracker || !tracker.usedFrameIds.has(s.id)))
        .map((s) => s.id)
    : [];

  const chosenId =
    unusedWorldSpecific.length > 0 && Math.random() < 0.55
      ? pick(unusedWorldSpecific)
      : drawNextScenarioId(
          eligible.map((s) => s.id),
          tracker
        );

  const blueprint = eligible.find((s) => s.id === chosenId) || eligible[0];
  const built = blueprint.build();

  const zones = ['MESA', 'MESA', 'BARRA', 'TERRAZA'];
  const tableLabel = `${pick(zones)} ${String(Math.floor(Math.random() * 14) + 1).padStart(2, '0')}`;

  return {
    frameId: blueprint.id,
    question: {
      id: `qm_${shiftNumber}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      stepId: 40,
      stepTitle: `Mini-Note · ${built.title}`,
      inputMode: 'MESSAGE_CLOZE',
      tableLabel,
      dishName: built.title,
      englishPrompt: built.englishPrompt,
      spanishPrompt: built.messageSegments.join(' ___ '),
      messageSegments: built.messageSegments,
      messageBlanks: built.messageBlanks,
      correctAnswer: built.messageBlanks.map((b) => b.correctAnswer).join(' / '),
      explanation:
        built.messageBlanks[0]?.explanation ||
        'Read all sentences together to match tense and agreement.',
    },
  };
}
