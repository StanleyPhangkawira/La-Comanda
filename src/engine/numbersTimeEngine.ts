const UNITS = [
  'cero',
  'uno',
  'dos',
  'tres',
  'cuatro',
  'cinco',
  'seis',
  'siete',
  'ocho',
  'nueve',
];

const TEENS = [
  'diez',
  'once',
  'doce',
  'trece',
  'catorce',
  'quince',
  'dieciséis',
  'diecisiete',
  'dieciocho',
  'diecinueve',
];

const TWENTIES = [
  'veinte',
  'veintiuno',
  'veintidós',
  'veintitrés',
  'veinticuatro',
  'veinticinco',
  'veintiséis',
  'veintisiete',
  'veintiocho',
  'veintinueve',
];

const TENS: Record<number, string> = {
  30: 'treinta',
  40: 'cuarenta',
  50: 'cincuenta',
  60: 'sesenta',
  70: 'setenta',
  80: 'ochenta',
  90: 'noventa',
};

const HUNDREDS_M: Record<number, string> = {
  100: 'ciento',
  200: 'doscientos',
  300: 'trescientos',
  400: 'cuatrocientos',
  500: 'quinientos',
  600: 'seiscientos',
  700: 'setecientos',
  800: 'ochocientos',
  900: 'novecientos',
};

const HUNDREDS_F: Record<number, string> = {
  100: 'ciento',
  200: 'doscientas',
  300: 'trescientas',
  400: 'cuatrocientas',
  500: 'quinientas',
  600: 'seiscientas',
  700: 'setecientas',
  800: 'ochocientas',
  900: 'novecientas',
};

export const SPANISH_MONTHS = [
  { es: 'enero', en: 'January', days: 31 },
  { es: 'febrero', en: 'February', days: 28 },
  { es: 'marzo', en: 'March', days: 31 },
  { es: 'abril', en: 'April', days: 30 },
  { es: 'mayo', en: 'May', days: 31 },
  { es: 'junio', en: 'June', days: 30 },
  { es: 'julio', en: 'July', days: 31 },
  { es: 'agosto', en: 'August', days: 31 },
  { es: 'septiembre', en: 'September', days: 30 },
  { es: 'octubre', en: 'October', days: 31 },
  { es: 'noviembre', en: 'November', days: 30 },
  { es: 'diciembre', en: 'December', days: 31 },
] as const;

export const SPANISH_DAYS = [
  { es: 'lunes', en: 'Monday' },
  { es: 'martes', en: 'Tuesday' },
  { es: 'miércoles', en: 'Wednesday' },
  { es: 'jueves', en: 'Thursday' },
  { es: 'viernes', en: 'Friday' },
  { es: 'sábado', en: 'Saturday' },
  { es: 'domingo', en: 'Sunday' },
] as const;

export const SPANISH_ORDINALS: Array<{
  num: number;
  en: string;
  mSg: string;
  fSg: string;
  beforeMascSg: string;
}> = [
  { num: 1, en: 'first', mSg: 'primero', fSg: 'primera', beforeMascSg: 'primer' },
  { num: 2, en: 'second', mSg: 'segundo', fSg: 'segunda', beforeMascSg: 'segundo' },
  { num: 3, en: 'third', mSg: 'tercero', fSg: 'tercera', beforeMascSg: 'tercer' },
  { num: 4, en: 'fourth', mSg: 'cuarto', fSg: 'cuarta', beforeMascSg: 'cuarto' },
  { num: 5, en: 'fifth', mSg: 'quinto', fSg: 'quinta', beforeMascSg: 'quinto' },
  { num: 6, en: 'sixth', mSg: 'sexto', fSg: 'sexta', beforeMascSg: 'sexto' },
  { num: 7, en: 'seventh', mSg: 'séptimo', fSg: 'séptima', beforeMascSg: 'séptimo' },
  { num: 8, en: 'eighth', mSg: 'octavo', fSg: 'octava', beforeMascSg: 'octavo' },
  { num: 9, en: 'ninth', mSg: 'noveno', fSg: 'novena', beforeMascSg: 'noveno' },
  { num: 10, en: 'tenth', mSg: 'décimo', fSg: 'décima', beforeMascSg: 'décimo' },
];

