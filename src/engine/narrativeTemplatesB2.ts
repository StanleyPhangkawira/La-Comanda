import { defArt, pickRandom } from './spanishHelpers';
import {
  makeUniqueChoices,
  NarrativeContext,
  ProceduralNarrativeResult,
} from './narrativeContext';

/**
 * Generates procedural B1/B2 mini-narratives for Worlds 8–12 covering
 * present subjunctive, pluperfect/passive/reported speech, 2nd/3rd conditionals,
 * advanced relatives, verbs of becoming, and B2 discourse cohesion.
 */
export function buildB2NarrativeFamilies(
  ctx: NarrativeContext
): Array<() => ProceduralNarrativeResult> {
  const { worldNumber, place, activeNoun } = ctx;
  const families: Array<() => ProceduralNarrativeResult> = [];
  const placePhraseEs = `${defArt(place)} ${place.singular}`;
  const placePhraseEn = `the ${place.englishSg}`;
  const objPhraseEs = `${defArt(activeNoun)} ${activeNoun.singular}`;
  const objPhraseEn = `the ${activeNoun.englishSg}`;

  // World 8+: Present Subjunctive (WEIRDO + Impersonal + para que)
  if (worldNumber >= 8) {
    families.push(() => {
      const trigger = pickRandom([
        { es: 'Es necesario que', en: 'It is necessary that', wrong: ['Es verdad que', 'Es obvio que', 'Creo que'] },
        { es: 'Espero que', en: 'I hope that', wrong: ['Sé que', 'Es cierto que', 'Creo que'] },
        { es: 'Te recomiendo que', en: 'I recommend that', wrong: ['Es evidente que', 'Sé que', 'Digo que'] },
      ]);
      const subj = pickRandom([
        { inf: 'llegar', es: 'llegues', en: 'arrive', wrong: ['llegas', 'llegaste', 'llegarás'] },
        { inf: 'traer', es: 'traigas', en: 'bring', wrong: ['traes', 'trajiste', 'traerás'] },
        { inf: 'revisar', es: 'revises', en: 'review', wrong: ['revisas', 'revisaste', 'revisarás'] },
      ]);
      return {
        frameId: `proc_w8_subj_${place.id}_${subj.inf}`,
        title: 'Advice & Subjunctive Note',
        englishPrompt: `Complete the note: "${trigger.en} you ${subj.en} early to ${placePhraseEn} so that everyone can see ${objPhraseEn}."`,
        messageSegments: [
          '',
          ` tú `,
          ` temprano a ${placePhraseEs} `,
          ` todos puedan ver ${objPhraseEs} con calma.`,
        ],
        messageBlanks: [
          {
            id: 'b1',
            choices: makeUniqueChoices(trigger.es, trigger.wrong, ['Es seguro que']),
            correctAnswer: trigger.es,
            explanation: `"${trigger.en}" triggers the present subjunctive ("${subj.es}").`,
          },
          {
            id: 'b2',
            choices: makeUniqueChoices(subj.es, subj.wrong, ['llegue']),
            correctAnswer: subj.es,
            explanation: `Present subjunctive for "tú" of "${subj.inf}" is "${subj.es}".`,
          },
          {
            id: 'b3',
            choices: makeUniqueChoices('para que', ['porque', 'por eso', 'cuando'], ['aunque']),
            correctAnswer: 'para que',
            explanation: '"Para que" ("so that") always triggers the subjunctive ("puedan").',
          },
        ],
      };
    });
  }

  // World 9+: Pluperfect, Passive "se" & Reported Speech
  if (worldNumber >= 9) {
    families.push(() => {
      const report = pickRandom([
        { es: 'era', en: 'was', wrong: ['es', 'fue', 'sería'] },
        { es: 'estaba', en: 'was', wrong: ['está', 'estuvo', 'estaría'] },
      ]);
      const isEstaba = report.es === 'estaba';
      const predEs = isEstaba ? 'cerrado por obras' : 'muy útil para el barrio';
      const predEn = isEstaba ? 'closed for repairs' : 'very useful for the neighborhood';
      return {
        frameId: `proc_w9_news_${place.id}_${activeNoun.id}`,
        title: 'Local News & Press Brief',
        englishPrompt: `Complete the news brief: "When the team arrived at ${placePhraseEn}, the neighbor had already called. The spokesperson said it ${report.en} ${predEn}, and today many reports are published."`,
        messageSegments: [
          `Cuando el equipo llegó a ${placePhraseEs}, la vecina ya `,
          ' llamado. El portavoz dijo que el local ',
          ` ${predEs}. Hoy en la prensa se `,
          ' muchos informes sobre el caso.',
        ],
        messageBlanks: [
          {
            id: 'b1',
            choices: makeUniqueChoices('había', ['ha', 'habrá', 'habría'], ['tuvo']),
            correctAnswer: 'había',
            explanation: 'Pluperfect ("had called" before another past action) uses "había + participle".',
          },
          {
            id: 'b2',
            choices: makeUniqueChoices(report.es, report.wrong, ['sea']),
            correctAnswer: report.es,
            explanation: `Reported speech after "dijo que" shifts present to imperfect ("${report.es}").`,
          },
          {
            id: 'b3',
            choices: makeUniqueChoices('publican', ['publica', 'publicar', 'publicado'], ['publicaron']),
            correctAnswer: 'publican',
            explanation: 'Passive "se" agrees with plural "muchos informes" → "se publican".',
          },
        ],
      };
    });
  }

  // World 10+: 2nd Conditional & Aunque Contrast
  if (worldNumber >= 10) {
    families.push(() => {
      const siVerb = pickRandom([
        { es: 'tuviera', en: 'had', wrong: ['tengo', 'tendría', 'tuve'] },
        { es: 'pudiera', en: 'could', wrong: ['puedo', 'podría', 'pude'] },
      ]);
      const resultVerb = pickRandom([
        { es: 'organizaría', en: 'would organize', wrong: ['organizo', 'organice', 'organicé'] },
        { es: 'apoyaría', en: 'would support', wrong: ['apoyo', 'apoye', 'apoyé'] },
      ]);
      return {
        frameId: `proc_w10_hyp_${place.id}_${siVerb.es}`,
        title: 'Policy Debate Proposal',
        englishPrompt: `Complete the proposal: "If the committee ${siVerb.en} more time today, it ${resultVerb.en} a meeting at ${placePhraseEn}, even if the budget were tight."`,
        messageSegments: [
          'Si el comité ',
          ` más tiempo hoy, `,
          ` una reunión en ${placePhraseEs}, `,
          ' el presupuesto fuera limitado.',
        ],
        messageBlanks: [
          {
            id: 'b1',
            choices: makeUniqueChoices(siVerb.es, siVerb.wrong, ['tenga']),
            correctAnswer: siVerb.es,
            explanation: `Hypothetical "si" clauses use imperfect subjunctive ("${siVerb.es}"), never conditional.`,
          },
          {
            id: 'b2',
            choices: makeUniqueChoices(resultVerb.es, resultVerb.wrong, ['organizará']),
            correctAnswer: resultVerb.es,
            explanation: `Result clause of a 2nd conditional uses conditional ("${resultVerb.es}").`,
          },
          {
            id: 'b3',
            choices: makeUniqueChoices('aunque', ['porque', 'por lo tanto', 'es decir'], ['sin embargo']),
            correctAnswer: 'aunque',
            explanation: '"Aunque" + imperfect subjunctive ("fuera") means "even if".',
          },
        ],
      };
    });
  }

  // World 11+: 3rd Conditional, Advanced Relatives & Nominalization
  if (worldNumber >= 11) {
    families.push(() => {
      const adjNom = pickRandom([
        { es: 'Lo importante', en: 'The important thing', wrong: ['El importante', 'La importante', 'Los importantes'] },
        { es: 'Lo curioso', en: 'The curious thing', wrong: ['El curioso', 'La curiosa', 'Los curiosos'] },
      ]);
      return {
        frameId: `proc_w11_lit_${place.id}_${activeNoun.id}`,
        title: 'Cultural Essay Snippet',
        englishPrompt: `Complete the essay: "If we had read the chronicle before visiting ${placePhraseEn}, we would have understood ${objPhraseEn}. ${adjNom.en} is that we learned from it."`,
        messageSegments: [
          'Si ',
          ` leído la crónica antes de visitar ${placePhraseEs}, `,
          ` entendido mejor la historia de ${objPhraseEs}. `,
          ' es que aprendimos mucho.',
        ],
        messageBlanks: [
          {
            id: 'b1',
            choices: makeUniqueChoices('hubiéramos', ['habríamos', 'hemos', 'habíamos'], ['hayamos']),
            correctAnswer: 'hubiéramos',
            explanation: '3rd conditional "si" clause uses pluperfect subjunctive ("hubiéramos + participle").',
          },
          {
            id: 'b2',
            choices: makeUniqueChoices('habríamos', ['hubiéramos', 'hemos', 'habremos'], ['hayamos']),
            correctAnswer: 'habríamos',
            explanation: '3rd conditional result uses conditional perfect ("habríamos + participle").',
          },
          {
            id: 'b3',
            choices: makeUniqueChoices(adjNom.es, adjNom.wrong, ['Lo que']),
            correctAnswer: adjNom.es,
            explanation: `Neuter "lo" + masculine singular adjective nominalizes an idea ("${adjNom.es}").`,
          },
        ],
      };
    });
  }

  // World 12+: Verbs of Becoming, Aspectual Periphrases & B2 Cohesion
  if (worldNumber >= 12) {
    families.push(() => {
      return {
        frameId: `proc_w12_b2_${place.id}_${activeNoun.id}`,
        title: 'Editorial Commentary',
        englishPrompt: `Complete the editorial: "Neighbors have been debating the plan for months. Nevertheless, the director grew calm and decided to protect ${placePhraseEn}."`,
        messageSegments: [
          'Los vecinos ',
          ' meses debatiendo el plan sobre el futuro de la ciudad. ',
          `, la directora se `,
          ` tranquila y decidió proteger ${placePhraseEs}.`,
        ],
        messageBlanks: [
          {
            id: 'b1',
            choices: makeUniqueChoices('llevan', ['siguen', 'llegan a', 'dejan de'], ['hacen']),
            correctAnswer: 'llevan',
            explanation: '"Llevar + [time] + gerund" expresses how long an ongoing action has lasted.',
          },
          {
            id: 'b2',
            choices: makeUniqueChoices('No obstante', ['Por lo tanto', 'Es decir', 'En primer lugar'], ['Porque']),
            correctAnswer: 'No obstante',
            explanation: '"No obstante" ("nevertheless") marks a formal B2 contrast.',
          },
          {
            id: 'b3',
            choices: makeUniqueChoices('quedó', ['hizo', 'volvió', 'puso'], ['estuvo']),
            correctAnswer: 'quedó',
            explanation: '"Quedarse tranquilo/a" describes a resulting state after tension.',
          },
        ],
      };
    });
  }

  return families;
}
