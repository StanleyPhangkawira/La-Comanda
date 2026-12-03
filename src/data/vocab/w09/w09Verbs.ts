import { VerbEntry } from '../../../types/game';
import { buildRegVerbs, RegVerbTuple } from '../vocabPackBuilders';

/**
 * World 9 Regular & Orthographic Verbs (Lv.257–288 · B1→B2 Bridge).
 * Journalism, History, Civic Action, Passive Voice & Reported Speech verbs.
 */
const W09_REG_VERB_TUPLES: RegVerbTuple[] = [
  // Shift 257 (x1)
  ['w09_v_publicar', 'publicar', 'publish / post', 'publishing', 'published', 'work_school', 9, 257, 'la noticia', 'the news story', 'la'],
  ['w09_v_informar', 'informar', 'inform / report', 'reporting', 'reported', 'work_school', 9, 257, 'al público', 'the public', 'lo'],
  ['w09_v_anunciar', 'anunciar', 'announce', 'announcing', 'announced', 'work_school', 9, 257, 'el cambio', 'the change', 'lo'],
  ['w09_v_divulgar', 'divulgar', 'publicize / disseminate', 'publicizing', 'publicized', 'work_school', 9, 257, 'la primicia', 'the scoop', 'la'],

  // Shift 258 (x2)
  ['w09_v_investigar', 'investigar', 'investigate / research', 'investigating', 'investigated', 'work_school', 9, 258, 'el caso', 'the case', 'lo'],
  ['w09_v_entrevistar', 'entrevistar', 'interview', 'interviewing', 'interviewed', 'work_school', 9, 258, 'al testigo', 'the witness', 'lo'],
  ['w09_v_indagar', 'indagar', 'probe / inquire into', 'probing', 'probed', 'work_school', 9, 258, 'las pistas', 'the clues', 'las'],
  ['w09_v_corroborar', 'corroborar', 'corroborate / verify', 'corroborating', 'corroborated', 'work_school', 9, 258, 'la declaración', 'the statement', 'la'],

  // Shift 260 (x4)
  ['w09_v_transmitir', 'transmitir', 'broadcast / transmit', 'broadcasting', 'broadcast', 'hobbies', 9, 260, 'el programa', 'the program', 'lo'],
  ['w09_v_grabar', 'grabar', 'record / film', 'recording', 'recorded', 'hobbies', 9, 260, 'el documental', 'the documentary', 'lo'],
  ['w09_v_emitir', 'emitir', 'air / issue', 'airing', 'aired', 'work_school', 9, 260, 'un boletín', 'a bulletin', 'lo'],

  // Shift 261 (x5)
  ['w09_v_difundir', 'difundir', 'spread / circulate', 'spreading', 'spread', 'work_school', 9, 261, 'un rumor', 'a rumor', 'lo'],
  ['w09_v_comentar', 'comentar', 'comment on / discuss', 'commenting', 'commented', 'work_school', 9, 261, 'el artículo', 'the article', 'lo'],

  // Shift 263 (x7)
  ['w09_v_fundar', 'fundar', 'found / establish', 'founding', 'founded', 'travel', 9, 263, 'la ciudad', 'the city', 'la'],
  ['w09_v_conquistar', 'conquistar', 'conquer', 'conquering', 'conquered', 'travel', 9, 263, 'el territorio', 'the territory', 'lo'],
  ['w09_v_construir', 'construir', 'build / construct', 'building', 'built', 'travel', 9, 263, 'la muralla', 'the city wall', 'la'],

  // Shift 265 (x9)
  ['w09_v_luchar', 'luchar', 'fight / struggle', 'fighting', 'fought', 'work_school', 9, 265],
  ['w09_v_vencer', 'vencer', 'defeat / overcome', 'defeating', 'defeated', 'work_school', 9, 265, 'la derrota', 'defeat', 'la'],

  // Shift 266 (x10)
  ['w09_v_restaurar', 'restaurar', 'restore / renovate', 'restoring', 'restored', 'travel', 9, 266, 'el monumento', 'the monument', 'lo'],
  ['w09_v_registrar', 'registrar', 'record / register', 'recording', 'registered', 'work_school', 9, 266, 'el acta', 'the minutes', 'la'],
  ['w09_v_resguardar', 'resguardar', 'safeguard / preserve', 'safeguarding', 'safeguarded', 'hobbies', 9, 266, 'las reliquias', 'the relics', 'las'],
  ['w09_v_catalogar', 'catalogar', 'catalog / classify', 'cataloging', 'cataloged', 'work_school', 9, 266, 'los manuscritos', 'the manuscripts', 'los'],
  ['w09_v_custodiar', 'custodiar', 'guard / keep in custody', 'guarding', 'guarded', 'work_school', 9, 266, 'el patrimonio', 'the heritage', 'lo'],

  // Shift 269 (x13)
  ['w09_v_establecer', 'establecer', 'establish / set up', 'establishing', 'established', 'work_school', 9, 269, 'una ley', 'a law', 'la'],
  ['w09_v_pertencer', 'pertenecer', 'belong to', 'belonging to', 'belonged to', 'work_school', 9, 269],

  // Shift 270 (x14)
  ['w09_v_votar', 'votar', 'vote', 'voting', 'voted', 'work_school', 9, 270],
  ['w09_v_representar', 'representar', 'represent', 'representing', 'represented', 'work_school', 9, 270, 'a los votantes', 'the voters', 'los'],
  ['w09_v_sufragar', 'sufragar', 'cast a ballot / fund', 'voting', 'voted', 'work_school', 9, 270],

  // Shift 273 (x17)
  ['w09_v_reformar', 'reformar', 'reform / remodel', 'reforming', 'reformed', 'work_school', 9, 273, 'la estación', 'the station', 'la'],
  ['w09_v_fomentar', 'fomentar', 'promote / foster', 'promoting', 'promoted', 'work_school', 9, 273, 'el reciclaje', 'recycling', 'lo'],
  ['w09_v_garantizar', 'garantizar', 'guarantee / ensure', 'guaranteeing', 'guaranteed', 'work_school', 9, 273, 'la sanidad', 'healthcare', 'la'],

  // Shift 275 (x19)
  ['w09_v_protestar', 'protestar', 'protest', 'protesting', 'protested', 'work_school', 9, 275],
  ['w09_v_denunciar', 'denunciar', 'report / denounce', 'denouncing', 'denounced', 'work_school', 9, 275, 'el abuso', 'the abuse', 'lo'],
  ['w09_v_reivindicar', 'reivindicar', 'champion / demand (rights)', 'demanding', 'demanded', 'work_school', 9, 275, 'la igualdad', 'equality', 'la'],

  // Shift 276 (x20)
  ['w09_v_destruir', 'destruir', 'destroy', 'destroying', 'destroyed', 'weather', 9, 276, 'el puente', 'the bridge', 'lo'],
  ['w09_v_reconstruir', 'reconstruir', 'rebuild / reconstruct', 'rebuilding', 'rebuilt', 'work_school', 9, 276, 'el barrio', 'the neighborhood', 'lo'],
  ['w09_v_evacuar', 'evacuar', 'evacuate', 'evacuating', 'evacuated', 'travel', 9, 276, 'el edificio', 'the building', 'lo'],
  ['w09_v_socorrer', 'socorrer', 'aid / come to the rescue', 'aiding', 'aided', 'health', 9, 276, 'a las víctimas', 'the victims', 'las'],

  // Shift 279 (x23)
  ['w09_v_contribuir', 'contribuir', 'contribute', 'contributing', 'contributed', 'work_school', 9, 279],
  ['w09_v_mediar', 'mediar', 'mediate / broker peace', 'mediating', 'mediated', 'work_school', 9, 279],

  // Shift 281 (x25)
  ['w09_v_impulsar', 'impulsar', 'boost / drive', 'boosting', 'boosted', 'shopping', 9, 281, 'la economía', 'the economy', 'la'],
  ['w09_v_generar', 'generar', 'generate / create', 'generating', 'generated', 'work_school', 9, 281, 'empleo', 'jobs', 'lo'],

  // Shift 282 (x26)
  ['w09_v_debatir', 'debatir', 'debate', 'debating', 'debated', 'work_school', 9, 282, 'la cuestión', 'the issue', 'la'],
  ['w09_v_afirmar', 'afirmar', 'state / assert', 'stating', 'stated', 'work_school', 9, 282, 'la verdad', 'the truth', 'la'],
  ['w09_v_senalar', 'señalar', 'point out / indicate', 'pointing out', 'pointed out', 'work_school', 9, 282, 'el problema', 'the problem', 'lo'],

  // Shift 284 (x28)
  ['w09_v_destacar', 'destacar', 'highlight / stand out', 'highlighting', 'highlighted', 'work_school', 9, 284, 'el avance', 'the advance', 'lo'],
  ['w09_v_reconocer', 'reconocer', 'recognize / acknowledge', 'acknowledging', 'acknowledged', 'work_school', 9, 284, 'el error', 'the mistake', 'lo'],
  ['w09_v_atestiguar', 'atestiguar', 'testify to / witness', 'testifying', 'testified', 'work_school', 9, 284, 'los hechos', 'the facts', 'los'],
  ['w09_v_relatar', 'relatar', 'recount / narrate', 'recounting', 'recounted', 'work_school', 9, 284, 'la crónica', 'the chronicle', 'la'],
];

