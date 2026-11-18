import { ESTAR_CONJUGATION, SER_CONJUGATION } from './lexicon';

export interface AlmanacVerbRow {
  person: string;
  present: string;
  preterite?: string;
  imperfect?: string;
  future?: string;
  conditional?: string;
}

export interface AlmanacVerbTable {
  patternLabel: string;
  gerund: string;
  participle: string;
  rows: AlmanacVerbRow[];
}

export interface AlmanacSentenceExample {
  es: string;
  en: string;
}

/**
 * Spain vs. Latin America regional notes shown inside the Almanac Word Inspector.
 */
export const DIALECT_NOTES: Record<string, string> = {
  n42: 'Spain favors "el zumo", while most of Latin America uses "el jugo".',
  n7: 'Spain uses "la patata", whereas Latin America uses "la papa".',
  nx_coche: 'Spain uses "el coche"; Mexico/Central America often use "el carro" and South America "el auto".',
  nx_ordenador: 'Spain uses "el ordenador"; Latin America uses "la computadora" or "el computador".',
  nx_piso: 'In Spain, "el piso" means apartment; in Latin America, "el apartamento" or "el departamento" is standard.',
  nx_gafas: 'Spain uses "las gafas"; Latin America uses "los lentes" or "los anteojos".',
  nx_boligrafo: 'Spain uses "el bolígrafo" (or "boli"); Mexico uses "la pluma" and other regions "el lapicero" or "el esfero".',
  nx_falda: 'Most countries use "la falda", while Argentina and Uruguay often say "la pollera".',
  nx_jersey: 'Spain uses "el jersey" (pl. jerséis); Latin America favors "el suéter" or "la chompa".',
  nx_chaqueta: 'Spain/Andes use "la chaqueta"; Mexico says "la chamarra" and Argentina "la campera".',
  nx_autobús: 'Spain uses "el autobús"; you will also hear "el camión" (Mexico), "el colectivo" (Argentina), or "la guagua" (Caribbean).',
  n15: 'Spain uses "el bocadillo" for crusty baguette sandwiches; "el sándwich" is common everywhere for sliced bread.',
  p_vosotros: '"Vosotros/vosotras" (you all, informal) is used in Spain; Latin America uses "ustedes" for all plural "you".',
};

export const SPECIAL_VERB_SPECS: Record<
  string,
  {
    table: AlmanacVerbTable;
    sentences: AlmanacSentenceExample[];
    usageTip: string;
  }
