import { ScenarioBlueprint, pick, shuffle } from '../types';

export const WORLD_2_SCENARIOS_B: ScenarioBlueprint[] = [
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
];