/**
 * Converts an integer 0..9999 into natural Spanish words.
 * When `beforeNounGender` is set, handles apocopation (uno -> un/una, veintiuno -> veintiún/veintiuna,
 * doscientos -> doscientas for feminine nouns).
 */
export function numberToSpanishWords(
  n: number,
  beforeNounGender?: 'm' | 'f'
): string {
  const num = Math.max(0, Math.min(9999, Math.floor(n)));
  if (num === 0) return 'cero';
  if (num === 100) return 'cien';

  const parts: string[] = [];

  const thousands = Math.floor(num / 1000);
  const remAfterThousands = num % 1000;
  if (thousands === 1) {
    parts.push('mil');
  } else if (thousands > 1) {
    parts.push(`${numberToSpanishWords(thousands, 'm')} mil`);
  }

  if (remAfterThousands === 100) {
    parts.push('cien');
    return parts.join(' ');
  }

  const hundreds = Math.floor(remAfterThousands / 100) * 100;
  const under100 = remAfterThousands % 100;
  if (hundreds > 0) {
    const map = beforeNounGender === 'f' ? HUNDREDS_F : HUNDREDS_M;
    parts.push(map[hundreds]);
  }

  if (under100 > 0) {
    if (under100 < 10) {
      if (under100 === 1 && beforeNounGender === 'm') {
        parts.push('un');
      } else if (under100 === 1 && beforeNounGender === 'f') {
        parts.push('una');
      } else {
        parts.push(UNITS[under100]);
      }
    } else if (under100 < 20) {
      parts.push(TEENS[under100 - 10]);
    } else if (under100 < 30) {
      if (under100 === 21 && beforeNounGender === 'm') {
        parts.push('veintiún');
      } else if (under100 === 21 && beforeNounGender === 'f') {
        parts.push('veintiuna');
      } else {
        parts.push(TWENTIES[under100 - 20]);
      }
    } else {
      const tenVal = Math.floor(under100 / 10) * 10;
      const unitVal = under100 % 10;
      if (unitVal === 0) {
        parts.push(TENS[tenVal]);
      } else {
        const unitWord =
          unitVal === 1 && beforeNounGender === 'm'
            ? 'un'
            : unitVal === 1 && beforeNounGender === 'f'
            ? 'una'
            : UNITS[unitVal];
        parts.push(`${TENS[tenVal]} y ${unitWord}`);
      }
    }
  }

  return parts.join(' ');
}

export function numberToEnglishWords(n: number): string {
  const num = Math.max(0, Math.min(9999, Math.floor(n)));
  const enUnits = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  const enTeens = ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const enTens: Record<number, string> = {
    20: 'twenty',
    30: 'thirty',
    40: 'forty',
    50: 'fifty',
    60: 'sixty',
    70: 'seventy',
    80: 'eighty',
    90: 'ninety',
  };

  if (num < 10) return enUnits[num];
  if (num < 20) return enTeens[num - 10];
  if (num < 100) {
    const t = Math.floor(num / 10) * 10;
    const u = num % 10;
    return u === 0 ? enTens[t] : `${enTens[t]}-${enUnits[u]}`;
  }
  if (num < 1000) {
    const h = Math.floor(num / 100);
    const rem = num % 100;
    return rem === 0 ? `${enUnits[h]} hundred` : `${enUnits[h]} hundred ${numberToEnglishWords(rem)}`;
  }
  const th = Math.floor(num / 1000);
  const rem = num % 1000;
  return rem === 0
    ? `${enUnits[th]} thousand`
    : `${enUnits[th]} thousand ${numberToEnglishWords(rem)}`;
}

