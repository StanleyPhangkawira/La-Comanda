import { ScenarioBlueprint, pick, shuffle } from './types';

/**
 * Genuine World 1 Mini-Notes (Shifts 12, 22, 29 — Tour 1 Café Basics).
 * Strictly uses only World 1 vocabulary and grammar (greetings, el/la, un/una,
 * adjective agreement, and ser/tener basics) — never leaks untaught World 2+ estar/hay!
 */
export const WORLD_1_SCENARIOS: ScenarioBlueprint[] = [
  {
    id: 'w1_breakfast_napkin',
    minWorld: 1,
    maxWorld: 1,
    build: () => {
      const drink = pick([
        { es: 'café', art: 'un', adjM: 'caliente', en: 'hot coffee' },
        { es: 'té', art: 'un', adjM: 'dulce', en: 'sweet tea' },
        { es: 'zumo', art: 'un', adjM: 'fresco', en: 'fresh juice' },
      ]);
      return {
        title: 'Breakfast Napkin Note',
        englishPrompt: `Complete the café note: "Good morning! A ${drink.en} and the bread, please. Thank you!"`,
        messageSegments: [
          '¡Buenos ',
          `! ${drink.art.charAt(0).toUpperCase() + drink.art.slice(1)} ${drink.es} `,
          ' y ',
          ' pan, por favor. ¡Gracias!',
        ],
        messageBlanks: [
          {
            id: 'w1_b1',
            choices: shuffle(['días', 'tardes', 'noches', 'café']),
            correctAnswer: 'días',
            explanation: '"¡Buenos días!" means "Good morning!".',
          },
          {
            id: 'w1_b2',
            choices: shuffle([drink.adjM, 'fría', 'buenas', 'pequeña']),
            correctAnswer: drink.adjM,
            explanation: `"${drink.es}" is masculine singular, so it takes "${drink.adjM}".`,
          },
          {
            id: 'w1_b3',
            choices: shuffle(['el', 'la', 'los', 'las']),
            correctAnswer: 'el',
            explanation: '"Pan" is masculine singular → "el pan".',
          },
        ],
      };
    },
  },
  {
    id: 'w1_table_order',
    minWorld: 1,
    maxWorld: 1,
    build: () => {
      const femItem = pick([
        { es: 'sopa', adj: 'caliente', en: 'hot soup' },
        { es: 'ensalada', adj: 'fresca', en: 'fresh salad' },
        { es: 'leche', adj: 'fría', en: 'cold milk' },
      ]);
      return {
        title: 'Morning Counter Note',
        englishPrompt: `Complete the note: "Hello! I want the ${femItem.en} without sugar, please."`,
        messageSegments: [
          '¡Hola! Quiero ',
          ` ${femItem.es} `,
          ' ',
          ' azúcar, por favor.',
        ],
        messageBlanks: [
          {
            id: 'w1_b4',
            choices: shuffle(['la', 'el', 'los', 'un']),
            correctAnswer: 'la',
            explanation: `"${femItem.es}" is feminine singular → "la ${femItem.es}".`,
          },
          {
            id: 'w1_b5',
            choices: shuffle([femItem.adj, 'fresco', 'frío', 'buenos']),
            correctAnswer: femItem.adj,
            explanation: `"${femItem.es}" is feminine singular → "${femItem.adj}".`,
          },
          {
            id: 'w1_b6',
            choices: shuffle(['sin', 'con', 'y', 'o']),
            correctAnswer: 'sin',
            explanation: '"Sin" means "without" ("sin azúcar").',
          },
        ],
      };
    },
  },
  {
    id: 'w1_fruit_basket',
    minWorld: 1,
    maxWorld: 1,
    build: () => ({
      title: 'Fruit & Bakery Note',
      englishPrompt: 'Complete the note: "Good afternoon! Some sweet apples and a big cheese, please."',
      messageSegments: [
        '¡Buenas ',
        '! ',
        ' manzanas dulces y un queso ',
        ', por favor.',
      ],
      messageBlanks: [
        {
          id: 'w1_b7',
          choices: shuffle(['tardes', 'días', 'gracias', 'hola']),
          correctAnswer: 'tardes',
          explanation: '"¡Buenas tardes!" means "Good afternoon!".',
        },
        {
          id: 'w1_b8',
          choices: shuffle(['Unas', 'Unos', 'Una', 'El']),
          correctAnswer: 'Unas',
          explanation: '"Manzanas" is feminine plural → "unas manzanas".',
        },
        {
          id: 'w1_b9',
          choices: shuffle(['grande', 'grandes', 'pequeña', 'dulces']),
          correctAnswer: 'grande',
          explanation: '"Queso" is singular → "un queso grande".',
        },
      ],
    }),
  },
  {
    id: 'w1_lunch_special',
    minWorld: 1,
    maxWorld: 1,
    build: () => ({
      title: 'Café Lunch Note',
      englishPrompt: 'Complete the note: "Hello! A chicken with rice and the water, please. Very good!"',
      messageSegments: [
        '¡Hola! ',
        ' pollo ',
        ' arroz y el agua, por favor. ¡',
        ' bueno!',
      ],
      messageBlanks: [
        {
          id: 'w1_b10',
          choices: shuffle(['Un', 'Una', 'Unos', 'Las']),
          correctAnswer: 'Un',
          explanation: '"Pollo" is masculine singular → "un pollo".',
        },
        {
          id: 'w1_b11',
          choices: shuffle(['con', 'sin', 'no', 'pero']),
          correctAnswer: 'con',
          explanation: '"Con" means "with" ("pollo con arroz").',
        },
        {
          id: 'w1_b12',
          choices: shuffle(['Muy', 'No', 'Sin', 'Pero']),
          correctAnswer: 'Muy',
          explanation: '"Muy bueno" means "very good".',
        },
      ],
    }),
  },
];
