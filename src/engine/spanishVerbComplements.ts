import { NounEntry, VerbEntry, VerbPerson } from '../types/game';
import { shuffleArray } from './spanishTextNormalization';

const ENGLISH_VERB_BASE_MAP: Record<string, string> = {
  tomar: 'drink',
  llevar: 'carry',
  pensar: 'think',
  poder: 'can',
  probar: 'try',
  hacer: 'make',
  poner: 'set',
  salir: 'leave',
  decir: 'say',
  ver: 'see',
  empezar: 'start',
  comenzar: 'begin',
  terminar: 'finish',
  acabar: 'finish',
  buscar: 'look for',
  esperar: 'wait for',
  pedir: 'order',
  elegir: 'choose',
  seguir: 'follow',
  costar: 'cost',
  valer: 'cost',
  necesitar: 'need',
  deber: 'should',
  sentir: 'feel',
  traer: 'bring',
  enviar: 'send',
  invitar: 'invite',
  entrar: 'enter',
  girar: 'turn',
  cruzar: 'cross',
  sonar: 'ring',
  mirar: 'look at',
  romper: 'break',
  interesar: 'interest',
  parecer: 'seem',
  conducir: 'drive',
  subir: 'go up',
  bajar: 'go down',
  desayunar: 'have breakfast',
  cenar: 'have dinner',
  saber: 'know',
  conocer: 'know',
};

export function getEnglishVerbBase(verb: VerbEntry): string {
  return (
    ENGLISH_VERB_BASE_MAP[verb.infinitive] ||
    verb.englishInf.replace(/\s*\([^)]*\)/g, '').split('/')[0].trim()
  );
}

export function conjugateEnglishPresent(verb: VerbEntry, is3rdSg: boolean): string {
  const base = getEnglishVerbBase(verb);
  if (base === 'can') return 'can';
  if (!is3rdSg) return base;
  if (base === 'have') return 'has';
  if (base === 'be') return 'is';
  if (base === 'do') return 'does';
  if (base === 'go') return 'goes';
  const parts = base.split(' ');
  const first = parts[0];
  let inflected = first;
  if (/(ch|sh|s|x|z|o)$/i.test(first)) {
    inflected = `${first}es`;
  } else if (/[^aeiou]y$/i.test(first)) {
    inflected = `${first.slice(0, -1)}ies`;
  } else {
    inflected = `${first}s`;
  }
  return parts.length > 1 ? [inflected, ...parts.slice(1)].join(' ') : inflected;
}

export function getEnglishGoingToInf(verb: VerbEntry): string {
  const base = getEnglishVerbBase(verb);
  return base === 'can' ? 'be able to' : base;
}

const ENGLISH_PAST_PARTICIPLE_IRREGULARS: Record<string, string> = {
  tomar: 'drunk',
  comer: 'eaten',
  beber: 'drunk',
  escribir: 'written',
  hablar: 'spoken',
  salir: 'left',
  venir: 'come',
  ir: 'gone',
  ver: 'seen',
  hacer: 'made',
  poner: 'put',
  decir: 'said',
  abrir: 'opened',
  volver: 'returned',
  elegir: 'chosen',
  dar: 'given',
  encontrar: 'found',
  olvidar: 'forgotten',
  perder: 'lost',
  ganar: 'won',
  seguir: 'followed',
  dormir: 'slept',
  romper: 'broken',
  traer: 'brought',
  enviar: 'sent',
  sentir: 'felt',
  conducir: 'driven',
  saber: 'known',
  conocer: 'known',
};

export function getEnglishPastParticiple(verb: VerbEntry): string {
  return ENGLISH_PAST_PARTICIPLE_IRREGULARS[verb.infinitive] || verb.englishPast;
}

const IRREGULAR_FUTURE_STEMS: Record<string, string> = {
  tener: 'tendr',
  poder: 'podr',
  poner: 'pondr',
  salir: 'saldr',
  venir: 'vendr',
  hacer: 'har',
  decir: 'dir',
  saber: 'sabr',
  querer: 'querr',
  haber: 'habr',
  caber: 'cabr',
  valer: 'valdr',
};

