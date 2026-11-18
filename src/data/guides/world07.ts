import { ShiftVisualGuide, t } from './types';

// World 7 grammar step guides: Steps 19, 20, 21, 35, 37, 38
export const WORLD_07_STEP_GUIDES: Record<number, ShiftVisualGuide> = {
  19: {
    title: 'Shortcutting Items: "It" & "Them" (DOP)',
    badge: 'lo, la, los, las',
    serverGreeting:
      'Instead of repeating "the coffee" or "the cookies" ten times, swap the item for a tiny shortcut word ("it" or "them" — direct object pronoun) BEFORE the verb!',
    rules: [
      {
        headline: 'Match the shortcut to gender + count: lo, la, los, las',
        detail:
          'el (1 masc.) → lo · la (1 fem.) → la · los (2+ masc.) → los · las (2+ fem.) → las.',
        transformations: [
          {
            before: [t('el ', 'article'), t('menú → '), t('lo', 'pronoun'), t(' · la ', 'article'), t('cuenta → '), t('la', 'pronoun')],
            after: [t('los ', 'article'), t('platos → '), t('los', 'pronoun'), t(' · las ', 'article'), t('tazas → '), t('las', 'pronoun')],
            english: 'lo / la = it · los / las = them',
          },
        ],
      },
      {
        headline: 'Put it RIGHT BEFORE the action verb',
        detail:
          'Think: "It I bring" instead of "I bring it"!',
        transformations: [
          {
            before: [t('Traigo '), t('el café', 'article'), t('.')],
            after: [t('Lo', 'pronoun'), t(' traigo ahora.')],
            english: 'I bring the coffee → I bring it now.',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('¿El correo? Yo '), t('lo', 'pronoun'), t(' escribo ahora.')], en: 'The email? I write it now.' },
      { es: [t('¿La llave? '), t('La', 'pronoun'), t(' tengo aquí.')], en: 'The key? I have it here.' },
      { es: [t('¿Los billetes? '), t('Los', 'pronoun'), t(' compré ayer.')], en: 'The tickets? I bought them yesterday.' },
      { es: [t('¿Las fotos? '), t('Las', 'pronoun'), t(' veo luego.')], en: 'The photos? I see them later.' },
    ],
  },

  20: {
    title: '"To Him / Her / Us" (Indirect Object Pronouns)',
    badge: 'me, te, le, nos, les',
    serverGreeting:
      'When we pass a plate TO a guest, or send a note TO a coworker, use a tiny "to whom" word (indirect object pronoun) right in front of the verb!',
    rules: [
      {
        headline: 'Pick who receives it: me, te, le, nos, os, les',
        detail:
          'Notice: "le" means "to him / to her / to you (polite)" and "les" means "to them / to you all"—they do NOT change for masculine or feminine!',
        transformations: [
          {
            before: [t('le', 'pronoun'), t(' (to 1 person)  vs.  '), t('les', 'pronoun'), t(' (to 2+ people)')],
            english: 'always goes before the conjugated verb',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Le', 'pronoun'), t(' doy el menú al invitado.')], en: 'I give the menu to the guest.' },
      { es: [t('¿'), t('Me', 'pronoun'), t(' traes un vaso de agua?')], en: 'Will you bring me a glass of water?' },
      { es: [t('Nuestro amigo '), t('nos', 'pronoun'), t(' escribe hoy.')], en: 'Our friend writes to us today.' },
      { es: [t('Les', 'pronoun'), t(' preparo dos cafés ahora.')], en: 'I prepare two coffees for them now.' },
    ],
  },

  21: {
    title: 'Gluing Pronouns to Base Verbs (comprarlo)',
    badge: 'comprarlo, llamarte',
    serverGreeting:
      'Here’s a neat 2-verb trick! When you have a helper verb + an -ar/-er/-ir base verb (infinitive), you can glue "it/him/me/yourself" right onto the end of the base verb!',
    rules: [
      {
        headline: 'Helper verb + base verb + glued pronoun = one smooth word',
        detail:
          'Works after querer (want), poder (can), ir a (going to), tener que (have to), and -ando/-iendo!',
        transformations: [
          {
            before: [t('Voy a comprar '), t('el regalo', 'article')],
            after: [t('Voy a comprar'), t('lo', 'pronoun')],
            english: 'I am going to buy the gift → I am going to buy it',
          },
          {
            before: [t('Quiero llamar '), t('a ti', 'article')],
            after: [t('Quiero llamar'), t('te', 'pronoun')],
            english: 'I want to call you',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('¿Puedes abrir'), t('la', 'pronoun'), t(', por favor?')], en: 'Can you open it, please?' },
      { es: [t('Voy a probar'), t('los', 'pronoun'), t(' mañana.')], en: 'I am going to try them tomorrow.' },
      { es: [t('Tienes que levantar'), t('te', 'pronoun'), t(' temprano.')], en: 'You have to get up early.' },
      { es: [t('Queremos ayudar'), t('te', 'pronoun'), t(' con la mesa.')], en: 'We want to help you with the table.' },
    ],
  },

  35: {
    title: 'Choosing "Por" vs. "Para" (Both Mean "For"!)',
    badge: 'por / para',
    serverGreeting:
      'Both "por" and "para" often translate as "for", so here’s the secret: PARA points forward at a target (who it’s for, a goal, a deadline); POR looks at an exchange, price, or reason!',
    rules: [
      {
        headline: 'Use PARA for: Recipient ("for you"), Goal ("in order to"), Deadline ("by Friday")',
        detail:
          'Think of PARA like an arrow pointing toward a destination or person.',
        transformations: [
          {
            before: [t('Este café es '), t('para', 'connector'), t(' mi jefe.')],
            after: [t('La tarea es '), t('para', 'connector'), t(' el lunes.')],
            english: 'for my manager (recipient) · due by Monday (deadline)',
          },
        ],
      },
      {
        headline: 'Use POR for: Price/Exchange ("20 euros for..."), Reason ("because of"), Route ("through")',
        detail:
          'Any time money or trades happen, or you say "thanks for", choose POR!',
        transformations: [
          {
            before: [t('Pagué diez euros '), t('por', 'connector'), t(' el libro.')],
            after: [t('Caminamos '), t('por', 'connector'), t(' el parque.')],
            english: 'for 10 euros (exchange) · through the park (route)',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('Este regalo es '), t('para', 'connector'), t(' ti.')], en: 'This gift is for you.' },
      { es: [t('Gracias '), t('por', 'connector'), t(' tu ayuda.')], en: 'Thank you for your help.' },
      { es: [t('Estudio '), t('para', 'connector'), t(' hablar mejor.')], en: 'I study in order to speak better.' },
      { es: [t('Compré pan '), t('por', 'connector'), t(' dos euros.')], en: 'I bought bread for two euros.' },
    ],
  },

  37: {
    title: 'Two Ways to Say "To Know" (Saber vs. Conocer)',
    badge: 'sé / conozco',
    serverGreeting:
      'English uses "know" for everything, while Spanish splits it into two helpful words: SABER for facts & skills, and CONOCER for people & places you’ve met or visited!',
    rules: [
      {
        headline: 'SABER (yo sé): facts, answers, or knowing HOW TO do something',
        detail:
          'When "saber" is followed by a base verb (-ar/-er/-ir), it means "know how to..."!',
        transformations: [
          {
            before: [t('Yo '), t('sé', 'stem'), t(' la respuesta / '), t('sé', 'stem'), t(' cocinar.')],
            english: 'I know the answer. / I know how to cook.',
          },
        ],
      },
      {
        headline: 'CONOCER (yo conozco): being familiar with a person, city, or café',
        detail:
          'Use "conocer a" before a person!',
        transformations: [
          {
            before: [t('Yo '), t('conozco', 'stem'), t(' Madrid / '), t('conozco', 'stem'), t(' a tu jefe.')],
            english: 'I know Madrid. / I know your manager.',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('¿'), t('Sabes', 'stem'), t(' dónde está el baño?')], en: 'Do you know where the bathroom is?' },
      { es: [t('No '), t('sé', 'stem'), t(' hablar italiano.')], en: 'I do not know how to speak Italian.' },
      { es: [t('¿'), t('Conoces', 'stem'), t(' este restaurante?')], en: 'Do you know (are you familiar with) this restaurant?' },
      { es: [t('Conozco', 'stem'), t(' bien al cocinero.')], en: 'I know the chef well.' },
    ],
  },

  38: {
    title: 'Something, Nothing & Nobody (Indefinites & Negatives)',
    badge: 'algo/nada, alguien/nadie',
    serverGreeting:
      'Good news: in Spanish, double negatives are NOT a mistake—they are required! Whenever "nada", "nadie", or "nunca" goes after the verb, keep "no" in front!',
    rules: [
      {
        headline: 'Match each positive word to its negative twin',
        detail:
          'algo (something) ↔ nada (nothing) · alguien (someone) ↔ nadie (nobody) · también (also) ↔ tampoco (neither).',
        transformations: [
          {
            before: [t('¿Quieres '), t('algo', 'pronoun'), t('?')],
            after: [t('No', 'connector'), t(' quiero '), t('nada', 'pronoun'), t('.')],
            english: 'Do you want something? → I do not want anything.',
          },
          {
            before: [t('¿Hay '), t('alguien', 'pronoun'), t(' aquí?')],
            after: [t('No', 'connector'), t(' hay '), t('nadie', 'pronoun'), t('.')],
            english: 'Is someone here? → Nobody is here.',
          },
        ],
      },
    ],
    menuExamples: [
      { es: [t('No', 'connector'), t(' necesito '), t('nada', 'pronoun'), t(', gracias.')], en: 'I do not need anything, thank you.' },
      { es: [t('Hoy '), t('no', 'connector'), t(' vino '), t('nadie', 'pronoun'), t('.')], en: 'Nobody came today.' },
      { es: [t('Yo '), t('también', 'connector'), t(' prefiero el té.')], en: 'I also prefer tea.' },
      { es: [t('Yo '), t('tampoco', 'connector'), t(' tengo efectivo.')], en: 'I do not have cash either.' },
    ],
  },
};
