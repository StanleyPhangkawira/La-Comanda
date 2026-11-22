import { REFLEXIVE_PRONOUNS, SUBJECT_PRONOUNS } from '../../../data/lexicon';
import { ALL_VERBS } from '../../../data/vocabCatalog';
import { NounEntry } from '../../../types/game';
import {
  addTrapTokens,
  capitalize,
  defArt,
  getDop,
  getDynamicComplementsForVerb,
  getEnglishVerbBase,
  getNaturalEnglishSubject,
  isBodyPartNoun,
  isPhysicalNoun,
  pickRandom,
  shuffleArray,
} from '../../spanishHelpers';
import { getNegativeTuCommand } from '../../spanishCommands';
import { pickFreshId } from '../../shiftSession';
import { StepBuildContext, StepBuildOutput, uniqueFourChoices } from '../types';
export function buildImperativeCommandStep(ctx: StepBuildContext): StepBuildOutput | null {
  const {
    qId,
    stepId,
    stepTitle,
    tableLabel,
    dishName,
    levelNumber,
    activeNouns,
    activeAdjs,
    activeVerbs,
    pickNoun,
    pickVerb,
    pickAdj,
    chooseMode,
    tracker,
  } = ctx;

  const personalActiveVerbs = activeVerbs.filter((v) => !v.impersonal3sgOnly && !v.isReflexive);
  const personalAllVerbs = ALL_VERBS.filter((v) => !v.impersonal3sgOnly && !v.isReflexive);

  switch (stepId) {
    case 36: {
      const isFormal = Math.random() < 0.35;
      if (isFormal) {
        const formalCmds = [
          { id: 'pase', cmd: 'Pase', rest: 'usted, por favor.', en: 'Come in, please (formal).', wrong: 'Pasa' },
          { id: 'tome', cmd: 'Tome', rest: 'asiento usted aquí.', en: 'Have a seat here (formal).', wrong: 'Toma' },
          { id: 'abra', cmd: 'Abra', rest: 'usted el menú.', en: 'Open the menu (formal).', wrong: 'Abre' },
          { id: 'pruebe', cmd: 'Pruebe', rest: 'usted esta sopa.', en: 'Try this soup (formal).', wrong: 'Prueba' },
          { id: 'siga', cmd: 'Siga', rest: 'usted todo recto.', en: 'Go straight ahead (formal).', wrong: 'Sigue' },
          { id: 'escriba', cmd: 'Escriba', rest: 'usted su nombre aquí.', en: 'Write your name here (formal).', wrong: 'Escribe' },
        ];
        const pickedFcId = pickFreshId(
          formalCmds.map((f) => f.id),
          tracker
        );
        const fc = formalCmds.find((f) => f.id === pickedFcId) || pickRandom(formalCmds);
        const mode = chooseMode(['BINARY_TOGGLE', 'CLOZE', 'SCRAMBLE']);
        if (mode === 'SCRAMBLE') {
          const cleanRest = fc.rest.replace(/[.,]/g, '').split(' ');
          const tokens = [fc.cmd, ...cleanRest];
          return {
            conceptId: `s36_${fc.id}`,
            frameId: `s36_f_${fc.id}_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the polite Spanish command:',
              spanishPrompt: fc.en,
              scrambleTokens: addTrapTokens(tokens, levelNumber, [fc.wrong, 'tú']),
              correctAnswer: tokens.join(' '),
              explanation: `Formal usted commands swap -a ↔ -e ("${fc.cmd}").`,
            },
          };
        }
        return {
          conceptId: `s36_${fc.id}`,
          frameId: `s36_f_${fc.id}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: fc.en,
            spanishPrompt: `___ ${fc.rest}`,
            choices: [fc.cmd, fc.wrong],
            correctAnswer: fc.cmd,
            explanation: `Formal usted commands swap -a ↔ -e ("${fc.cmd}").`,
          },
        };
      }

      const informalCmds = [
        { id: 'gira_izq', cmd: 'Gira', rest: 'a la izquierda en la esquina, por favor.', en: 'Turn left at the corner, please.', wrong: ['Giro', 'Girar', 'Giras'] },
        { id: 'gira_der', cmd: 'Gira', rest: 'a la derecha después del parque.', en: 'Turn right after the park.', wrong: ['Giro', 'Girar', 'Giras'] },
        { id: 'sigue', cmd: 'Sigue', rest: 'todo recto hasta la estación.', en: 'Go straight ahead to the station.', wrong: ['Sigo', 'Seguir', 'Sigues'] },
        { id: 'cruza', cmd: 'Cruza', rest: 'la calle cerca del semáforo.', en: 'Cross the street near the traffic light.', wrong: ['Cruzo', 'Cruzar', 'Cruzas'] },
        { id: 'abre', cmd: 'Abre', rest: 'la ventana de la cocina, por favor.', en: 'Open the kitchen window, please.', wrong: ['Abro', 'Abrir', 'Abres'] },
        { id: 'cierra', cmd: 'Cierra', rest: 'la puerta antes de salir.', en: 'Close the door before leaving.', wrong: ['Cierro', 'Cerrar', 'Cierras'] },
        { id: 'compra', cmd: 'Compra', rest: 'los billetes en la estación.', en: 'Buy the tickets at the station.', wrong: ['Compro', 'Comprar', 'Compras'] },
        { id: 'toma', cmd: 'Toma', rest: 'el metro porque llueve mucho.', en: 'Take the subway because it is raining hard.', wrong: ['Tomo', 'Tomar', 'Tomas'] },
        { id: 'lee', cmd: 'Lee', rest: 'el correo de la profesora.', en: 'Read the teacher’s email.', wrong: ['Leo', 'Leer', 'Lees'] },
      ];
      const pickedIcId = pickFreshId(
        informalCmds.map((i) => i.id),
        tracker
      );
      const ic = informalCmds.find((i) => i.id === pickedIcId) || pickRandom(informalCmds);
      const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
      if (mode === 'SCRAMBLE') {
        const cleanRest = ic.rest.replace(/[.,]/g, '').split(' ');
        const tokens = [ic.cmd, ...cleanRest];
        return {
          conceptId: `s36_${ic.id}`,
          frameId: `s36_i_${ic.id}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the Spanish instruction:',
            spanishPrompt: ic.en,
            scrambleTokens: addTrapTokens(tokens, levelNumber, ic.wrong.slice(0, 2)),
            correctAnswer: tokens.join(' '),
            explanation: `Affirmative informal commands match 3rd-person singular present: "${ic.cmd}".`,
          },
        };
      }
      return {
        conceptId: `s36_${ic.id}`,
        frameId: `s36_i_${ic.id}_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: ic.en,
          spanishPrompt: `___ ${ic.rest}`,
          choices: shuffleArray([ic.cmd, ...ic.wrong]),
          correctAnswer: ic.cmd,
          explanation: `Affirmative informal commands match 3rd-person singular present: "${ic.cmd}".`,
        },
      };
    }

    // STEP 39: Double Object Pronouns (se lo / se la / se los / se las)
    case 39: {
      const objPool = activeNouns.filter(
        (n) => (n.category === 'object' || n.category === 'food' || n.category === 'drink') && isPhysicalNoun(n) && !n.invariablePlural
      );
      const noun = pickNoun(objPool.length > 0 ? objPool : activeNouns);
      const isPlural = noun.invariablePlural ? true : Math.random() < 0.45;
      const art = defArt(noun, isPlural);
      const targetNoun = isPlural ? noun.plural : noun.singular;
      const dop = getDop(noun, isPlural);
      const correctDouble = `se ${dop}`;
      const wrongLe = `le ${dop}`;
      const wrongOpp = `se ${dop === 'lo' ? 'la' : dop === 'la' ? 'lo' : dop === 'los' ? 'las' : 'los'}`;

      const transfer = pickRandom([
        { es: 'doy', en: 'give', timeEs: 'Ahora', timeEn: 'now' },
        { es: 'traigo', en: 'bring', timeEs: 'Hoy', timeEn: 'today' },
        { es: 'compré', en: 'bought', timeEs: 'Ayer', timeEn: 'yesterday' },
        { es: 'envié', en: 'sent', timeEs: 'Ayer', timeEn: 'yesterday' },
        { es: 'preparo', en: 'prepare', timeEs: 'Ahora', timeEn: 'now' },
      ]);
      const rec = pickRandom([
        { es: 'a mi hermano', en: 'my brother' },
        { es: 'a mi madre', en: 'my mother' },
        { es: 'a mis amigos', en: 'my friends' },
        { es: 'a la profesora', en: 'the teacher' },
        { es: 'al cliente', en: 'the customer' },
      ]);

      const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
      if (mode === 'SCRAMBLE') {
        const tokens = [transfer.timeEs, 'se', dop, transfer.es, ...rec.es.split(' ')];
        return {
          conceptId: noun.id,
          frameId: `s39_${dop}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: `About "${art} ${targetNoun}" (${isPlural ? noun.englishPl : noun.englishSg}) — build the reply:`,
            spanishPrompt: `I ${transfer.en} ${isPlural ? 'them' : 'it'} to ${rec.en} ${transfer.timeEn}.`,
            scrambleTokens: addTrapTokens(tokens, levelNumber, ['le', 'les', dop === 'lo' ? 'la' : 'lo']),
            correctAnswer: tokens.join(' '),
            explanation: `"Le / les" changes to "se" before "${dop}" → "${correctDouble} ${transfer.es}".`,
          },
        };
      }

      return {
        conceptId: noun.id,
        frameId: `s39_${dop}_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: `The ${isPlural ? noun.englishPl : noun.englishSg}? I ${transfer.en} ${
            isPlural ? 'them' : 'it'
          } to ${rec.en} ${transfer.timeEn}.`,
          spanishPrompt: `¿${capitalize(art)} ${targetNoun}? ${transfer.timeEs} ___ ${transfer.es} ${rec.es}.`,
          choices: shuffleArray([correctDouble, wrongLe, wrongOpp, `${dop} se`]),
          correctAnswer: correctDouble,
          explanation: `"Le / les" always changes to "se" before "${dop}" → "${correctDouble}".`,
        },
      };
    }

    // STEP 50: Negative Commands & Pronoun Placement (No + pronoun + opposite vowel)
    case 50: {
      const withPronouns = Math.random() < 0.45;
      if (withPronouns) {
        const negPronCmds = [
          {
            id: 'no_lo_hagas',
            ans: 'lo hagas',
            rest: 'así, por favor.',
            en: 'Do not do it like that, please.',
            tokens: ['No', 'lo', 'hagas', 'así'],
            wrong: ['hazlo', 'hagas lo', 'lo haz', 'la hagas'],
            exp: 'Negative commands put the pronoun BEFORE the opposite-vowel subjunctive: "No lo hagas".',
          },
          {
            id: 'no_lo_compres',
            ans: 'lo compres',
            rest: 'todavía, es muy caro.',
            en: 'Do not buy it yet, it is very expensive.',
            tokens: ['No', 'lo', 'compres', 'todavía'],
            wrong: ['cómpralo', 'compres lo', 'lo compra', 'lo compraste'],
            exp: 'Pronouns always precede negative commands: "No lo compres".',
          },
          {
            id: 'no_me_lo_digas',
            ans: 'me lo digas',
            rest: 'ahora, espera un minuto.',
            en: 'Do not tell it to me now, wait a minute.',
            tokens: ['No', 'me', 'lo', 'digas', 'ahora'],
            wrong: ['dímelo', 'digas me lo', 'me lo dices', 'lo me digas'],
            exp: 'Irregular negative command of decir is "digas"; pronouns stay before the verb: "No me lo digas".',
          },
          {
            id: 'no_te_preocupes',
            ans: 'te preocupes',
            rest: 'por el horario.',
            en: 'Do not worry about the schedule.',
            tokens: ['No', 'te', 'preocupes', 'por', 'el', 'horario'],
            wrong: ['preocúpate', 'preocupes te', 'te preocupas', 'se preocupes'],
            exp: 'Reflexive pronouns move BEFORE the negative command: "No te preocupes".',
          },
          {
            id: 'no_lo_olvides',
            ans: 'lo olvides',
            rest: 'antes de salir.',
            en: 'Do not forget it before leaving.',
            tokens: ['No', 'lo', 'olvides', 'antes', 'de', 'salir'],
            wrong: ['olvídalo', 'olvides lo', 'lo olvidas', 'lo olvidaste'],
            exp: '-ar negative command uses -es ("olvides") with "lo" placed right before it.',
          },
        ];
        const cmd = pickRandom(negPronCmds);
        const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);
        if (mode === 'SCRAMBLE') {
          return {
            conceptId: `s50_${cmd.id}`,
            frameId: `s50_p_${cmd.id}_${mode}`,
            question: {
              id: qId,
              stepId,
              stepTitle,
              inputMode: 'SCRAMBLE',
              tableLabel,
              dishName,
              englishPrompt: 'Build the negative Spanish command:',
              spanishPrompt: cmd.en,
              scrambleTokens: addTrapTokens(cmd.tokens, levelNumber, cmd.wrong.slice(0, 2)),
              correctAnswer: cmd.tokens.join(' '),
              explanation: cmd.exp,
            },
          };
        }
        return {
          conceptId: `s50_${cmd.id}`,
          frameId: `s50_p_${cmd.id}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: mode,
            tableLabel,
            dishName,
            englishPrompt: cmd.en,
            spanishPrompt: `No ___ ${cmd.rest}`,
            choices: uniqueFourChoices(cmd.ans, cmd.wrong),
            correctAnswer: cmd.ans,
            explanation: cmd.exp,
          },
        };
      }

      const baseNegSpecs = [
        { id: 'hables', verb: 'hablar', ans: 'hables', rest: 'tan rápido, por favor.', en: 'Do not speak so fast, please.', wrong: ['habla', 'hablas', 'hable'] },
        { id: 'comas', verb: 'comer', ans: 'comas', rest: 'antes de cenar.', en: 'Do not eat before dinner.', wrong: ['come', 'comes', 'coma'] },
        { id: 'salgas', verb: 'salir', ans: 'salgas', rest: 'sin paraguas hoy.', en: 'Do not go out without an umbrella today.', wrong: ['sal', 'sales', 'salga'] },
        { id: 'vengas', verb: 'venir', ans: 'vengas', rest: 'tarde mañana.', en: 'Do not come late tomorrow.', wrong: ['ven', 'vienes', 'venga'] },
        { id: 'pongas', verb: 'poner', ans: 'pongas', rest: 'la maleta en la mesa.', en: 'Do not put the suitcase on the table.', wrong: ['pon', 'pones', 'ponga'] },
        { id: 'olvides', verb: 'olvidar', ans: 'olvides', rest: 'tu pasaporte en casa.', en: 'Do not forget your passport at home.', wrong: ['olvida', 'olvidas', 'olvide'] },
        { id: 'tomes', verb: 'tomar', ans: 'tomes', rest: 'café tan tarde.', en: 'Do not drink coffee so late.', wrong: ['toma', 'tomas', 'tome'] },
      ];
      // Add orthographic (-car/-gar/-zar) & irregular verbs built via spanishCommands
      const buscarVerb = ALL_VERBS.find((v) => v.infinitive === 'buscar');
      const pagarVerb = ALL_VERBS.find((v) => v.infinitive === 'pagar');
      const empezarVerb = ALL_VERBS.find((v) => v.infinitive === 'empezar');
      const negCmds = [
        ...baseNegSpecs,
        ...(buscarVerb ? [{ id: 'busques', verb: 'buscar', ans: getNegativeTuCommand(buscarVerb).replace(/^no\s+/, ''), rest: 'el libro ahora.', en: 'Do not look for the book now.', wrong: ['busca', 'busces', 'buscas'] }] : []),
        ...(pagarVerb ? [{ id: 'pagues', verb: 'pagar', ans: getNegativeTuCommand(pagarVerb).replace(/^no\s+/, ''), rest: 'la cuenta todavía.', en: 'Do not pay the bill yet.', wrong: ['paga', 'pages', 'pagas'] }] : []),
        ...(empezarVerb ? [{ id: 'empieces', verb: 'empezar', ans: getNegativeTuCommand(empezarVerb).replace(/^no\s+/, ''), rest: 'sin nosotros.', en: 'Do not start without us.', wrong: ['empieza', 'empiezes', 'empiezas'] }] : []),
      ];
      const pickedId = pickFreshId(
        negCmds.map((c) => c.id),
        tracker
      );
      const nc = negCmds.find((c) => c.id === pickedId) || pickRandom(negCmds);
      const mode = chooseMode(['FOUR_CHOICE', 'CLOZE', 'SCRAMBLE']);

      if (mode === 'SCRAMBLE') {
        const tokens = ['No', nc.ans, ...nc.rest.replace(/[.,]/g, '').split(' ')];
        return {
          conceptId: `s50_${nc.id}`,
          frameId: `s50_${nc.id}_${mode}`,
          question: {
            id: qId,
            stepId,
            stepTitle,
            inputMode: 'SCRAMBLE',
            tableLabel,
            dishName,
            englishPrompt: 'Build the negative Spanish command:',
            spanishPrompt: nc.en,
            scrambleTokens: addTrapTokens(tokens, levelNumber, nc.wrong.slice(0, 2)),
            correctAnswer: tokens.join(' '),
            explanation: `Negative tú commands use the opposite vowel ending (${nc.verb} → "No ${nc.ans}").`,
          },
        };
      }
      return {
        conceptId: `s50_${nc.id}`,
        frameId: `s50_${nc.id}_${mode}`,
        question: {
          id: qId,
          stepId,
          stepTitle,
          inputMode: mode,
          tableLabel,
          dishName,
          englishPrompt: `${nc.en}${mode === 'CLOZE' ? ` (${nc.verb})` : ''}`,
          spanishPrompt: `No ___ ${nc.rest}`,
          choices: uniqueFourChoices(nc.ans, nc.wrong),
          correctAnswer: nc.ans,
          explanation: `Negative tú commands swap the theme vowel (-ar → -es, -er/-ir → -as): "No ${nc.ans}".`,
        },
      };
    }
    default:
      return null;
  }
}