export function getFutureStem(verbOrInfinitive: VerbEntry | string): string {
  if (typeof verbOrInfinitive === 'string') {
    const clean = verbOrInfinitive.trim().toLowerCase();
    return IRREGULAR_FUTURE_STEMS[clean] || clean;
  }
  if (verbOrInfinitive.futureStem) return verbOrInfinitive.futureStem;
  return (
    IRREGULAR_FUTURE_STEMS[verbOrInfinitive.infinitive] || verbOrInfinitive.infinitive
  );
}

const FUTURE_ENDINGS: Record<VerbPerson, string> = {
  'yo': 'é',
  'tú': 'ás',
  'él/ella/ud.': 'á',
  'nosotros': 'emos',
  'vosotros': 'éis',
  'ellos/ellas/uds.': 'án',
};

const CONDITIONAL_ENDINGS: Record<VerbPerson, string> = {
  'yo': 'ía',
  'tú': 'ías',
  'él/ella/ud.': 'ía',
  'nosotros': 'íamos',
  'vosotros': 'íais',
  'ellos/ellas/uds.': 'ían',
};

export function getFutureConjugation(
  verbOrInfinitive: VerbEntry | string,
  personKey: VerbPerson
): string {
  return `${getFutureStem(verbOrInfinitive)}${FUTURE_ENDINGS[personKey]}`;
}

export function getConditionalConjugation(
  verbOrInfinitive: VerbEntry | string,
  personKey: VerbPerson
): string {
  return `${getFutureStem(verbOrInfinitive)}${CONDITIONAL_ENDINGS[personKey]}`;
}

export interface NounHelperCallbacks {
  defArt: (noun: NounEntry, plural?: boolean) => string;
  getDop: (noun: NounEntry, plural?: boolean) => 'lo' | 'la' | 'los' | 'las';
  hasNounTag: (noun: NounEntry, tag: NonNullable<NounEntry['semanticTags']>[number]) => boolean;
  isPhysicalNoun: (noun: NounEntry) => boolean;
  isMassNoun: (noun: NounEntry) => boolean;
}

