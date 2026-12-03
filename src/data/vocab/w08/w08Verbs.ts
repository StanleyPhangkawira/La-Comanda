import { VerbEntry } from '../../../types/game';
import { buildRegVerbs, RegVerbTuple } from '../vocabPackBuilders';

/**
 * World 8 Regular, Orthographic & Reflexive Verbs (Lv.225–256 · Upper B1).
 * Subjunctive-friendly triggers, relationship actions & universal glue verbs.
 */
const W08_REG_VERB_TUPLES: RegVerbTuple[] = [
  // Shift 225 (x1)
  ['w08_v_acompanar', 'acompañar', 'accompany / go with', 'accompanying', 'accompanied', 'family', 8, 225, 'a tu amiga', 'your friend', 'la'],
  ['w08_v_congeniar', 'congeniar', 'hit it off / get along', 'getting along', 'got along', 'family', 8, 225],
  ['w08_v_estrechar', 'estrechar', 'strengthen / tighten (a bond)', 'strengthening', 'strengthened', 'family', 8, 225, 'el vínculo', 'the bond', 'lo'],

  // Shift 226 (x2)
  ['w08_v_enamorarse', 'enamorarse', 'fall in love', 'falling in love', 'fell in love', 'family', 8, 226],
  ['w08_v_casarse', 'casarse', 'get married', 'getting married', 'got married', 'family', 8, 226],
  ['w08_v_cortejar', 'cortejar', 'court / woo', 'courting', 'courted', 'family', 8, 226, 'a su pareja', 'their partner', 'la'],
  ['w08_v_adorar', 'adorar', 'adore', 'adoring', 'adored', 'family', 8, 226, 'la ternura', 'the tenderness', 'la'],

  // Shift 228 (x4)
  ['w08_v_convivir', 'convivir', 'live together / coexist', 'living together', 'lived together', 'family', 8, 228],
  ['w08_v_educar', 'educar', 'raise / educate', 'raising', 'raised', 'family', 8, 228, 'a los niños', 'the children', 'los'],
  ['w08_v_heredar', 'heredar', 'inherit', 'inheriting', 'inherited', 'family', 8, 228, 'la herencia', 'the inheritance', 'la'],

  // Shift 229 (x5)
  ['w08_v_alegrarse', 'alegrarse', 'be glad / rejoice', 'rejoicing', 'rejoiced', 'family', 8, 229],
  ['w08_v_ilusionar', 'ilusionar', 'excite / fill with hope', 'exciting', 'excited', 'family', 8, 229, 'a sus hijos', 'their children', 'los'],
  ['w08_v_entusiasmar', 'entusiasmar', 'thrill / inspire', 'thrilling', 'thrilled', 'hobbies', 8, 229, 'al grupo', 'the group', 'lo'],

  // Shift 231 (x7)
  ['w08_v_desear', 'desear', 'wish / desire', 'wishing', 'wished', 'family', 8, 231, 'felicidad', 'happiness', 'la'],
  ['w08_v_suplicar', 'suplicar', 'beg / plead', 'pleading', 'pleaded', 'family', 8, 231, 'ayuda', 'help', 'la'],
  ['w08_v_exhortar', 'exhortar', 'urge / exhort', 'urging', 'urged', 'family', 8, 231, 'a dialogar', 'to talk', 'lo'],

  // Shift 233 (x9)
  ['w08_v_inquietar', 'inquietar', 'unsettle / worry', 'worrying', 'worried', 'health', 8, 233, 'a su madre', 'her mother', 'la'],
  ['w08_v_vacilar', 'vacilar', 'hesitate / waver', 'hesitating', 'hesitated', 'family', 8, 233],

  // Shift 234 (x10)
  ['w08_v_lamentar', 'lamentar', 'regret / be sorry for', 'regretting', 'regretted', 'family', 8, 234, 'la ausencia', 'the absence', 'la'],
  ['w08_v_extranar', 'extrañar', 'miss (someone/something)', 'missing', 'missed', 'family', 8, 234, 'a su familia', 'their family', 'la'],
  ['w08_v_entristecer', 'entristecer', 'sadden', 'saddening', 'saddened', 'family', 8, 234, 'al grupo', 'the group', 'lo'],

  // Shift 237 (x13)
  ['w08_v_molestar', 'molestar', 'bother / annoy', 'bothering', 'bothered', 'family', 8, 237, 'al vecino', 'the neighbor', 'lo'],
  ['w08_v_indignar', 'indignar', 'outrage / anger', 'outraging', 'outraged', 'family', 8, 237, 'a la familia', 'the family', 'la'],
  ['w08_v_irritar', 'irritar', 'irritate / annoy', 'irritating', 'irritated', 'family', 8, 237, 'al hermano', 'the brother', 'lo'],

  // Shift 238 (x14)
  ['w08_v_respetar', 'respetar', 'respect', 'respecting', 'respected', 'family', 8, 238, 'los límites', 'the boundaries', 'los'],
  ['w08_v_compadecer', 'compadecer', 'sympathize with / pity', 'sympathizing', 'sympathized', 'family', 8, 238, 'al amigo', 'the friend', 'lo'],

  // Shift 241 (x17)
  ['w08_v_presumir', 'presumir', 'boast / show off', 'boasting', 'boasted', 'family', 8, 241],
  ['w08_v_madurar', 'madurar', 'mature / grow up', 'maturing', 'matured', 'family', 8, 241],

  // Shift 243 (x19)
  ['w08_v_culpar', 'culpar', 'blame', 'blaming', 'blamed', 'family', 8, 243, 'al otro', 'the other person', 'lo'],
  ['w08_v_criticar', 'criticar', 'criticize', 'criticizing', 'criticized', 'family', 8, 243, 'la conducta', 'the behavior', 'la'],
  ['w08_v_reprochar', 'reprochar', 'reproach / scold', 'reproaching', 'reproached', 'family', 8, 243, 'su silencio', 'their silence', 'lo'],

  // Shift 244 (x20)
  ['w08_v_perdonar', 'perdonar', 'forgive', 'forgiving', 'forgave', 'family', 8, 244, 'la ofensa', 'the offense', 'la'],
  ['w08_v_reconciliar', 'reconciliar', 'reconcile', 'reconciling', 'reconciled', 'family', 8, 244, 'a los dos', 'the two of them', 'los'],

  // Shift 247 (x23)
  ['w08_v_acoger', 'acoger', 'welcome / take in', 'welcoming', 'welcomed', 'greetings', 8, 247, 'al visitante', 'the visitor', 'lo'],
  ['w08_v_integrar', 'integrar', 'integrate / include', 'integrating', 'integrated', 'family', 8, 247, 'a los nuevos', 'the newcomers', 'los'],

  // Shift 249 (x25)
  ['w08_v_fortalecer', 'fortalecer', 'strengthen', 'strengthening', 'strengthened', 'health', 8, 249, 'la autoestima', 'self-esteem', 'la'],
  ['w08_v_desahogar', 'desahogar', 'vent / unburden', 'venting', 'vented', 'health', 8, 249, 'las penas', 'the sorrows', 'las'],

  // Shift 250 (x26)
  ['w08_v_prohibir', 'prohibir', 'forbid / ban', 'forbidding', 'forbade', 'family', 8, 250, 'el ruido', 'the noise', 'lo'],
  ['w08_v_exigir', 'exigir', 'demand / require', 'demanding', 'demanded', 'family', 8, 250, 'respeto', 'respect', 'lo'],
  ['w08_v_renunciar', 'renunciar', 'give up / resign', 'giving up', 'gave up', 'work_school', 8, 250],

  // Shift 252 (x28)
  ['w08_v_insistir', 'insistir', 'insist', 'insisting', 'insisted', 'family', 8, 252],
  ['w08_v_convencer', 'convencer', 'convince / persuade', 'convincing', 'convinced', 'family', 8, 252, 'al grupo', 'the group', 'lo'],
];