export interface SpanishClockTimeSpec {
  hour12: number;
  minute: number;
  digital: string;
  esFull: string;
  esPredicate: string;
  esAcceptedAlts: string[];
  enFull: string;
  englishLabel: string;
}

function hourWord(h: number): string {
  return h === 1 ? 'una' : numberToSpanishWords(h);
}

export function formatSpanishClockTime(hour12: number, minute: number): SpanishClockTimeSpec {
  const h = ((Math.floor(hour12) - 1 + 12) % 12) + 1;
  const m = Math.max(0, Math.min(59, Math.floor(minute)));
  const digital = `${h}:${String(m).padStart(2, '0')}`;
  const nextH = (h % 12) + 1;

  const enHourWords = [
    '',
    'one',
    'two',
    'three',
    'four',
    'five',
    'six',
    'seven',
    'eight',
    'nine',
    'ten',
    'eleven',
    'twelve',
  ];

  const baseArt = h === 1 ? 'la' : 'las';
  const baseCop = h === 1 ? 'Es' : 'Son';

  let esTimePhrase = '';
  let esAcceptedAlts: string[] = [];
  let enTimePhrase = '';

  if (m === 0) {
    esTimePhrase = `${baseArt} ${hourWord(h)} en punto`;
    esAcceptedAlts = [`${baseArt} ${hourWord(h)}`];
    enTimePhrase = `${enHourWords[h]} o'clock`;
  } else if (m === 15) {
    esTimePhrase = `${baseArt} ${hourWord(h)} y cuarto`;
    esAcceptedAlts = [`${baseArt} ${hourWord(h)} y quince`];
    enTimePhrase = `quarter past ${enHourWords[h]}`;
  } else if (m === 30) {
    esTimePhrase = `${baseArt} ${hourWord(h)} y media`;
    esAcceptedAlts = [`${baseArt} ${hourWord(h)} y treinta`];
    enTimePhrase = `${enHourWords[h]} thirty`;
  } else if (m === 45) {
    const nextArt = nextH === 1 ? 'la' : 'las';
    const nextCop = nextH === 1 ? 'Es' : 'Son';
    const menosCuartoPhrase = `${nextArt} ${hourWord(nextH)} menos cuarto`;
    const altY45 = `${baseArt} ${hourWord(h)} y cuarenta y cinco`;
    return {
      hour12: h,
      minute: m,
      digital,
      esFull: `${nextCop} ${menosCuartoPhrase}`,
      esPredicate: menosCuartoPhrase,
      esAcceptedAlts: [
        `${baseCop} ${altY45}`,
        altY45,
        digital,
      ],
      enFull: `It is quarter to ${enHourWords[nextH]} (${digital})`,
      englishLabel: `quarter to ${enHourWords[nextH]}`,
    };
  } else {
    const mWord = numberToSpanishWords(m);
    esTimePhrase = `${baseArt} ${hourWord(h)} y ${mWord}`;
    enTimePhrase = `${digital}`;
  }

  return {
    hour12: h,
    minute: m,
    digital,
    esFull: `${baseCop} ${esTimePhrase}`,
    esPredicate: esTimePhrase,
    esAcceptedAlts: [...esAcceptedAlts, ...esAcceptedAlts.map((a) => `${baseCop} ${a}`), digital],
    enFull: `It is ${enTimePhrase} (${digital})`,
    englishLabel: enTimePhrase,
  };
}

/**
 * Normalizes simple cardinal numbers (0..9999) when a player types digits instead of words
 * or words instead of digits during a number/time drill.
 */
export function buildNumberAcceptedAlternatives(n: number, beforeNounGender?: 'm' | 'f'): string[] {
  const words = numberToSpanishWords(n, beforeNounGender);
  const alts = new Set<string>([words, String(n)]);
  if (beforeNounGender) {
    alts.add(numberToSpanishWords(n));
  }
  return Array.from(alts);
}