export function buildDynamicComplementsForVerb(
  verb: VerbEntry,
  activeNouns: NounEntry[],
  helpers: NounHelperCallbacks
): Array<{ es: string; en: string; dop: 'lo' | 'la' | 'los' | 'las' }> {
  const { defArt, getDop, hasNounTag, isPhysicalNoun, isMassNoun } = helpers;
  const results = [...verb.sampleObjects];
  const nonBuyableStructural = new Set(['basura', 'suelo', 'pared', 'techo', 'ropa']);
  const physicalObjects = shuffleArray(
    activeNouns.filter(
      (n) =>
        (n.category === 'food' ||
          n.category === 'drink' ||
          n.category === 'object' ||
          n.category === 'kitchen') &&
        isPhysicalNoun(n) &&
        !nonBuyableStructural.has(n.singular.toLowerCase())
    )
  );
  const foods = shuffleArray(activeNouns.filter((n) => n.category === 'food' || hasNounTag(n, 'edible')));
  const drinks = shuffleArray(activeNouns.filter((n) => n.category === 'drink' || hasNounTag(n, 'drinkable')));
  const places = shuffleArray(activeNouns.filter((n) => n.category === 'place' || hasNounTag(n, 'place')));
  const clothing = shuffleArray(activeNouns.filter((n) => hasNounTag(n, 'clothing')));

  switch (verb.infinitive) {
    case 'tomar':
    case 'beber':
      for (const n of drinks) {
        results.push({ es: `${defArt(n)} ${n.singular}`, en: `the ${n.englishSg}`, dop: getDop(n) });
      }
      break;
    case 'comer':
    case 'cocinar':
    case 'probar':
    case 'compartir':
    case 'servir':
      for (const n of foods) {
        results.push({ es: `${defArt(n)} ${n.singular}`, en: `the ${n.englishSg}`, dop: getDop(n) });
      }
      break;
    case 'preparar':
      for (const n of [...foods, ...drinks].slice(0, 12)) {
        results.push({ es: `${defArt(n)} ${n.singular}`, en: `the ${n.englishSg}`, dop: getDop(n) });
      }
      break;
    case 'pedir': {
      const orderables = shuffleArray([
        ...foods,
        ...drinks,
        ...activeNouns.filter((n) => n.singular === 'cuenta' || n.singular === 'menú'),
      ]).slice(0, 14);
      for (const n of orderables) {
        results.push({ es: `${defArt(n)} ${n.singular}`, en: `the ${n.englishSg}`, dop: getDop(n) });
      }
      break;
    }
    case 'comprar':
    case 'vender':
    case 'querer':
    case 'preferir':
    case 'buscar':
    case 'encontrar':
    case 'elegir':
    case 'tener':
      for (const n of physicalObjects.slice(0, 16)) {
        const usePl = n.category === 'object' && !n.invariablePlural && !isMassNoun(n) && Math.random() < 0.35;
        results.push({
          es: `${defArt(n, usePl)} ${usePl ? n.plural : n.singular}`,
          en: `the ${usePl ? n.englishPl : n.englishSg}`,
          dop: getDop(n, usePl),
        });
      }
      break;
    case 'llevar':
    case 'usar':
    case 'traer':
      for (const n of [...clothing, ...physicalObjects].slice(0, 14)) {
        results.push({ es: `${defArt(n)} ${n.singular}`, en: `the ${n.englishSg}`, dop: getDop(n) });
      }
      break;
    case 'limpiar':
      for (const n of activeNouns.filter(
        (x) =>
          x.category === 'kitchen' ||
          hasNounTag(x, 'furniture') ||
          x.id === 'nx_casa' ||
          x.id === 'nx_salon' ||
          x.id === 'nx_bano'
      )) {
        results.push({ es: `${defArt(n)} ${n.singular}`, en: `the ${n.englishSg}`, dop: getDop(n) });
      }
      break;
    case 'abrir':
    case 'cerrar':
      for (const n of activeNouns.filter(
        (x) =>
          x.id === 'n61' ||
          x.id === 'n62' ||
          x.id === 'n63' ||
          x.id === 'nx_tienda' ||
          x.id === 'n58' ||
          x.id === 'nx_maleta' ||
          x.id === 'nx_oficina'
      )) {
        results.push({ es: `${defArt(n)} ${n.singular}`, en: `the ${n.englishSg}`, dop: getDop(n) });
      }
      break;
    case 'ir':
      for (const p of places) {
        const prep = p.gender === 'm' ? 'al' : 'a la';
        results.push({ es: `${prep} ${p.singular}`, en: `to the ${p.englishSg}`, dop: getDop(p) });
      }
      break;
    case 'ver':
      for (const n of physicalObjects.slice(0, 10)) {
        results.push({ es: `${defArt(n)} ${n.singular}`, en: `the ${n.englishSg}`, dop: getDop(n) });
      }
      for (const p of places.slice(0, 5)) {
        results.push({ es: `${defArt(p)} ${p.singular}`, en: `the ${p.englishSg}`, dop: getDop(p) });
      }
      break;
    default:
      break;
  }

  if (results.length === 0) {
    const mapped = SAFE_VERB_COMPLEMENTS[verb.infinitive];
    if (mapped) {
      results.push(...mapped);
    }
  }

  if (results.length === 0) {
    for (const p of places.slice(0, 3)) {
      results.push({ es: `en ${defArt(p)} ${p.singular}`, en: `at the ${p.englishSg}`, dop: getDop(p) });
    }
    const abstractObjects = shuffleArray(
      activeNouns.filter(
        (n) =>
          hasNounTag(n, 'abstract') &&
          !hasNounTag(n, 'edible') &&
          !hasNounTag(n, 'drinkable')
      )
    );
    if (results.length === 0 && abstractObjects.length > 0 && !INTRANSITIVE_VERBS.has(verb.infinitive)) {
      for (const n of abstractObjects.slice(0, 2)) {
        results.push({ es: `${defArt(n)} ${n.singular}`, en: `the ${n.englishSg}`, dop: getDop(n) });
      }
    }
    if (results.length === 0) {
      results.push(
        { es: 'con calma', en: 'calmly', dop: 'lo' },
        { es: 'sin prisa', en: 'without rushing', dop: 'lo' },
        { es: 'algo nuevo', en: 'something new', dop: 'lo' }
      );
    }
  }

  const seen = new Set<string>();
  return results.filter((r) => {
    if (seen.has(r.es)) return false;
    seen.add(r.es);
    return true;
  });
}

