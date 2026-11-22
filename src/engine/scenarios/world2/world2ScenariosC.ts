import { ScenarioBlueprint, pick, shuffle } from '../types';

export const WORLD_2_SCENARIOS_C: ScenarioBlueprint[] = [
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