/**
 * World 9 Stem-Changing & Irregular Verbs (explicitly conjugated for 100% Spanish accuracy).
 */
const W09_IRREG_VERBS: VerbEntry[] = [
  {
    id: 'w09_v_comprobar', infinitive: 'comprobar', englishInf: 'verify / check', englishGerund: 'verifying', englishPast: 'verified',
    type: 'stem_o_ue', gerund: 'comprobando', participle: 'comprobado', domain: 'work_school', world: 9, unlockShift: 258,
    present: { 'yo': 'compruebo', 'tú': 'compruebas', 'él/ella/ud.': 'comprueba', 'nosotros': 'comprobamos', 'vosotros': 'comprobáis', 'ellos/ellas/uds.': 'comprueban' },
    preterite: { 'yo': 'comprobé', 'tú': 'comprobaste', 'él/ella/ud.': 'comprobó', 'nosotros': 'comprobamos', 'vosotros': 'comprobasteis', 'ellos/ellas/uds.': 'comprobaron' },
    imperfect: { 'yo': 'comprobaba', 'tú': 'comprobabas', 'él/ella/ud.': 'comprobaba', 'nosotros': 'comprobábamos', 'vosotros': 'comprobabais', 'ellos/ellas/uds.': 'comprobaban' },
    sampleObjects: [{ es: 'la fuente', en: 'the source', dop: 'la' }],
  },
  {
    id: 'w09_v_desmentir', infinitive: 'desmentir', englishInf: 'deny / refute (a rumor)', englishGerund: 'refuting', englishPast: 'refuted',
    type: 'stem_e_ie', gerund: 'desmintiendo', participle: 'desmentido', preteriteRule: 'sandal_e_i', domain: 'work_school', world: 9, unlockShift: 261,
    present: { 'yo': 'desmiento', 'tú': 'desmientes', 'él/ella/ud.': 'desmiente', 'nosotros': 'desmentimos', 'vosotros': 'desmentís', 'ellos/ellas/uds.': 'desmienten' },
    preterite: { 'yo': 'desmentí', 'tú': 'desmentiste', 'él/ella/ud.': 'desmintió', 'nosotros': 'desmentimos', 'vosotros': 'desmentisteis', 'ellos/ellas/uds.': 'desmintieron' },
    imperfect: { 'yo': 'desmentía', 'tú': 'desmentías', 'él/ella/ud.': 'desmentía', 'nosotros': 'desmentíamos', 'vosotros': 'desmentíais', 'ellos/ellas/uds.': 'desmentían' },
    sampleObjects: [{ es: 'el bulo', en: 'the hoax', dop: 'lo' }],
  },
  {
    id: 'w09_v_gobernar', infinitive: 'gobernar', englishInf: 'govern / rule', englishGerund: 'governing', englishPast: 'governed',
    type: 'stem_e_ie', gerund: 'gobernando', participle: 'gobernado', domain: 'work_school', world: 9, unlockShift: 269,
    present: { 'yo': 'gobierno', 'tú': 'gobiernas', 'él/ella/ud.': 'gobierna', 'nosotros': 'gobernamos', 'vosotros': 'gobernáis', 'ellos/ellas/uds.': 'gobiernan' },
    preterite: { 'yo': 'goberné', 'tú': 'gobernaste', 'él/ella/ud.': 'gobernó', 'nosotros': 'gobernamos', 'vosotros': 'gobernasteis', 'ellos/ellas/uds.': 'gobernaron' },
    imperfect: { 'yo': 'gobernaba', 'tú': 'gobernabas', 'él/ella/ud.': 'gobernaba', 'nosotros': 'gobernábamos', 'vosotros': 'gobernabais', 'ellos/ellas/uds.': 'gobernaban' },
    sampleObjects: [{ es: 'el país', en: 'the country', dop: 'lo' }],
  },
  {
    id: 'w09_v_defender', infinitive: 'defender', englishInf: 'defend / stand up for', englishGerund: 'defending', englishPast: 'defended',
    type: 'stem_e_ie', gerund: 'defendiendo', participle: 'defendido', domain: 'work_school', world: 9, unlockShift: 275,
    present: { 'yo': 'defiendo', 'tú': 'defiendes', 'él/ella/ud.': 'defiende', 'nosotros': 'defendemos', 'vosotros': 'defendéis', 'ellos/ellas/uds.': 'defienden' },
    preterite: { 'yo': 'defendí', 'tú': 'defendiste', 'él/ella/ud.': 'defendió', 'nosotros': 'defendimos', 'vosotros': 'defendisteis', 'ellos/ellas/uds.': 'defendieron' },
    imperfect: { 'yo': 'defendía', 'tú': 'defendías', 'él/ella/ud.': 'defendía', 'nosotros': 'defendíamos', 'vosotros': 'defendíais', 'ellos/ellas/uds.': 'defendían' },
    sampleObjects: [{ es: 'los derechos', en: 'the rights', dop: 'los' }],
  },
  {
    id: 'w09_v_sostener', infinitive: 'sostener', englishInf: 'maintain / uphold / claim', englishGerund: 'maintaining', englishPast: 'maintained',
    type: 'irregular', gerund: 'sosteniendo', participle: 'sostenido', futureStem: 'sostendr', domain: 'work_school', world: 9, unlockShift: 279,
    present: { 'yo': 'sostengo', 'tú': 'sostienes', 'él/ella/ud.': 'sostiene', 'nosotros': 'sostenemos', 'vosotros': 'sostenéis', 'ellos/ellas/uds.': 'sostienen' },
    preterite: { 'yo': 'sostuve', 'tú': 'sostuviste', 'él/ella/ud.': 'sostuvo', 'nosotros': 'sostuvimos', 'vosotros': 'sostuvisteis', 'ellos/ellas/uds.': 'sostuvieron' },
    imperfect: { 'yo': 'sostenía', 'tú': 'sostenías', 'él/ella/ud.': 'sostenía', 'nosotros': 'sosteníamos', 'vosotros': 'sosteníais', 'ellos/ellas/uds.': 'sostenían' },
    sampleObjects: [{ es: 'el argumento', en: 'the argument', dop: 'lo' }],
  },
  {
    id: 'w09_v_exponer', infinitive: 'exponer', englishInf: 'explain / exhibit / present', englishGerund: 'presenting', englishPast: 'presented',
    type: 'irregular', gerund: 'exponiendo', participle: 'expuesto', isIrregularParticiple: true, futureStem: 'expondr', domain: 'work_school', world: 9, unlockShift: 282,
    present: { 'yo': 'expongo', 'tú': 'expones', 'él/ella/ud.': 'expone', 'nosotros': 'exponemos', 'vosotros': 'exponéis', 'ellos/ellas/uds.': 'exponen' },
    preterite: { 'yo': 'expuse', 'tú': 'expusiste', 'él/ella/ud.': 'expuso', 'nosotros': 'expusimos', 'vosotros': 'expusisteis', 'ellos/ellas/uds.': 'expusieron' },
    imperfect: { 'yo': 'exponía', 'tú': 'exponías', 'él/ella/ud.': 'exponía', 'nosotros': 'exponíamos', 'vosotros': 'exponíais', 'ellos/ellas/uds.': 'exponían' },
    sampleObjects: [{ es: 'la evidencia', en: 'the evidence', dop: 'la' }],
  },
];

export const W09_VERBS: VerbEntry[] = [
  ...buildRegVerbs(W09_REG_VERB_TUPLES),
  ...W09_IRREG_VERBS,
];