/**
 * World 8 Stem-Changing & Irregular Verbs (explicitly conjugated for 100% Spanish accuracy).
 */
const W08_IRREG_VERBS: VerbEntry[] = [
  {
    id: 'w08_v_confiar', infinitive: 'confiar', englishInf: 'trust / confide', englishGerund: 'trusting', englishPast: 'trusted',
    type: 'irregular', gerund: 'confiando', participle: 'confiado', domain: 'family', world: 8, unlockShift: 225,
    present: { 'yo': 'confío', 'tú': 'confías', 'él/ella/ud.': 'confía', 'nosotros': 'confiamos', 'vosotros': 'confiáis', 'ellos/ellas/uds.': 'confían' },
    preterite: { 'yo': 'confié', 'tú': 'confiaste', 'él/ella/ud.': 'confió', 'nosotros': 'confiamos', 'vosotros': 'confiasteis', 'ellos/ellas/uds.': 'confiaron' },
    imperfect: { 'yo': 'confiaba', 'tú': 'confiabas', 'él/ella/ud.': 'confiaba', 'nosotros': 'confiábamos', 'vosotros': 'confiabais', 'ellos/ellas/uds.': 'confiaban' },
    sampleObjects: [{ es: 'en tu criterio', en: 'in your judgment', dop: 'lo' }],
  },
  {
    id: 'w08_v_criar', infinitive: 'criar', englishInf: 'raise / bring up', englishGerund: 'raising', englishPast: 'raised',
    type: 'irregular', gerund: 'criando', participle: 'criado', domain: 'family', world: 8, unlockShift: 228,
    present: { 'yo': 'crío', 'tú': 'crías', 'él/ella/ud.': 'cría', 'nosotros': 'criamos', 'vosotros': 'criáis', 'ellos/ellas/uds.': 'crían' },
    preterite: { 'yo': 'crié', 'tú': 'criaste', 'él/ella/ud.': 'crió', 'nosotros': 'criamos', 'vosotros': 'criasteis', 'ellos/ellas/uds.': 'criaron' },
    imperfect: { 'yo': 'criaba', 'tú': 'criabas', 'él/ella/ud.': 'criaba', 'nosotros': 'criábamos', 'vosotros': 'criabais', 'ellos/ellas/uds.': 'criaban' },
    sampleObjects: [{ es: 'a sus nietos', en: 'their grandchildren', dop: 'los' }],
  },
  {
    id: 'w08_v_sugerir', infinitive: 'sugerir', englishInf: 'suggest', englishGerund: 'suggesting', englishPast: 'suggested',
    type: 'stem_e_ie', gerund: 'sugiriendo', participle: 'sugerido', preteriteRule: 'sandal_e_i', domain: 'family', world: 8, unlockShift: 231,
    present: { 'yo': 'sugiero', 'tú': 'sugieres', 'él/ella/ud.': 'sugiere', 'nosotros': 'sugerimos', 'vosotros': 'sugerís', 'ellos/ellas/uds.': 'sugieren' },
    preterite: { 'yo': 'sugerí', 'tú': 'sugeriste', 'él/ella/ud.': 'sugirió', 'nosotros': 'sugerimos', 'vosotros': 'sugeristeis', 'ellos/ellas/uds.': 'sugirieron' },
    imperfect: { 'yo': 'sugería', 'tú': 'sugerías', 'él/ella/ud.': 'sugería', 'nosotros': 'sugeríamos', 'vosotros': 'sugeríais', 'ellos/ellas/uds.': 'sugerían' },
    sampleObjects: [{ es: 'una charla tranquila', en: 'a calm chat', dop: 'la' }],
  },
  {
    id: 'w08_v_alentar', infinitive: 'alentar', englishInf: 'encourage / cheer on', englishGerund: 'encouraging', englishPast: 'encouraged',
    type: 'stem_e_ie', gerund: 'alentando', participle: 'alentado', domain: 'family', world: 8, unlockShift: 231,
    present: { 'yo': 'aliento', 'tú': 'alientas', 'él/ella/ud.': 'alienta', 'nosotros': 'alentamos', 'vosotros': 'alentáis', 'ellos/ellas/uds.': 'alientan' },
    preterite: { 'yo': 'alenté', 'tú': 'alentaste', 'él/ella/ud.': 'alentó', 'nosotros': 'alentamos', 'vosotros': 'alentasteis', 'ellos/ellas/uds.': 'alentaron' },
    imperfect: { 'yo': 'alentaba', 'tú': 'alentabas', 'él/ella/ud.': 'alentaba', 'nosotros': 'alentábamos', 'vosotros': 'alentabais', 'ellos/ellas/uds.': 'alentaban' },
    sampleObjects: [{ es: 'al equipo', en: 'the team', dop: 'lo' }],
  },
  {
    id: 'w08_v_negar', infinitive: 'negar', englishInf: 'deny / refuse', englishGerund: 'denying', englishPast: 'denied',
    type: 'stem_e_ie', gerund: 'negando', participle: 'negado', preteriteRule: 'gar', domain: 'family', world: 8, unlockShift: 233,
    present: { 'yo': 'niego', 'tú': 'niegas', 'él/ella/ud.': 'niega', 'nosotros': 'negamos', 'vosotros': 'negáis', 'ellos/ellas/uds.': 'niegan' },
    preterite: { 'yo': 'negué', 'tú': 'negaste', 'él/ella/ud.': 'negó', 'nosotros': 'negamos', 'vosotros': 'negasteis', 'ellos/ellas/uds.': 'negaron' },
    imperfect: { 'yo': 'negaba', 'tú': 'negabas', 'él/ella/ud.': 'negaba', 'nosotros': 'negábamos', 'vosotros': 'negabais', 'ellos/ellas/uds.': 'negaban' },
    sampleObjects: [{ es: 'el rumor', en: 'the rumor', dop: 'lo' }],
  },
  {
    id: 'w08_v_consolar', infinitive: 'consolar', englishInf: 'console / comfort', englishGerund: 'consoling', englishPast: 'consoled',
    type: 'stem_o_ue', gerund: 'consolando', participle: 'consolado', domain: 'family', world: 8, unlockShift: 238,
    present: { 'yo': 'consuelo', 'tú': 'consuelas', 'él/ella/ud.': 'consuela', 'nosotros': 'consolamos', 'vosotros': 'consoláis', 'ellos/ellas/uds.': 'consuelan' },
    preterite: { 'yo': 'consolé', 'tú': 'consolaste', 'él/ella/ud.': 'consoló', 'nosotros': 'consolamos', 'vosotros': 'consolasteis', 'ellos/ellas/uds.': 'consolaron' },
    imperfect: { 'yo': 'consolaba', 'tú': 'consolabas', 'él/ella/ud.': 'consolaba', 'nosotros': 'consolábamos', 'vosotros': 'consolabais', 'ellos/ellas/uds.': 'consolaban' },
    sampleObjects: [{ es: 'a su hermana', en: 'her sister', dop: 'la' }],
  },
  {
    id: 'w08_v_arrepentirse', infinitive: 'arrepentir', englishInf: 'regret / repent', englishGerund: 'regretting', englishPast: 'regretted',
    type: 'stem_e_ie', gerund: 'arrepintiendo', participle: 'arrepentido', isReflexive: true, preteriteRule: 'sandal_e_i', domain: 'family', world: 8, unlockShift: 244,
    present: { 'yo': 'arrepiento', 'tú': 'arrepientes', 'él/ella/ud.': 'arrepiente', 'nosotros': 'arrepentimos', 'vosotros': 'arrepentís', 'ellos/ellas/uds.': 'arrepienten' },
    preterite: { 'yo': 'arrepentí', 'tú': 'arrepentiste', 'él/ella/ud.': 'arrepintió', 'nosotros': 'arrepentimos', 'vosotros': 'arrepentisteis', 'ellos/ellas/uds.': 'arrepintieron' },
    imperfect: { 'yo': 'arrepentía', 'tú': 'arrepentías', 'él/ella/ud.': 'arrepentía', 'nosotros': 'arrepentíamos', 'vosotros': 'arrepentíais', 'ellos/ellas/uds.': 'arrepentían' },
    sampleObjects: [{ es: 'de esa pelea', en: 'that fight', dop: 'la' }],
  },
  {
    id: 'w08_v_enmendar', infinitive: 'enmendar', englishInf: 'amend / make right', englishGerund: 'amending', englishPast: 'amended',
    type: 'stem_e_ie', gerund: 'enmendando', participle: 'enmendado', domain: 'family', world: 8, unlockShift: 244,
    present: { 'yo': 'enmiendo', 'tú': 'enmiendas', 'él/ella/ud.': 'enmienda', 'nosotros': 'enmendamos', 'vosotros': 'enmendáis', 'ellos/ellas/uds.': 'enmiendan' },
    preterite: { 'yo': 'enmendé', 'tú': 'enmendaste', 'él/ella/ud.': 'enmendó', 'nosotros': 'enmendamos', 'vosotros': 'enmendasteis', 'ellos/ellas/uds.': 'enmendaron' },
    imperfect: { 'yo': 'enmendaba', 'tú': 'enmendabas', 'él/ella/ud.': 'enmendaba', 'nosotros': 'enmendábamos', 'vosotros': 'enmendabais', 'ellos/ellas/uds.': 'enmendaban' },
    sampleObjects: [{ es: 'la falta', en: 'the mistake', dop: 'la' }],
  },
  {
    id: 'w08_v_impedir', infinitive: 'impedir', englishInf: 'prevent / hinder', englishGerund: 'preventing', englishPast: 'prevented',
    type: 'stem_e_i', gerund: 'impidiendo', participle: 'impedido', preteriteRule: 'sandal_e_i', domain: 'family', world: 8, unlockShift: 250,
    present: { 'yo': 'impido', 'tú': 'impides', 'él/ella/ud.': 'impide', 'nosotros': 'impedimos', 'vosotros': 'impedís', 'ellos/ellas/uds.': 'impiden' },
    preterite: { 'yo': 'impedí', 'tú': 'impediste', 'él/ella/ud.': 'impidió', 'nosotros': 'impedimos', 'vosotros': 'impedisteis', 'ellos/ellas/uds.': 'impidieron' },
    imperfect: { 'yo': 'impedía', 'tú': 'impedías', 'él/ella/ud.': 'impedía', 'nosotros': 'impedíamos', 'vosotros': 'impedíais', 'ellos/ellas/uds.': 'impedían' },
    sampleObjects: [{ es: 'el diálogo', en: 'dialogue', dop: 'lo' }],
  },
  {
    id: 'w08_v_rogar', infinitive: 'rogar', englishInf: 'beg / implore', englishGerund: 'begging', englishPast: 'begged',
    type: 'stem_o_ue', gerund: 'rogando', participle: 'rogado', preteriteRule: 'gar', domain: 'family', world: 8, unlockShift: 252,
    present: { 'yo': 'ruego', 'tú': 'ruegas', 'él/ella/ud.': 'ruega', 'nosotros': 'rogamos', 'vosotros': 'rogáis', 'ellos/ellas/uds.': 'ruegan' },
    preterite: { 'yo': 'rogué', 'tú': 'rogaste', 'él/ella/ud.': 'rogó', 'nosotros': 'rogamos', 'vosotros': 'rogasteis', 'ellos/ellas/uds.': 'rogaron' },
    imperfect: { 'yo': 'rogaba', 'tú': 'rogabas', 'él/ella/ud.': 'rogaba', 'nosotros': 'rogábamos', 'vosotros': 'rogabais', 'ellos/ellas/uds.': 'rogaban' },
    sampleObjects: [{ es: 'paciencia', en: 'patience', dop: 'la' }],
  },
];

export const W08_VERBS: VerbEntry[] = [
  ...buildRegVerbs(W08_REG_VERB_TUPLES),
  ...W08_IRREG_VERBS,
];
