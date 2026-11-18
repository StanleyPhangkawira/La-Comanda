import { VerbEntry } from '../types/game';

/**
 * Shared Spanish imperative (tú affirmative, tú negative, usted) builder.
 * Handles irregular stems, orthographic shifts (-car/-gar/-zar/-ger/-guir/-cer),
 * boot stem changes (e->ie, o->ue, e->i, u->ue), and reflexive pronoun placement/accents.
 */

const IRREGULAR_AFFIRM_TU: Record<string, string> = {
  decir: 'di',
  hacer: 'haz',
  ir: 've',
  poner: 'pon',
  salir: 'sal',
  ser: 'sé',
  tener: 'ten',
  venir: 'ven',
};

// Subjunctive 3rd-person singular base (used for usted affirmative/negative and tú negative = base + 's')
const IRREGULAR_SUBJUNCTIVE_3SG: Record<string, string> = {
  dar: 'dé',
  estar: 'esté',
  haber: 'haya',
  ir: 'vaya',
  saber: 'sepa',
  ser: 'sea',
  // Yo -go / irregular present stems
  decir: 'diga',
  hacer: 'haga',
  oír: 'oiga',
  poner: 'ponga',
  salir: 'salga',
  tener: 'tenga',
  traer: 'traiga',
  valer: 'valga',
  venir: 'venga',
  ver: 'vea',
  conocer: 'conozca',
  conducir: 'conduzca',
  parecer: 'parezca',
  // Special vowel accentuation
  enviar: 'envíe',
};

function addReflexiveStressAccent(baseForm: string): string {
  // Adding -te shifts stress to the third-to-last syllable (always needs an acute accent on multi-syllable stems)
  const rules: Array<[RegExp, string]> = [
    [/levanta$/, 'levánta'],
    [/lava$/, 'láva'],
    [/sienta$/, 'siénta'],
    [/ducha$/, 'dúcha'],
    [/acuesta$/, 'acuésta'],
    [/viste$/, 'víste'],
    [/despierta$/, 'despiérta'],
    [/queda$/, 'quéda'],
    [/llama$/, 'lláma'],
    [/preocupa$/, 'preocúpa'],
  ];
  for (const [re, rep] of rules) {
    if (re.test(baseForm)) return `${baseForm.replace(re, rep)}te`;
  }
  return `${baseForm}te`;
}

export function getSubjunctiveBase3sg(verb: VerbEntry): string {
  const inf = verb.infinitive;
  if (IRREGULAR_SUBJUNCTIVE_3SG[inf]) {
    return IRREGULAR_SUBJUNCTIVE_3SG[inf];
  }

  // Flip vowel on boot stem (present['él/ella/ud.'] already has e->ie, o->ue, e->i, u->ue applied)
  const bootStem = verb.present['él/ella/ud.'].slice(0, -1);
  if (inf.endsWith('ar')) {
    if (bootStem.endsWith('c')) return `${bootStem.slice(0, -1)}que`;
    if (bootStem.endsWith('g')) return `${bootStem}ue`;
    if (bootStem.endsWith('z')) return `${bootStem.slice(0, -1)}ce`;
    return `${bootStem}e`;
  }

  // -er / -ir -> -a
  if (inf.endsWith('gir') || inf.endsWith('ger')) {
    return `${bootStem.slice(0, -1)}ja`;
  }
  if (inf.endsWith('guir')) {
    return `${bootStem.slice(0, -2)}ga`;
  }
  return `${bootStem}a`;
}

export function getAffirmativeTuCommand(verb: VerbEntry): string {
  const base = IRREGULAR_AFFIRM_TU[verb.infinitive] || verb.present['él/ella/ud.'];
  if (!verb.isReflexive) return base;
  return addReflexiveStressAccent(base);
}

export function getNegativeTuCommand(verb: VerbEntry): string {
  const subj3 = getSubjunctiveBase3sg(verb);
  // Strip accent on monosyllables when adding -s (dé -> des, esté -> estés keeps accent)
  const tuSubj = subj3 === 'dé' ? 'des' : `${subj3}s`;
  return verb.isReflexive ? `no te ${tuSubj}` : `no ${tuSubj}`;
}

export function getUstedCommand(verb: VerbEntry): string {
  const subj3 = getSubjunctiveBase3sg(verb);
  if (!verb.isReflexive) return subj3;
  // Simple stress mark if 2+ syllables before -se
  const rules: Array<[RegExp, string]> = [
    [/levante$/, 'levántese'],
    [/lave$/, 'lávese'],
    [/siente$/, 'siéntese'],
    [/duche$/, 'dúchese'],
    [/acueste$/, 'acuéstese'],
    [/vista$/, 'vístase'],
    [/despierte$/, 'despiértese'],
    [/quede$/, 'quédese'],
  ];
  for (const [re, rep] of rules) {
    if (re.test(subj3)) return subj3.replace(re, rep);
  }
  return `${subj3}se`;
}