> = {
  v_ser: {
    table: {
      patternLabel: 'Core Irregular (Identity & Traits)',
      gerund: 'siendo',
      participle: 'sido',
      rows: [
        { person: 'yo (I)', present: SER_CONJUGATION['yo'], preterite: 'fui', imperfect: 'era', future: 'seré', conditional: 'sería' },
        { person: 'tú (you)', present: SER_CONJUGATION['tú'], preterite: 'fuiste', imperfect: 'eras', future: 'serás', conditional: 'serías' },
        { person: 'él / ella / ud.', present: SER_CONJUGATION['él/ella/ud.'], preterite: 'fue', imperfect: 'era', future: 'será', conditional: 'sería' },
        { person: 'nosotros (we)', present: SER_CONJUGATION['nosotros'], preterite: 'fuimos', imperfect: 'éramos', future: 'seremos', conditional: 'seríamos' },
        { person: 'vosotros (Spain)', present: SER_CONJUGATION['vosotros'], preterite: 'fuisteis', imperfect: 'erais', future: 'seréis', conditional: 'seríais' },
        { person: 'ellos / uds.', present: SER_CONJUGATION['ellos/ellas/uds.'], preterite: 'fueron', imperfect: 'eran', future: 'serán', conditional: 'serían' },
      ],
    },
    sentences: [
      { es: 'Soy estudiante de español.', en: 'I am a Spanish student.' },
      { es: 'Mi hermana es médica en Madrid.', en: 'My sister is a doctor in Madrid.' },
      { es: 'La fiesta fue ayer por la tarde.', en: 'The party was yesterday afternoon.' },
    ],
    usageTip:
      'Use "ser" for who/what someone is, jobs, origin, time/dates, and lasting traits. Notice ser and ir share the exact same preterite (fui, fuiste, fue...), while ser has a unique imperfect (era, eras, éramos, eran)!',
  },
  v_estar: {
    table: {
      patternLabel: 'Core Irregular (Location & Mood)',
      gerund: 'estando',
      participle: 'estado',
      rows: [
        { person: 'yo (I)', present: ESTAR_CONJUGATION['yo'], preterite: 'estuve', imperfect: 'estaba', future: 'estaré', conditional: 'estaría' },
        { person: 'tú (you)', present: ESTAR_CONJUGATION['tú'], preterite: 'estuviste', imperfect: 'estabas', future: 'estarás', conditional: 'estarías' },
        { person: 'él / ella / ud.', present: ESTAR_CONJUGATION['él/ella/ud.'], preterite: 'estuvo', imperfect: 'estaba', future: 'estará', conditional: 'estaría' },
        { person: 'nosotros (we)', present: ESTAR_CONJUGATION['nosotros'], preterite: 'estuvimos', imperfect: 'estábamos', future: 'estaremos', conditional: 'estaríamos' },
        { person: 'vosotros (Spain)', present: ESTAR_CONJUGATION['vosotros'], preterite: 'estuvisteis', imperfect: 'estabais', future: 'estaréis', conditional: 'estaríais' },
        { person: 'ellos / uds.', present: ESTAR_CONJUGATION['ellos/ellas/uds.'], preterite: 'estuvieron', imperfect: 'estaban', future: 'estarán', conditional: 'estarían' },
      ],
    },
    sentences: [
      { es: 'Estoy en la cafetería ahora.', en: 'I am in the café right now.' },
      { es: 'La sopa está muy caliente.', en: 'The soup is very hot right now.' },
      { es: 'Estamos esperando una mesa libre.', en: 'We are waiting for a free table.' },
    ],
    usageTip:
      'Remember: "How you feel and where you are always use the verb estar!" Also pair estar + -ando/-iendo for actions happening right now.',
  },
  v_hay: {
    table: {
      patternLabel: 'Invariable Existence (from Haber)',
      gerund: 'habiendo',
      participle: 'habido',
      rows: [
        {
          person: 'Impersonal (sg. & pl.)',
          present: 'hay',
          preterite: 'hubo',
          imperfect: 'había',
          future: 'habrá',
          conditional: 'habría',
        },
      ],
    },
    sentences: [
      { es: 'Hay un parque cerca de aquí.', en: 'There is a park near here.' },
      { es: 'Hay tres mesas libres en el patio.', en: 'There are three free tables on the patio.' },
      { es: '¿Hay leche para el café?', en: 'Is there milk for the coffee?' },
    ],
    usageTip:
      '"Hay" never changes for singular vs. plural! Use the exact same form for "there is" (1 item) and "there are" (2+ items).',
  },
  v_gustar: {
    table: {
      patternLabel: 'Indirect Receiver ("It pleases...")',
      gerund: 'gustando',
      participle: 'gustado',
      rows: [
        { person: 'me (to me)', present: 'me gusta / gustan', preterite: 'me gustó / gustaron', imperfect: 'me gustaba / -ban', future: 'me gustará', conditional: 'me gustaría' },
        { person: 'te (to you)', present: 'te gusta / gustan', preterite: 'te gustó / gustaron', imperfect: 'te gustaba / -ban', future: 'te gustará', conditional: 'te gustaría' },
        { person: 'le (to him/her/ud.)', present: 'le gusta / gustan', preterite: 'le gustó / gustaron', imperfect: 'le gustaba / -ban', future: 'le gustará', conditional: 'le gustaría' },
        { person: 'nos (to us)', present: 'nos gusta / gustan', preterite: 'nos gustó / gustaron', imperfect: 'nos gustaba / -ban', future: 'nos gustará', conditional: 'nos gustaría' },
        { person: 'os (to you all, Spain)', present: 'os gusta / gustan', preterite: 'os gustó / gustaron', imperfect: 'os gustaba / -ban', future: 'os gustará', conditional: 'os gustaría' },
        { person: 'les (to them/uds.)', present: 'les gusta / gustan', preterite: 'les gustó / gustaron', imperfect: 'les gustaba / -ban', future: 'les gustará', conditional: 'les gustaría' },
      ],
    },
    sentences: [
      { es: 'Me gusta el café con leche.', en: 'I like coffee with milk.' },
      { es: 'Nos gustan las galletas frescas.', en: 'We like fresh cookies.' },
      { es: '¿Te gustaría una mesa junto a la ventana?', en: 'Would you like a table by the window?' },
    ],
    usageTip:
      'Think "it pleases me": pick gusta for ONE item or an infinitive ("Me gusta leer"), and gustan for MORE THAN ONE item ("Me gustan los tés"). Conditional "me gustaría" means "I would like"!',
  },
  v_encantar: {
    table: {
      patternLabel: 'Like Gustar ("To love things")',
      gerund: 'encantando',
      participle: 'encantado',
      rows: [
        { person: 'me (I love)', present: 'me encanta / encantan', preterite: 'me encantó / -aron', imperfect: 'me encantaba / -ban', future: 'me encantará', conditional: 'me encantaría' },
        { person: 'te (you love)', present: 'te encanta / encantan', preterite: 'te encantó / -aron', imperfect: 'te encantaba / -ban', future: 'te encantará', conditional: 'te encantaría' },
        { person: 'le (he/she loves)', present: 'le encanta / encantan', preterite: 'le encantó / -aron', imperfect: 'le encantaba / -ban', future: 'le encantará', conditional: 'le encantaría' },
        { person: 'nos (we love)', present: 'nos encanta / encantan', preterite: 'nos encantó / -aron', imperfect: 'nos encantaba / -ban', future: 'nos encantará', conditional: 'nos encantaría' },
        { person: 'os (you all love, Spain)', present: 'os encanta / encantan', preterite: 'os encantó / -aron', imperfect: 'os encantaba / -ban', future: 'os encantará', conditional: 'os encantaría' },
        { person: 'les (they love)', present: 'les encanta / encantan', preterite: 'les encantó / -aron', imperfect: 'les encantaba / -ban', future: 'les encantará', conditional: 'les encantaría' },
      ],
    },
    sentences: [
      { es: 'Me encanta este pastel de chocolate.', en: 'I love this chocolate cake.' },
      { es: 'A ella le encantan las flores.', en: 'She loves flowers.' },
      { es: 'Nos encantó la cena de anoche.', en: 'We loved last night’s dinner.' },
    ],
    usageTip:
      'Use encantar for things, places, and activities you really love ("Me encanta"). For loving people romantically or family, use amar or querer instead!',
  },
  v_doler: {
    table: {
      patternLabel: 'Like Gustar + o → ue Stem',
      gerund: 'doliendo',
      participle: 'dolido',
      rows: [
        { person: 'me (my ... hurts)', present: 'me duele / duelen', preterite: 'me dolió / dolieron', imperfect: 'me dolía / -ían', future: 'me dolerá', conditional: 'me dolería' },
        { person: 'te (your ... hurts)', present: 'te duele / duelen', preterite: 'te dolió / dolieron', imperfect: 'te dolía / -ían', future: 'te dolerá', conditional: 'te dolería' },
        { person: 'le (his/her ... hurts)', present: 'le duele / duelen', preterite: 'le dolió / dolieron', imperfect: 'le dolía / -ían', future: 'le dolerá', conditional: 'le dolería' },
        { person: 'nos (our ... hurts)', present: 'nos duele / duelen', preterite: 'nos dolió / dolieron', imperfect: 'nos dolía / -ían', future: 'nos dolerá', conditional: 'nos dolería' },
        { person: 'os (your ... hurts, Spain)', present: 'os duele / duelen', preterite: 'os dolió / dolieron', imperfect: 'os dolía / -ían', future: 'os dolerá', conditional: 'os dolería' },
        { person: 'les (their ... hurts)', present: 'les duele / duelen', preterite: 'les dolió / dolieron', imperfect: 'les dolía / -ían', future: 'les dolerá', conditional: 'les dolería' },
      ],
    },
    sentences: [
      { es: 'Me duele la cabeza hoy.', en: 'My head hurts today.' },
      { es: 'Me duelen los pies después de caminar.', en: 'My feet hurt after walking.' },
      { es: '¿Te duele la garganta?', en: 'Does your throat hurt?' },
    ],
    usageTip:
      'Use el / la / los / las (not mi / tu) with body parts after doler: "Me duele la cabeza" literally says "To me hurts the head"!',
  },
  v_interesar: {
    table: {
      patternLabel: 'Like Gustar ("To interest")',
      gerund: 'interesando',
      participle: 'interesado',
      rows: [
        { person: 'me (I am interested)', present: 'me interesa / -an', preterite: 'me interesó / -aron', imperfect: 'me interesaba / -ban', future: 'me interesará', conditional: 'me interesaría' },
        { person: 'te (you are interested)', present: 'te interesa / -an', preterite: 'te interesó / -aron', imperfect: 'te interesaba / -ban', future: 'te interesará', conditional: 'te interesaría' },
        { person: 'le (he/she is interested)', present: 'le interesa / -an', preterite: 'le interesó / -aron', imperfect: 'le interesaba / -ban', future: 'le interesará', conditional: 'le interesaría' },
        { person: 'nos (we are interested)', present: 'nos interesa / -an', preterite: 'nos interesó / -aron', imperfect: 'nos interesaba / -ban', future: 'nos interesará', conditional: 'nos interesaría' },
        { person: 'os (you all, Spain)', present: 'os interesa / -an', preterite: 'os interesó / -aron', imperfect: 'os interesaba / -ban', future: 'os interesará', conditional: 'os interesaría' },
        { person: 'les (they are interested)', present: 'les interesa / -an', preterite: 'les interesó / -aron', imperfect: 'les interesaba / -ban', future: 'les interesará', conditional: 'les interesaría' },
      ],
    },
    sentences: [
      { es: 'Me interesa la música española.', en: 'Spanish music interests me.' },
      { es: 'Nos interesan mucho los idiomas.', en: 'We are very interested in languages.' },
      { es: '¿Te interesa trabajar aquí?', en: 'Are you interested in working here?' },
    ],
    usageTip:
      'Works just like gustar: use "interesa" for one thing or an infinitive, and "interesan" for plural things!',
  },
};