const INTRANSITIVE_VERBS = new Set([
  'toser', 'estornudar', 'llorar', 'gritar', 'reír', 'sonreír', 'nadar', 'correr',
  'pedalear', 'volar', 'circular', 'despegar', 'aterrizar', 'caer', 'crecer', 'nacer',
  'madurar', 'permanecer', 'suceder', 'ocurrir', 'emerger', 'surgir', 'evolucionar',
  'coexistir', 'perdurar', 'prosperar', 'fracasar', 'desplomar', 'repuntar', 'despejar',
  'bañar', 'afeitar', 'peinar', 'maquillar', 'relajar', 'quejar', 'disculpar', 'convivir',
  'congeniar', 'vacilar', 'presumir', 'bromear', 'competir', 'participar', 'conversar',
  'dialogar', 'departir', 'coincidir', 'disentir', 'discrepar', 'opinar', 'reflexionar',
  'meditar', 'razonar', 'especular', 'deliberar', 'cooperar', 'mediar', 'interceder',
  'protestar', 'votar', 'luchar', 'innovar', 'soler', 'despertar', 'dormir',
]);

const SAFE_VERB_COMPLEMENTS: Record<
  string,
  Array<{ es: string; en: string; dop: 'lo' | 'la' | 'los' | 'las' }>
> = {
  respirar: [{ es: 'aire fresco', en: 'fresh air', dop: 'lo' }],
  alimentar: [{ es: 'al equipo', en: 'the team', dop: 'lo' }],
  hidratar: [{ es: 'el cuerpo', en: 'the body', dop: 'lo' }],
  acelerar: [{ es: 'el proceso', en: 'the process', dop: 'lo' }],
  recuperar: [
    { es: 'la energía', en: 'energy', dop: 'la' },
    { es: 'el tiempo', en: 'the time', dop: 'lo' },
  ],
  reunir: [
    { es: 'los datos', en: 'the data', dop: 'los' },
    { es: 'al equipo', en: 'the team', dop: 'lo' },
  ],
  sufragar: [{ es: 'los gastos', en: 'the expenses', dop: 'los' }],
  apuntar: [{ es: 'la dirección', en: 'the address', dop: 'la' }],
  procurar: [{ es: 'una solución', en: 'a solution', dop: 'la' }],
  disfrazar: [{ es: 'la verdad', en: 'the truth', dop: 'la' }],
  acordar: [{ es: 'una fecha', en: 'a date', dop: 'la' }],
  carecer: [{ es: 'de recursos', en: 'resources', dop: 'los' }],
  dudar: [{ es: 'de esa idea', en: 'that idea', dop: 'la' }],
  insistir: [{ es: 'en el plan', en: 'on the plan', dop: 'lo' }],
  influir: [{ es: 'en la decisión', en: 'the decision', dop: 'la' }],
  recurrir: [{ es: 'a la ley', en: 'to the law', dop: 'la' }],
  aludir: [{ es: 'al tema', en: 'to the topic', dop: 'lo' }],
  pertenecer: [{ es: 'al grupo', en: 'to the group', dop: 'lo' }],
  renunciar: [{ es: 'al cargo', en: 'the post', dop: 'lo' }],
  contribuir: [{ es: 'al proyecto', en: 'to the project', dop: 'lo' }],
  incidir: [{ es: 'en el resultado', en: 'on the result', dop: 'lo' }],
  profundizar: [{ es: 'en el asunto', en: 'into the matter', dop: 'lo' }],
  aspirar: [{ es: 'al puesto', en: 'to the position', dop: 'lo' }],
  optar: [{ es: 'por esa opción', en: 'for that option', dop: 'la' }],
  soñar: [{ es: 'con un viaje', en: 'about a trip', dop: 'lo' }],
  funcionar: [{ es: 'muy bien', en: 'very well', dop: 'lo' }],
  tardar: [{ es: 'mucho tiempo', en: 'a long time', dop: 'lo' }],
  durar: [{ es: 'varias horas', en: 'several hours', dop: 'las' }],
  faltar: [{ es: 'a la cita', en: 'the appointment', dop: 'la' }],
  sobrar: [{ es: 'por ahora', en: 'for now', dop: 'lo' }],
};
