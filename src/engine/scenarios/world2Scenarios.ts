import { ScenarioBlueprint, pick, shuffle } from './types';

export const WORLD_2_SCENARIOS: ScenarioBlueprint[] = [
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
];
