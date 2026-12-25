export interface DeGrammarTemplateItem {
  en: string;
  prompt: string;
  answer: string;
  distractors: string[];
  explanation: string;
}

/**
 * Grammar-accurate multi-pattern drills for German steps 5–48 that aren't
 * procedurally generated from dynamic noun/verb tables.
 * Every prompt blanks the exact grammar target and supplies grammatical distractors.
 */
export const DE_GRAMMAR_TEMPLATES: Record<number, DeGrammarTemplateItem[]> = {
  5: [
    { en: 'My coffee is hot.', prompt: '___ Kaffee ist heiß.', answer: 'Mein', distractors: ['Meine', 'Meinen', 'Meinem'], explanation: '"Kaffee" is masculine nominative → Mein.' },
    { en: 'My cup is on the table.', prompt: '___ Tasse steht auf dem Tisch.', answer: 'Meine', distractors: ['Mein', 'Meinen', 'Meiner'], explanation: '"Tasse" is feminine nominative → Meine.' },
    { en: 'Your water is cold.', prompt: '___ Wasser ist kalt.', answer: 'Dein', distractors: ['Deine', 'Deinen', 'Deinem'], explanation: '"Wasser" is neuter nominative → Dein.' },
  ],
  6: [
    { en: 'I have no sugar.', prompt: 'Ich habe ___ Zucker.', answer: 'keinen', distractors: ['nicht', 'keine', 'kein'], explanation: 'Negate masculine accusative noun "Zucker" with "keinen".' },
    { en: 'The soup is not cold.', prompt: 'Die Suppe ist ___ kalt.', answer: 'nicht', distractors: ['kein', 'keine', 'keinen'], explanation: 'Use "nicht" to negate adjectives like "kalt".' },
    { en: 'We have no time today.', prompt: 'Wir haben heute ___ Zeit.', answer: 'keine', distractors: ['nicht', 'kein', 'keinen'], explanation: '"Zeit" is feminine → "keine Zeit".' },
  ],
  7: [
    { en: 'Where is the table?', prompt: '___ ist der Tisch?', answer: 'Wo', distractors: ['Wer', 'Was', 'Wann'], explanation: '"Wo" asks for a location ("where").' },
    { en: 'What would you like to drink?', prompt: '___ möchten Sie trinken?', answer: 'Was', distractors: ['Wer', 'Wo', 'Wie'], explanation: '"Was" asks "what".' },
    { en: 'Do you have time today?', prompt: '___ du heute Zeit?', answer: 'Hast', distractors: ['Habe', 'Hat', 'Haben'], explanation: 'Yes/No questions put the conjugated verb first: "Hast du...?"' },
  ],
  8: [
    { en: 'I get up early.', prompt: 'Ich stehe früh ___.', answer: 'auf', distractors: ['ein', 'an', 'mit'], explanation: '"aufstehen" splits its separable prefix "auf" to the end.' },
    { en: 'We buy bread.', prompt: 'Wir kaufen Brot ___.', answer: 'ein', distractors: ['auf', 'aus', 'vor'], explanation: '"einkaufen" sends the prefix "ein" to the end.' },
    { en: 'The shift starts at eight.', prompt: 'Die Schicht fängt um acht ___.', answer: 'an', distractors: ['auf', 'ab', 'zu'], explanation: '"anfangen" sends the prefix "an" to the end.' },
  ],
  9: [
    { en: 'At eight o’clock.', prompt: '___ acht Uhr.', answer: 'Um', distractors: ['Am', 'Im', 'Zu'], explanation: 'Use "um" with exact clock times.' },
    { en: 'On Monday I work.', prompt: '___ Montag arbeite ich.', answer: 'Am', distractors: ['Um', 'Im', 'Bei'], explanation: 'Use "am" with days of the week.' },
    { en: 'In July it is warm.', prompt: '___ Juli ist es warm.', answer: 'Im', distractors: ['Am', 'Um', 'Auf'], explanation: 'Use "im" with months and seasons.' },
  ],
  11: [
    { en: 'I would like a tea.', prompt: 'Ich ___ einen Tee.', answer: 'möchte', distractors: ['möchtest', 'möchten', 'muss'], explanation: 'Modal "möchten" with "ich" → "ich möchte".' },
    { en: 'We have to pay now.', prompt: 'Wir ___ jetzt zahlen.', answer: 'müssen', distractors: ['muss', 'musst', 'müsst'], explanation: 'Modal "müssen" with "wir" → "wir müssen".' },
    { en: 'Can you help me?', prompt: '___ du mir helfen?', answer: 'Kannst', distractors: ['Kann', 'Können', 'Könnt'], explanation: 'Modal "können" with "du" → "kannst".' },
  ],
  15: [
    { en: 'Please take a seat! (formal)', prompt: '___ Sie bitte Platz!', answer: 'Nehmen', distractors: ['Nimm', 'Nehmt', 'Nahm'], explanation: 'Formal Sie-imperative uses infinitive + Sie: "Nehmen Sie!".' },
    { en: 'Come quickly! (du)', prompt: '___ schnell!', answer: 'Komm', distractors: ['Kommst', 'Kommen', 'Kommt'], explanation: 'Informal du-imperative uses the bare stem: "Komm!".' },
    { en: 'Wait a moment, please! (formal)', prompt: '___ Sie bitte einen Moment!', answer: 'Warten', distractors: ['Warte', 'Wartest', 'Wartet'], explanation: 'Formal imperative: "Warten Sie!".' },
  ],
  18: [
    { en: 'The food was delicious.', prompt: 'Das Essen ___ lecker.', answer: 'war', distractors: ['ist', 'waren', 'hatte'], explanation: 'Spoken past of "sein" (3rd sg.) is "war".' },
    { en: 'I had no time.', prompt: 'Ich ___ keine Zeit.', answer: 'hatte', distractors: ['habe', 'war', 'hatten'], explanation: 'Spoken past of "haben" (ich) is "hatte".' },
    { en: 'We could not come yesterday.', prompt: 'Wir ___ gestern nicht kommen.', answer: 'konnten', distractors: ['können', 'konnte', 'musste'], explanation: 'Präteritum of "können" for "wir" is "konnten".' },
  ],
  19: [
    { en: 'I feel good.', prompt: 'Ich fühle ___ gut.', answer: 'mich', distractors: ['dich', 'sich', 'uns'], explanation: 'Reflexive pronoun for "ich" is "mich".' },
    { en: 'He hurries up.', prompt: 'Er beeilt ___.', answer: 'sich', distractors: ['mich', 'dich', 'uns'], explanation: 'Reflexive pronoun for "er/sie/es" is "sich".' },
    { en: 'We look forward to the meal.', prompt: 'Wir freuen ___ auf das Essen.', answer: 'uns', distractors: ['sich', 'mich', 'euch'], explanation: 'Reflexive pronoun for "wir" is "uns".' },
  ],
  20: [
    { en: 'I like the soup (it tastes good to me).', prompt: 'Die Suppe schmeckt ___.', answer: 'mir', distractors: ['mich', 'mein', 'ich'], explanation: '"schmecken" takes a Dative object: "mir".' },
    { en: 'Can I help you? (formal)', prompt: 'Kann ich ___ helfen?', answer: 'Ihnen', distractors: ['Sie', 'Ihr', 'Euch'], explanation: '"helfen" takes Dative: formal "Ihnen".' },
    { en: 'He likes the café.', prompt: 'Das Café gefällt ___.', answer: 'ihm', distractors: ['ihn', 'er', 'sein'], explanation: '"gefallen" takes Dative: masculine "ihm".' },
  ],
  21: [
    { en: 'Tea is lighter than coffee.', prompt: 'Tee ist leichter ___ Kaffee.', answer: 'als', distractors: ['wie', 'denn', 'so'], explanation: 'Use "als" after a comparative (-er) for "than".' },
    { en: 'This cake is the best.', prompt: 'Dieser Kuchen ist am ___.', answer: 'besten', distractors: ['guten', 'besser', 'gutsten'], explanation: 'Irregular superlative of "gut" is "am besten".' },
    { en: 'This soup is hotter than the tea.', prompt: 'Diese Suppe ist ___ als der Tee.', answer: 'heißer', distractors: ['heiß', 'heißesten', 'mehr heiß'], explanation: 'Add "-er" to form the German comparative.' },
  ],
  24: [
    { en: 'A hot coffee (nominative).', prompt: 'Das ist ein ___ Kaffee.', answer: 'heißer', distractors: ['heiße', 'heißes', 'heißen'], explanation: 'After "ein", masculine nominative adjective carries "-er".' },
    { en: 'I’ll take a hot coffee (accusative).', prompt: 'Ich nehme einen ___ Kaffee.', answer: 'heißen', distractors: ['heißer', 'heiße', 'heißes'], explanation: 'After "einen" (masc. acc.), adjective takes "-en".' },
    { en: 'A cold water (neuter).', prompt: 'Ich möchte ein ___ Wasser.', answer: 'kaltes', distractors: ['kalter', 'kalte', 'kalten'], explanation: 'After "ein", neuter adjective takes "-es".' },
  ],
  25: [
    { en: 'When I was little, I lived there.', prompt: '___ ich klein war, wohnte ich dort.', answer: 'Als', distractors: ['Wenn', 'Wann', 'Ob'], explanation: 'Use "als" for a single period/event in the past.' },
    { en: 'Whenever it rains, we stay inside.', prompt: '___ es regnet, bleiben wir drinnen.', answer: 'Wenn', distractors: ['Als', 'Wann', 'Weil'], explanation: 'Use "wenn" for repeated/present conditions.' },
    { en: 'When we arrived, the café was full.', prompt: '___ wir ankamen, war das Café voll.', answer: 'Als', distractors: ['Wenn', 'Wann', 'Dass'], explanation: 'One-time past event → "Als".' },
  ],
  26: [
    { en: 'The guest ordered a soup.', prompt: 'Der Gast ___ eine Suppe.', answer: 'bestellte', distractors: ['bestellt', 'bestellen', 'bestellte hat'], explanation: 'Regular Präteritum adds "-te": bestellte.' },
    { en: 'She went into the café.', prompt: 'Sie ___ in das Café.', answer: 'ging', distractors: ['geht', 'gegangen', 'gehte'], explanation: 'Irregular Präteritum of "gehen" is "ging".' },
    { en: 'He came early today.', prompt: 'Er ___ heute früh.', answer: 'kam', distractors: ['kommt', 'gekommen', 'kommte'], explanation: 'Irregular Präteritum of "kommen" is "kam".' },
  ],
  27: [
    { en: 'Not tea, but rather coffee.', prompt: 'Nicht Tee, ___ Kaffee.', answer: 'sondern', distractors: ['aber', 'denn', 'oder'], explanation: 'Use "sondern" after a negation to correct it ("but rather").' },
    { en: 'The cake is small, but delicious.', prompt: 'Der Kuchen ist klein, ___ lecker.', answer: 'aber', distractors: ['sondern', 'denn', 'weil'], explanation: 'Use "aber" for a normal contrast without negation correction.' },
    { en: 'I stay here, for it is raining.', prompt: 'Ich bleibe hier, ___ es regnet.', answer: 'denn', distractors: ['weil', 'aber', 'sondern'], explanation: '"denn" (pos. 0) keeps the verb in position 2: "denn es regnet".' },
  ],
  28: [
    { en: 'I feel like learning German.', prompt: 'Ich habe Lust, Deutsch ___ lernen.', answer: 'zu', distractors: ['um', 'für', 'nach'], explanation: 'Infinitive clauses put "zu" directly before the infinitive.' },
    { en: 'We come here in order to eat.', prompt: 'Wir kommen hierher, ___ zu essen.', answer: 'um', distractors: ['ohne', 'statt', 'für'], explanation: '"um ... zu" expresses purpose ("in order to").' },
    { en: 'He left without paying.', prompt: 'Er ging, ___ zu zahlen.', answer: 'ohne', distractors: ['um', 'nicht', 'weil'], explanation: '"ohne ... zu" means "without doing".' },
  ],
  29: [
    { en: 'Is someone there?', prompt: 'Ist ___ da?', answer: 'jemand', distractors: ['niemand', 'etwas', 'nichts'], explanation: '"jemand" means "someone".' },
    { en: 'Nothing is impossible.', prompt: '___ ist unmöglich.', answer: 'Nichts', distractors: ['Niemand', 'Etwas', 'Jemand'], explanation: '"Nichts" means "nothing".' },
    { en: 'Nobody knows the answer.', prompt: '___ kennt die Antwort.', answer: 'Niemand', distractors: ['Nichts', 'Jemand', 'Etwas'], explanation: '"Niemand" means "nobody / no one".' },
  ],
  30: [
    { en: 'We will open tomorrow.', prompt: 'Wir ___ morgen eröffnen.', answer: 'werden', distractors: ['wird', 'werde', 'würden'], explanation: 'Futur I uses conjugated "werden" + infinitive: "wir werden".' },
    { en: 'It will rain soon.', prompt: 'Es ___ bald regnen.', answer: 'wird', distractors: ['werden', 'wirst', 'werde'], explanation: '3rd person singular of "werden" is "wird".' },
    { en: 'I will help you tomorrow.', prompt: 'Ich ___ dir morgen helfen.', answer: 'werde', distractors: ['wird', 'werden', 'wirst'], explanation: '1st person singular of "werden" is "werde".' },
  ],
  31: [
    { en: 'That is the chef who bakes the bread.', prompt: 'Das ist der Koch, ___ das Brot backt.', answer: 'der', distractors: ['die', 'das', 'den'], explanation: '"der Koch" is masculine nominative subject → relative pronoun "der".' },
    { en: 'Here is the soup that I ordered.', prompt: 'Hier ist die Suppe, ___ ich bestellt habe.', answer: 'die', distractors: ['der', 'das', 'den'], explanation: '"die Suppe" is feminine → relative pronoun "die".' },
    { en: 'That is the café that we like.', prompt: 'Das ist das Café, ___ wir mögen.', answer: 'das', distractors: ['der', 'die', 'dem'], explanation: '"das Café" is neuter → relative pronoun "das".' },
  ],
  32: [
    { en: 'Do you know whether the table is free?', prompt: 'Wissen Sie, ___ der Tisch frei ist?', answer: 'ob', distractors: ['dass', 'wenn', 'weil'], explanation: 'Use "ob" for indirect yes/no questions ("whether/if").' },
    { en: 'Can you tell me where the station is?', prompt: 'Können Sie mir sagen, ___ der Bahnhof ist?', answer: 'wo', distractors: ['ob', 'dass', 'wer'], explanation: 'Indirect W-question keeps "wo" and puts the verb at the end.' },
    { en: 'I don’t know when we open.', prompt: 'Ich weiß nicht, ___ wir öffnen.', answer: 'wann', distractors: ['ob', 'wenn', 'als'], explanation: 'Use "wann" for indirect time questions ("when").' },
  ],
  33: [
    { en: 'In the small café.', prompt: 'In dem ___ Café.', answer: 'kleinen', distractors: ['kleine', 'kleiner', 'kleines'], explanation: 'After any article in Dative, adjectives always end in "-en".' },
    { en: 'With a hot coffee.', prompt: 'Mit einem ___ Kaffee.', answer: 'heißen', distractors: ['heißer', 'heiße', 'heißes'], explanation: 'Dative singular after "einem" takes "-en".' },
    { en: 'On the fresh bread.', prompt: 'Auf dem ___ Brot.', answer: 'frischen', distractors: ['frische', 'frisches', 'frischer'], explanation: 'Dative singular after "dem" takes "-en".' },
  ],
  34: [
    { en: 'I thank you for that.', prompt: 'Ich danke Ihnen ___.', answer: 'dafür', distractors: ['damit', 'darüber', 'davon'], explanation: '"danken für" + thing → prepositional adverb "dafür".' },
    { en: 'We are happy about that.', prompt: 'Wir freuen uns ___.', answer: 'darüber', distractors: ['dafür', 'damit', 'dabei'], explanation: '"sich freuen über" + thing → "darüber".' },
    { en: 'What are we talking about?', prompt: '___ sprechen wir?', answer: 'Worüber', distractors: ['Darüber', 'Wofür', 'Womit'], explanation: 'Question word for "sprechen über" + thing → "Worüber".' },
  ],
  36: [
    { en: 'Either coffee or tea.', prompt: '___ Kaffee oder Tee.', answer: 'Entweder', distractors: ['Weder', 'Sowohl', 'Zwar'], explanation: 'Paired connector: "entweder ... oder" (either ... or).' },
    { en: 'Neither sugar nor milk.', prompt: 'Weder Zucker ___ Milch.', answer: 'noch', distractors: ['oder', 'und', 'als'], explanation: 'Paired connector: "weder ... noch" (neither ... nor).' },
    { en: 'Both warm and fresh.', prompt: 'Sowohl warm ___ auch frisch.', answer: 'als', distractors: ['wie', 'und', 'oder'], explanation: 'Paired connector: "sowohl ... als auch" (both ... and).' },
  ],
  37: [
    { en: 'I would like an espresso.', prompt: 'Ich ___ gern einen Espresso.', answer: 'hätte', distractors: ['habe', 'wäre', 'hatte'], explanation: 'Polite Konjunktiv II request: "Ich hätte gern...".' },
    { en: 'Would that be possible?', prompt: '___ das möglich?', answer: 'Wäre', distractors: ['Ist', 'War', 'Hätte'], explanation: 'Konjunktiv II of "sein" is "wäre".' },
    { en: 'Could you bring the bill?', prompt: '___ Sie die Rechnung bringen?', answer: 'Könnten', distractors: ['Können', 'Konnten', 'Hätten'], explanation: 'Polite Konjunktiv II of "können" is "Könnten".' },
  ],
  38: [
    { en: 'The bread is baked fresh.', prompt: 'Das Brot ___ frisch gebacken.', answer: 'wird', distractors: ['ist', 'hat', 'werden'], explanation: 'Present process passive uses "werden" + Partizip II: "wird gebacken".' },
    { en: 'The tables are set every morning.', prompt: 'Die Tische ___ jeden Morgen gedeckt.', answer: 'werden', distractors: ['wird', 'sind', 'haben'], explanation: 'Plural present passive uses "werden".' },
    { en: 'The coffee is prepared by the barista.', prompt: 'Der Kaffee wird ___ dem Barista zubereitet.', answer: 'von', distractors: ['mit', 'bei', 'zu'], explanation: 'In Passive voice, the person/agent is introduced by "von" + Dative.' },
  ],
  39: [
    { en: 'Despite the rain, the café is full.', prompt: '___ des Regens ist das Café voll.', answer: 'Trotz', distractors: ['Mit', 'Für', 'Ohne'], explanation: '"Trotz" takes Genitive and means "despite".' },
    { en: 'Because of the weather we sit inside.', prompt: '___ des Wetters sitzen wir drinnen.', answer: 'Wegen', distractors: ['Trotz', 'Bei', 'Nach'], explanation: '"Wegen" takes Genitive and means "because of".' },
    { en: 'During the shift we stay focused.', prompt: '___ der Schicht bleiben wir konzentriert.', answer: 'Während', distractors: ['Wegen', 'Trotz', 'Seit'], explanation: '"Während" takes Genitive and means "during".' },
  ],
  40: [
    { en: 'After we had eaten, we headed out.', prompt: 'Nachdem wir gegessen ___, gingen wir los.', answer: 'hatten', distractors: ['haben', 'waren', 'sind'], explanation: 'Plusquamperfekt of "essen" uses "hatten" + Partizip II.' },
    { en: 'Before he arrived, the guests had already left.', prompt: 'Bevor er kam, ___ die Gäste schon gegangen.', answer: 'waren', distractors: ['hatten', 'sind', 'wurden'], explanation: 'Motion verb "gehen" forms Plusquamperfekt with "waren".' },
    { en: 'After she had paid, she smiled.', prompt: '___ sie bezahlt hatte, lächelte sie.', answer: 'Nachdem', distractors: ['Bevor', 'Während', 'Obwohl'], explanation: '"Nachdem" pairs with Plusquamperfekt to show an earlier event.' },
  ],
  41: [
    { en: 'The bill was already paid.', prompt: 'Die Rechnung ___ schon bezahlt.', answer: 'wurde', distractors: ['wird', 'hat', 'war'], explanation: 'Past passive (Präteritum) uses "wurde" + Partizip II.' },
    { en: 'The table must be reserved.', prompt: 'Der Tisch muss reserviert ___.', answer: 'werden', distractors: ['sein', 'wird', 'wurde'], explanation: 'Modal passive ends with Partizip II + infinitive "werden".' },
    { en: 'The guests were greeted warmly.', prompt: 'Die Gäste ___ herzlich begrüßt.', answer: 'wurden', distractors: ['wurde', 'werden', 'waren'], explanation: 'Plural past passive uses "wurden".' },
  ],
  42: [
    { en: 'If I had more time, I would cook.', prompt: 'Wenn ich mehr Zeit ___, würde ich kochen.', answer: 'hätte', distractors: ['habe', 'hatte', 'wäre'], explanation: 'Hypothetical "if I had" uses Konjunktiv II "hätte".' },
    { en: 'If I were in Berlin, I would visit you.', prompt: 'Wenn ich in Berlin ___, würde ich dich besuchen.', answer: 'wäre', distractors: ['bin', 'war', 'hätte'], explanation: 'Hypothetical "if I were" uses Konjunktiv II "wäre".' },
    { en: 'If it were warm, we would sit outside.', prompt: 'Wenn es warm wäre, ___ wir draußen sitzen.', answer: 'würden', distractors: ['werden', 'waren', 'hätten'], explanation: 'Main clause of hypothetical uses "würden" + infinitive.' },
  ],
  43: [
    { en: 'As soon as the guest arrives, we serve.', prompt: '___ der Gast ankommt, servieren wir.', answer: 'Sobald', distractors: ['Bevor', 'Während', 'Seitdem'], explanation: '"Sobald" means "as soon as".' },
    { en: 'Before we open, we clean the tables.', prompt: '___ wir öffnen, putzen wir die Tische.', answer: 'Bevor', distractors: ['Nachdem', 'Sobald', 'Seitdem'], explanation: '"Bevor" means "before".' },
    { en: 'While the soup cooks, I slice bread.', prompt: '___ die Suppe kocht, schneide ich Brot.', answer: 'Während', distractors: ['Bevor', 'Sobald', 'Nachdem'], explanation: '"Während" expresses simultaneous actions ("while").' },
  ],
  44: [
    { en: 'The table is already reserved (state).', prompt: 'Der Tisch ___ schon reserviert.', answer: 'ist', distractors: ['wird', 'hat', 'wurde'], explanation: 'Zustandspassiv (resulting state) uses "sein" + Partizip II.' },
    { en: 'The door is open now.', prompt: 'Die Tür ___ jetzt geöffnet.', answer: 'ist', distractors: ['wird', 'hat', 'bleibt'], explanation: 'State passive uses "ist geöffnet" (the door is in an open state).' },
    { en: 'All cups are washed.', prompt: 'Alle Tassen ___ gespült.', answer: 'sind', distractors: ['werden', 'haben', 'ist'], explanation: 'Plural state passive uses "sind" + Partizip II.' },
  ],
  45: [
    { en: 'The freshly baked cake.', prompt: 'Der frisch ___ Kuchen.', answer: 'gebackene', distractors: ['backende', 'gebacken', 'backen'], explanation: 'Completed passive modifier uses Partizip II + ending: "gebackene".' },
    { en: 'The smiling guest.', prompt: 'Der ___ Gast.', answer: 'lächelnde', distractors: ['gelächelte', 'lächeln', 'lächelt'], explanation: 'Active ongoing modifier uses Partizip I (-end) + ending: "lächelnde".' },
    { en: 'The waiting guests.', prompt: 'Die ___ Gäste.', answer: 'wartenden', distractors: ['gewarteten', 'warten', 'wartend'], explanation: 'Plural after "die" takes Partizip I + "-en": "wartenden".' },
  ],
  46: [
    { en: 'The paper writes that the venue is full.', prompt: 'Die Zeitung schreibt, das Lokal ___ voll.', answer: 'sei', distractors: ['ist', 'war', 'bin'], explanation: 'Konjunktiv I reported speech of "sein" is "sei".' },
    { en: 'He said he had no time.', prompt: 'Er sagte, er ___ keine Zeit.', answer: 'habe', distractors: ['hat', 'hatte', 'sei'], explanation: 'Konjunktiv I reported speech of "haben" is "habe".' },
    { en: 'The chef explained he could help.', prompt: 'Der Koch erklärte, er ___ helfen.', answer: 'könne', distractors: ['kann', 'konnte', 'sei'], explanation: 'Konjunktiv I of "können" is "könne".' },
  ],
  47: [
    { en: 'The guest whose bag is lying here.', prompt: 'Der Gast, ___ Tasche hier liegt.', answer: 'dessen', distractors: ['deren', 'der', 'dem'], explanation: 'Genitive relative pronoun for masculine/neuter ("whose") is "dessen".' },
    { en: 'The waitress whose shift starts now.', prompt: 'Die Kellnerin, ___ Schicht jetzt beginnt.', answer: 'deren', distractors: ['dessen', 'die', 'der'], explanation: 'Genitive relative pronoun for feminine/plural ("whose") is "deren".' },
    { en: 'Everything that we serve is fresh.', prompt: 'Alles, ___ wir servieren, ist frisch.', answer: 'was', distractors: ['das', 'welches', 'wer'], explanation: 'After "alles / etwas / nichts", use relative pronoun "was".' },
  ],
  48: [
    { en: 'Cooking brings joy; however, it takes patience.', prompt: 'Das Kochen macht Freude; ___ braucht es Geduld.', answer: 'allerdings', distractors: ['folglich', 'deshalb', 'nämlich'], explanation: '"allerdings" introduces a formal reservation ("however").' },
    { en: 'It rained; consequently, we stayed inside.', prompt: 'Es regnete; ___ blieben wir drinnen.', answer: 'folglich', distractors: ['hingegen', 'allerdings', 'obwohl'], explanation: '"folglich" expresses a formal consequence ("consequently").' },
    { en: 'Reading in the morning is relaxing (nominalized verb).', prompt: '___ Lesen am Morgen ist entspannend.', answer: 'Das', distractors: ['Der', 'Die', 'Ein'], explanation: 'Nominalized infinitive verbs are always neuter ("das Lesen").' },
  ],
};
