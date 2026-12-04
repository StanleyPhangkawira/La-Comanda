import { LevelConfig, StepDefinition, WorldConfig } from '../../types/game';
import { WORLDS } from '../../data/curriculum/worlds';

export const JA_WORLDS: WorldConfig[] = WORLDS.map((w) => ({ ...w }));

export const JA_STEPS: StepDefinition[] = [
  { stepNumber: 1, sector: 1, sectorName: "World 1: Terracotta Morning Café", title: "Topic & Copula (〜は〜です)", shortTag: "は / です", summary: "Introduce items and statements politely with は (wa) and です (desu).", grammarRule: "A は B です = A is B. は marks the topic (pronounced 'wa').", examples: [{"es": "これはコーヒーです。", "en": "This is coffee."}, {"es": "みずです。", "en": "It is water."}] },
  { stepNumber: 2, sector: 1, sectorName: "World 1: Terracotta Morning Café", title: "Pointing Words (これ / それ / あれ)", shortTag: "これ / それ / あれ", summary: "Point to items near me (これ), near you (それ), or over there (あれ).", grammarRule: "これ (this), それ (that near you), あれ (that over there).", examples: [{"es": "これをください。", "en": "Please give me this."}, {"es": "それはお茶です。", "en": "That is tea."}] },
  { stepNumber: 3, sector: 1, sectorName: "World 1: Terracotta Morning Café", title: "Possession & Linking (の)", shortTag: "A の B", summary: "Connect two nouns with の ('of' / 's).", grammarRule: "A の B links nouns: 日本のお茶 (Japanese tea), わたしのカップ (my cup).", examples: [{"es": "わたしのコーヒー", "en": "my coffee"}, {"es": "きょうのスープ", "en": "today's soup"}] },
  { stepNumber: 4, sector: 1, sectorName: "World 1: Terracotta Morning Café", title: "Polite Verbs (〜ます / 〜ません)", shortTag: "ます / ません", summary: "Form polite present affirmative (-ます) and negative (-ません).", grammarRule: "飲(の)みます (drink) / 飲(の)みません (don't drink).", examples: [{"es": "コーヒーを飲みます。", "en": "I drink coffee."}, {"es": "さとうを入れません。", "en": "I don't put in sugar."}] },
  { stepNumber: 5, sector: 2, sectorName: "World 2: Patio Andaluz Courtyard", title: "Direct Object Particle (を)", shortTag: "Noun を Verb", summary: "Mark the direct object of an action with を (o).", grammarRule: "Place を right after the object: パンを食べます (eat bread).", examples: [{"es": "パンを食べます。", "en": "I eat bread."}, {"es": "水を飲みます。", "en": "I drink water."}] },
  { stepNumber: 6, sector: 2, sectorName: "World 2: Patio Andaluz Courtyard", title: "Existence (あります / います)", shortTag: "あります / います", summary: "Use あります for things/places and います for people/animals.", grammarRule: "Non-living things -> あります; living beings -> います.", examples: [{"es": "テーブルがあります。", "en": "There is a table."}, {"es": "友だちがいます。", "en": "There is a friend."}] },
  { stepNumber: 7, sector: 2, sectorName: "World 2: Patio Andaluz Courtyard", title: "Time & Location Particles (に / で)", shortTag: "に (time/at) vs. で (action)", summary: "Use に for specific time/destination and で for where an action happens.", grammarRule: "七時に起きます (wake up at 7); カフェで働きます (work at the café).", examples: [{"es": "八時に起きます。", "en": "I wake up at eight."}, {"es": "カフェで食べます。", "en": "I eat at the café."}] },
  { stepNumber: 8, sector: 2, sectorName: "World 2: Patio Andaluz Courtyard", title: "Polite Past Tense (〜ました / 〜ませんでした)", shortTag: "ました / ませんでした", summary: "Talk about completed polite past actions.", grammarRule: "Affirmative: -ました; Negative: -ませんでした.", examples: [{"es": "きのう買いました。", "en": "I bought it yesterday."}, {"es": "食べませんでした。", "en": "I didn't eat."}] },
  { stepNumber: 9, sector: 3, sectorName: "World 3: Madrid Clockwork Brasserie", title: "Frequency & Time Ranges (から / まで)", shortTag: "から〜まで", summary: "Express 'from A to B' for hours, days, and places.", grammarRule: "九時から五時まで = from 9 o'clock to 5 o'clock.", examples: [{"es": "九時から五時までです。", "en": "It is from 9 to 5."}] },
  { stepNumber: 10, sector: 3, sectorName: "World 3: Madrid Clockwork Brasserie", title: "い-Adjectives (Affirmative & Negative)", shortTag: "〜い / 〜くない", summary: "Describe items with い-adjectives and negate them with -くない.", grammarRule: "あつい (hot) -> あつくない (not hot); おいしい -> おいしくない.", examples: [{"es": "おいしいケーキ", "en": "delicious cake"}, {"es": "あつくないです。", "en": "It is not hot."}] },
  { stepNumber: 11, sector: 3, sectorName: "World 3: Madrid Clockwork Brasserie", title: "な-Adjectives (〜な + Noun / 〜じゃない)", shortTag: "〜な / じゃない", summary: "Link な-adjectives to nouns with な and negate with じゃないです.", grammarRule: "しずかなカフェ (a quiet café); しずかじゃないです (not quiet).", examples: [{"es": "しずかな店です。", "en": "It is a quiet shop."}, {"es": "ひまじゃないです。", "en": "I am not free."}] },
  { stepNumber: 12, sector: 3, sectorName: "World 3: Madrid Clockwork Brasserie", title: "Asking Questions (か / いくら / どこ)", shortTag: "か / いくら / どこ", summary: "Turn any statement into a question by adding か at the end.", grammarRule: "いくらですか (How much?); どこですか (Where?).", examples: [{"es": "これはいくらですか。", "en": "How much is this?"}, {"es": "駅はどこですか。", "en": "Where is the station?"}] },
  { stepNumber: 13, sector: 4, sectorName: "World 4: Barcelona Market Velvet", title: "Direction & Transport (へ / で)", shortTag: "へ (toward) / で (by)", summary: "Use へ for direction and で for means of transport.", grammarRule: "電車で行きます (go by train); 東京へ行きます (go to Tokyo).", examples: [{"es": "電車で行きます。", "en": "I go by train."}] },
  { stepNumber: 14, sector: 4, sectorName: "World 4: Barcelona Market Velvet", title: "Wanting Things & Actions (ほしい / 〜たい)", shortTag: "ほしい / 〜たい", summary: "Say what you want (がほしい) or want to do (verb-stem + たい).", grammarRule: "水がほしい (I want water); 行きたいです (I want to go).", examples: [{"es": "コーヒーが飲みたいです。", "en": "I want to drink coffee."}] },
  { stepNumber: 15, sector: 4, sectorName: "World 4: Barcelona Market Velvet", title: "Making Polite Requests (〜てください)", shortTag: "て-form + ください", summary: "Use the verb て-form + ください for polite requests.", grammarRule: "待ってください (please wait); 見てください (please look).", examples: [{"es": "すこし待ってください。", "en": "Please wait a little."}] },
  { stepNumber: 16, sector: 4, sectorName: "World 4: Barcelona Market Velvet", title: "Ongoing Actions & States (〜ている)", shortTag: "〜ています", summary: "Describe actions happening right now or ongoing states.", grammarRule: "Verb て-form + います: 食べています (am eating), 住んでいます (live).", examples: [{"es": "いま働いています。", "en": "I am working right now."}] },
  { stepNumber: 17, sector: 5, sectorName: "World 5: Coastal Cantina Express", title: "Permission & Prohibition (〜てもいい / 〜てはいけない)", shortTag: "てもいい / てはいけない", summary: "Ask permission ('may I') and state rules ('must not').", grammarRule: "座ってもいいですか (May I sit?); 入ってはいけません (Must not enter).", examples: [{"es": "ここに座ってもいいですか。", "en": "May I sit here?"}] },
  { stepNumber: 18, sector: 5, sectorName: "World 5: Coastal Cantina Express", title: "Reasons with から & ので", shortTag: "〜から / 〜ので", summary: "Explain why something happens using から or softer ので.", grammarRule: "あついから水を飲みます (Because it's hot, I drink water).", examples: [{"es": "忙しいので、あとで行きます。", "en": "Since I'm busy, I'll go later."}] },
  { stepNumber: 19, sector: 5, sectorName: "World 5: Coastal Cantina Express", title: "Plain Dictionary & ない-Form", shortTag: "辞書形 / ない形", summary: "Convert polite verbs into plain dictionary and casual negative forms.", grammarRule: "飲む / 飲まない; 食べる / 食べない; する / しない.", examples: [{"es": "今日は飲まない。", "en": "I won't drink today."}] },
  { stepNumber: 20, sector: 5, sectorName: "World 5: Coastal Cantina Express", title: "Plain Past (た-Form) & Experience (〜たことがある)", shortTag: "〜たことがある", summary: "Talk about life experiences ('have done before').", grammarRule: "Verb た-form + ことがあります.", examples: [{"es": "日本へ行ったことがあります。", "en": "I have been to Japan."}] },
  { stepNumber: 21, sector: 6, sectorName: "World 6: Downtown Studio & Tapas", title: "Comparisons (より / のほうが / いちばん)", shortTag: "より / のほうが", summary: "Compare two items or pick the #1 favorite.", grammarRule: "AよりBのほうが〜 (B is more ~ than A); いちばん好き (favorite).", examples: [{"es": "お茶よりコーヒーのほうが好きです。", "en": "I like coffee more than tea."}] },
  { stepNumber: 22, sector: 6, sectorName: "World 6: Downtown Studio & Tapas", title: "Quoting Thoughts & Speech (〜と思う / 〜と言う)", shortTag: "〜と思います", summary: "Share opinions with plain-form + と思います.", grammarRule: "おいしいと思います (I think it's delicious).", examples: [{"es": "この店は人気だと思います。", "en": "I think this shop is popular."}] },
  { stepNumber: 23, sector: 6, sectorName: "World 6: Downtown Studio & Tapas", title: "Giving Advice (〜たほうがいい)", shortTag: "〜たほうがいい", summary: "Recommend doing (た-form) or not doing (ない-form) something.", grammarRule: "早く休んだほうがいいですよ (You should rest early).", examples: [{"es": "早く寝たほうがいいです。", "en": "You should sleep early."}] },
  { stepNumber: 24, sector: 6, sectorName: "World 6: Downtown Studio & Tapas", title: "Trying & Completing (〜てみる / 〜てしまう)", shortTag: "てみる / てしまう", summary: "Express 'try doing' (てみる) or 'completely/regrettably did' (てしまう).", grammarRule: "食べてみます (I'll try eating it); 忘れてしまいました (I accidentally forgot).", examples: [{"es": "新しいケーキを食べてみます。", "en": "I'll try the new cake."}] },
  { stepNumber: 25, sector: 7, sectorName: "World 7: Botanical Invernadero", title: "Simultaneous Actions (〜ながら)", shortTag: "〜ながら", summary: "Describe doing two things at once (Verb-stem + ながら).", grammarRule: "音楽を聞きながら働きます (work while listening to music).", examples: [{"es": "コーヒーを飲みながら読みます。", "en": "I read while drinking coffee."}] },
  { stepNumber: 26, sector: 7, sectorName: "World 7: Botanical Invernadero", title: "Listing Actions (〜たり〜たりする)", shortTag: "〜たり〜たり", summary: "Give non-exhaustive examples of activities.", grammarRule: "Verb た-form + り: 読んだり書いたりします.", examples: [{"es": "休みの日は料理したり散歩したりします。", "en": "On days off I cook, walk, etc."}] },
  { stepNumber: 27, sector: 7, sectorName: "World 7: Botanical Invernadero", title: "Contrast with けど & が", shortTag: "〜けど / 〜が", summary: "Connect contrasting ideas naturally ('but / although').", grammarRule: "高いですが、おいしいです (It's expensive, but delicious).", examples: [{"es": "小さい店ですが、人気です。", "en": "It's a small shop, but popular."}] },
  { stepNumber: 28, sector: 7, sectorName: "World 7: Botanical Invernadero", title: "Potential Form ('Can Do')", shortTag: "〜られる / 〜える", summary: "Say what you can do using potential verbs.", grammarRule: "ru-verbs: -られる; u-verbs: u->e+る (飲める, 話せる); する->できる.", examples: [{"es": "日本語が少し話せます。", "en": "I can speak a little Japanese."}] },
  { stepNumber: 29, sector: 8, sectorName: "World 8: Gran Gala Rooftop Bistro", title: "Obligation ('Must Do': 〜なければならない)", shortTag: "なければならない", summary: "Express necessity and rules ('have to').", grammarRule: "Verb ない-stem + なければなりません.", examples: [{"es": "きょうレポートを出さなければなりません。", "en": "I must submit the report today."}] },
  { stepNumber: 30, sector: 8, sectorName: "World 8: Gran Gala Rooftop Bistro", title: "Volitional Form ('Let's' / 'Plan to')", shortTag: "〜よう / 〜おう", summary: "Make suggestions or express intention (〜ようと思う).", grammarRule: "行こう (let's go); 食べようと思います (I plan to eat).", examples: [{"es": "あした早く起きようと思います。", "en": "I plan to wake up early tomorrow."}] },
  { stepNumber: 31, sector: 8, sectorName: "World 8: Gran Gala Rooftop Bistro", title: "Conditionals with たら (If / When)", shortTag: "〜たら", summary: "Express 'if/when X happens' with た-form + ら.", grammarRule: "時間があったら行きます (If I have time, I'll go).", examples: [{"es": "雨が降ったら、店の中にいます。", "en": "If it rains, we'll stay inside."}] },
  { stepNumber: 32, sector: 8, sectorName: "World 8: Gran Gala Rooftop Bistro", title: "Giving & Receiving (あげる / くれる / もらう)", shortTag: "あげる / くれる / もらう", summary: "Track who gives to whom in Japanese social context.", grammarRule: "あげる (give out), くれる (give to me), もらう (receive).", examples: [{"es": "友だちにプレゼントをもらいました。", "en": "I received a gift from a friend."}] },
  { stepNumber: 33, sector: 9, sectorName: "World 9: Amber Night-Market Plaza", title: "Hearsay & Appearance (〜そうです)", shortTag: "〜そう (looks / heard)", summary: "Distinguish 'looks like' (stem+そう) vs. 'I heard that' (plain+そう).", grammarRule: "おいしそう (looks delicious) vs. おいしいそうです (I heard it's delicious).", examples: [{"es": "このケーキはとてもおいしそうです。", "en": "This cake looks very delicious."}] },
  { stepNumber: 34, sector: 9, sectorName: "World 9: Amber Night-Market Plaza", title: "Purpose with ために & ように", shortTag: "ために / ように", summary: "Express 'in order to' (volitional ために vs. potential/state ように).", grammarRule: "合格するために勉強します; 忘れないようにメモします.", examples: [{"es": "忘れないようにメモします。", "en": "I take notes so I won't forget."}] },
  { stepNumber: 35, sector: 9, sectorName: "World 9: Amber Night-Market Plaza", title: "Noun Modifiers (Relative Clauses)", shortTag: "Plain + Noun", summary: "Place an entire plain-form clause directly before a noun.", grammarRule: "きのう買った本 (the book I bought yesterday).", examples: [{"es": "きのう作ったスープです。", "en": "It is the soup I made yesterday."}] },
  { stepNumber: 36, sector: 9, sectorName: "World 9: Amber Night-Market Plaza", title: "Expectation & Contrast (〜はず / 〜のに)", shortTag: "はず / のに", summary: "Express 'should/expected' (はず) and 'even though' (のに).", grammarRule: "もう着くはずです (Should arrive soon); 高いのに小さい (Small despite being pricey).", examples: [{"es": "予約したのに、席がありません。", "en": "Even though I reserved, there is no seat."}] },
  { stepNumber: 37, sector: 10, sectorName: "World 10: Sierra Timber Chalet", title: "Passive Form (〜られる / 〜に〜られる)", shortTag: "受身形 (Passive)", summary: "Describe actions done to someone or general facts.", grammarRule: "u-verbs: a+れる; ru-verbs: られる. Often marks source/agent with に.", examples: [{"es": "このカフェは地元の人に愛されています。", "en": "This café is loved by locals."}] },
  { stepNumber: 38, sector: 10, sectorName: "World 10: Sierra Timber Chalet", title: "Causative Form (〜させる)", shortTag: "使役形 (Make/Let)", summary: "Express making or letting someone do something.", grammarRule: "u-verbs: a+せる; ru-verbs: させる.", examples: [{"es": "店長はスタッフに新しいメニューを作らせた。", "en": "The manager had the staff create a new menu."}] },
  { stepNumber: 39, sector: 10, sectorName: "World 10: Sierra Timber Chalet", title: "Conditional ば & なら", shortTag: "〜ば / 〜なら", summary: "Use ば for general/hypothetical conditions and なら for contextual 'if'.", grammarRule: "安ければ買います; 日本に行くなら京都がおすすめです.", examples: [{"es": "時間があれば、ぜひ来てください。", "en": "If you have time, please do come."}] },
  { stepNumber: 40, sector: 10, sectorName: "World 10: Sierra Timber Chalet", title: "Respectful & Humble Keigo (敬語)", shortTag: "いらっしゃいます / まいります", summary: "Use polite bistro hospitality expressions for guests vs. staff.", grammarRule: "Guest: いらっしゃる / 召し上がる; Staff: 参る / いただく / 申す.", examples: [{"es": "少々お待ちいただけますか。", "en": "Could you please wait a moment?"}] },
  { stepNumber: 41, sector: 11, sectorName: "World 11: San Sebastián Harbor Terrace", title: "Cause & Basis (〜によって / 〜のおかげで)", shortTag: "によって / おかげで", summary: "Express 'depending on / by means of' (によって) and 'thanks to' (のおかげで).", grammarRule: "季節によってメニューが変わります.", examples: [{"es": "季節によってメニューが変わります。", "en": "The menu changes depending on the season."}] },
  { stepNumber: 42, sector: 11, sectorName: "World 11: San Sebastián Harbor Terrace", title: "Contrast & Concession (〜にもかかわらず / 〜一方で)", shortTag: "にもかかわらず / 一方で", summary: "Contrast formal facts and two sides of an issue.", grammarRule: "雨にもかかわらず、客が多い (Despite the rain, there are many guests).", examples: [{"es": "忙しい一方で、やりがいがあります。", "en": "While busy, it is rewarding."}] },
  { stepNumber: 43, sector: 11, sectorName: "World 11: San Sebastián Harbor Terrace", title: "Tendency & Seeming (〜がち / 〜っぽい / 〜らしい)", shortTag: "がち / らしい", summary: "Express nuanced impressions, tendencies, and typical qualities.", grammarRule: "忘れがち (tend to forget); 春らしい天気 (spring-like weather).", examples: [{"es": "忙しいと昼ごはんを忘れがちです。", "en": "When busy, I tend to forget lunch."}] },
  { stepNumber: 44, sector: 11, sectorName: "World 11: San Sebastián Harbor Terrace", title: "Partial Negation (〜わけではない / 〜とは限らない)", shortTag: "わけではない", summary: "Soften statements ('it doesn't mean that...' / 'not necessarily').", grammarRule: "高いからといっておいしいとは限らない.", examples: [{"es": "甘いものがきらいなわけではありません。", "en": "It's not that I dislike sweets."}] },
  { stepNumber: 45, sector: 12, sectorName: "World 12: Gran Plaza Real Salón", title: "Formal Relation (〜に対して / 〜に関して)", shortTag: "に対して / に関して", summary: "Frame topics ('regarding') and targets/contrast ('toward / whereas').", grammarRule: "予約に関して質問があります (I have a question regarding the reservation).", examples: [{"es": "この計画に関して意見を聞きたいです。", "en": "I want to hear opinions regarding this plan."}] },
  { stepNumber: 46, sector: 12, sectorName: "World 12: Gran Plaza Real Salón", title: "Inevitable & Unavoidable (〜ざるを得ない / 〜わけにはいかない)", shortTag: "わけにはいかない", summary: "Express social/logical impossibility ('cannot afford to').", grammarRule: "約束したので、行かないわけにはいかない.", examples: [{"es": "大切な会議なので休むわけにはいかない。", "en": "It's an important meeting, so I can't miss it."}] },
  { stepNumber: 47, sector: 12, sectorName: "World 12: Gran Plaza Real Salón", title: "Extent & Change (〜につれて / 〜にしたがって)", shortTag: "につれて", summary: "Describe two trends changing together ('as X increases, Y changes').", grammarRule: "時間がたつにつれて、人気が広がった.", examples: [{"es": "経験が増えるにつれて、自信がついた。", "en": "As experience grew, confidence built up."}] },
  { stepNumber: 48, sector: 12, sectorName: "World 12: Gran Plaza Real Salón", title: "N2 Formal Cohesion & Idiomatic Framing", shortTag: "すなわち / したがって / 〜ものだ", summary: "Synthesize essays, reviews, and formal arguments naturally.", grammarRule: "したがって (therefore), すなわち (in other words), にもかかわらず.", examples: [{"es": "したがって、新しい方針を採用します。", "en": "Therefore, we will adopt the new policy."}] },
];

export const JA_LEVELS: LevelConfig[] = [
  {
    "levelNumber": 1,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 01 · Morning Café: Café Drinks, Bakery & Basics",
    "subtitle": "Word Shift: Café Drinks, Bakery & Basics",
    "primaryStep": null,
    "legacySteps": [],
    "vocabFocusShift": 1,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7593
  },
  {
    "levelNumber": 2,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 02 · Morning Café: Café Drinks, Bakery & Basics",
    "subtitle": "Word Shift: Café Drinks, Bakery & Basics",
    "primaryStep": null,
    "legacySteps": [],
    "vocabFocusShift": 2,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7586
  },
  {
    "levelNumber": 3,
    "sector": 1,
    "type": "Grammar",
    "title": "Shift 03 · Topic & Copula (〜は〜です)",
    "subtitle": "Step 1: は / です",
    "primaryStep": 1,
    "legacySteps": [],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7579
  },
  {
    "levelNumber": 4,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 04 · Morning Café: Café Drinks, Bakery & Basics",
    "subtitle": "Word Shift: Café Drinks, Bakery & Basics",
    "primaryStep": null,
    "legacySteps": [
      1
    ],
    "vocabFocusShift": 4,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7572
  },
  {
    "levelNumber": 5,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 05 · Morning Café: Café Drinks, Bakery & Basics",
    "subtitle": "Word Shift: Café Drinks, Bakery & Basics",
    "primaryStep": null,
    "legacySteps": [
      1
    ],
    "vocabFocusShift": 5,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7565
  },
  {
    "levelNumber": 6,
    "sector": 1,
    "type": "Grammar",
    "title": "Shift 06 · Pointing Words (これ / それ / あれ)",
    "subtitle": "Step 2: これ / それ / あれ",
    "primaryStep": 2,
    "legacySteps": [
      1
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7558
  },
  {
    "levelNumber": 7,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 07 · Morning Café: Café Drinks, Bakery & Basics",
    "subtitle": "Word Shift: Café Drinks, Bakery & Basics",
    "primaryStep": null,
    "legacySteps": [
      1,
      2
    ],
    "vocabFocusShift": 7,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7551
  },
  {
    "levelNumber": 8,
    "sector": 1,
    "type": "Review",
    "title": "Shift 08 · Morning Café SRS Review",
    "subtitle": "Spaced Repetition: Café Drinks, Bakery & Basics & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      1,
      2
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7544
  },
  {
    "levelNumber": 9,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 09 · Morning Café: Café Drinks, Bakery & Basics",
    "subtitle": "Word Shift: Café Drinks, Bakery & Basics",
    "primaryStep": null,
    "legacySteps": [
      1,
      2
    ],
    "vocabFocusShift": 9,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7537
  },
  {
    "levelNumber": 10,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 10 · Morning Café: Café Drinks, Bakery & Basics",
    "subtitle": "Word Shift: Café Drinks, Bakery & Basics",
    "primaryStep": null,
    "legacySteps": [
      1,
      2
    ],
    "vocabFocusShift": 10,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7530
  },
  {
    "levelNumber": 11,
    "sector": 1,
    "type": "Grammar",
    "title": "Shift 11 · Possession & Linking (の)",
    "subtitle": "Step 3: A の B",
    "primaryStep": 3,
    "legacySteps": [
      1,
      2
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7523
  },
  {
    "levelNumber": 12,
    "sector": 1,
    "type": "Message",
    "title": "Shift 12 · Morning Café Mini-Note",
    "subtitle": "Multi-Blank Note: Café Drinks, Bakery & Basics",
    "primaryStep": null,
    "legacySteps": [
      1,
      2,
      3
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7516
  },
  {
    "levelNumber": 13,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 13 · Morning Café: Café Drinks, Bakery & Basics",
    "subtitle": "Word Shift: Café Drinks, Bakery & Basics",
    "primaryStep": null,
    "legacySteps": [
      1,
      2,
      3
    ],
    "vocabFocusShift": 13,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7509
  },
  {
    "levelNumber": 14,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 14 · Morning Café: Café Drinks, Bakery & Basics",
    "subtitle": "Word Shift: Café Drinks, Bakery & Basics",
    "primaryStep": null,
    "legacySteps": [
      1,
      2,
      3
    ],
    "vocabFocusShift": 14,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7502
  },
  {
    "levelNumber": 15,
    "sector": 1,
    "type": "Review",
    "title": "Shift 15 · Morning Café SRS Review",
    "subtitle": "Spaced Repetition: Café Drinks, Bakery & Basics & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      1,
      2,
      3
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7495
  },
  {
    "levelNumber": 16,
    "sector": 1,
    "type": "Boss",
    "title": "Shift 16 · Morning Café Mid-Boss",
    "subtitle": "Tour 1 Finale: Café Drinks, Bakery & Basics",
    "primaryStep": null,
    "legacySteps": [
      1,
      2,
      3
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 7488
  },
  {
    "levelNumber": 17,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 17 · Courtyard Home: Family, People & Home",
    "subtitle": "Word Shift: Family, People & Home",
    "primaryStep": null,
    "legacySteps": [
      1,
      2,
      3
    ],
    "vocabFocusShift": 17,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7481
  },
  {
    "levelNumber": 18,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 18 · Courtyard Home: Family, People & Home",
    "subtitle": "Word Shift: Family, People & Home",
    "primaryStep": null,
    "legacySteps": [
      1,
      2,
      3
    ],
    "vocabFocusShift": 18,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7474
  },
  {
    "levelNumber": 19,
    "sector": 2,
    "type": "Grammar",
    "title": "Shift 19 · Polite Verbs (〜ます / 〜ません)",
    "subtitle": "Step 4: ます / ません",
    "primaryStep": 4,
    "legacySteps": [
      1,
      2,
      3
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7467
  },
  {
    "levelNumber": 20,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 20 · Courtyard Home: Family, People & Home",
    "subtitle": "Word Shift: Family, People & Home",
    "primaryStep": null,
    "legacySteps": [
      1,
      2,
      3,
      4
    ],
    "vocabFocusShift": 20,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7460
  },
  {
    "levelNumber": 21,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 21 · Courtyard Home: Family, People & Home",
    "subtitle": "Word Shift: Family, People & Home",
    "primaryStep": null,
    "legacySteps": [
      1,
      2,
      3,
      4
    ],
    "vocabFocusShift": 21,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7453
  },
  {
    "levelNumber": 22,
    "sector": 2,
    "type": "Grammar",
    "title": "Shift 22 · Direct Object Particle (を)",
    "subtitle": "Step 5: Noun を Verb",
    "primaryStep": 5,
    "legacySteps": [
      1,
      2,
      3,
      4
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7446
  },
  {
    "levelNumber": 23,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 23 · Courtyard Home: Family, People & Home",
    "subtitle": "Word Shift: Family, People & Home",
    "primaryStep": null,
    "legacySteps": [
      2,
      3,
      4,
      5
    ],
    "vocabFocusShift": 23,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7439
  },
  {
    "levelNumber": 24,
    "sector": 2,
    "type": "Review",
    "title": "Shift 24 · Courtyard Home SRS Review",
    "subtitle": "Spaced Repetition: Family, People & Home & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      2,
      3,
      4,
      5
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7432
  },
  {
    "levelNumber": 25,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 25 · Courtyard Home: Family, People & Home",
    "subtitle": "Word Shift: Family, People & Home",
    "primaryStep": null,
    "legacySteps": [
      2,
      3,
      4,
      5
    ],
    "vocabFocusShift": 25,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7425
  },
  {
    "levelNumber": 26,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 26 · Courtyard Home: Family, People & Home",
    "subtitle": "Word Shift: Family, People & Home",
    "primaryStep": null,
    "legacySteps": [
      2,
      3,
      4,
      5
    ],
    "vocabFocusShift": 26,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7418
  },
  {
    "levelNumber": 27,
    "sector": 2,
    "type": "Grammar",
    "title": "Shift 27 · Existence (あります / います)",
    "subtitle": "Step 6: あります / います",
    "primaryStep": 6,
    "legacySteps": [
      2,
      3,
      4,
      5
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7411
  },
  {
    "levelNumber": 28,
    "sector": 2,
    "type": "Message",
    "title": "Shift 28 · Courtyard Home Mini-Note",
    "subtitle": "Multi-Blank Note: Family, People & Home",
    "primaryStep": null,
    "legacySteps": [
      3,
      4,
      5,
      6
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7404
  },
  {
    "levelNumber": 29,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 29 · Courtyard Home: Family, People & Home",
    "subtitle": "Word Shift: Family, People & Home",
    "primaryStep": null,
    "legacySteps": [
      3,
      4,
      5,
      6
    ],
    "vocabFocusShift": 29,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7397
  },
  {
    "levelNumber": 30,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 30 · Courtyard Home: Family, People & Home",
    "subtitle": "Word Shift: Family, People & Home",
    "primaryStep": null,
    "legacySteps": [
      3,
      4,
      5,
      6
    ],
    "vocabFocusShift": 30,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7390
  },
  {
    "levelNumber": 31,
    "sector": 2,
    "type": "Review",
    "title": "Shift 31 · Courtyard Home SRS Review",
    "subtitle": "Spaced Repetition: Family, People & Home & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      3,
      4,
      5,
      6
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7383
  },
  {
    "levelNumber": 32,
    "sector": 2,
    "type": "Boss",
    "title": "Shift 32 · Courtyard Home Mid-Boss",
    "subtitle": "Tour 1 Finale: Family, People & Home",
    "primaryStep": null,
    "legacySteps": [
      3,
      4,
      5,
      6
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 7376
  },
  {
    "levelNumber": 33,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 33 · Clockwork Brasserie: Daily Routine, Clocks & Habits",
    "subtitle": "Word Shift: Daily Routine, Clocks & Habits",
    "primaryStep": null,
    "legacySteps": [
      3,
      4,
      5,
      6
    ],
    "vocabFocusShift": 33,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7369
  },
  {
    "levelNumber": 34,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 34 · Clockwork Brasserie: Daily Routine, Clocks & Habits",
    "subtitle": "Word Shift: Daily Routine, Clocks & Habits",
    "primaryStep": null,
    "legacySteps": [
      3,
      4,
      5,
      6
    ],
    "vocabFocusShift": 34,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7362
  },
  {
    "levelNumber": 35,
    "sector": 3,
    "type": "Grammar",
    "title": "Shift 35 · Time & Location Particles (に / で)",
    "subtitle": "Step 7: に (time/at) vs. で (action)",
    "primaryStep": 7,
    "legacySteps": [
      3,
      4,
      5,
      6
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7355
  },
  {
    "levelNumber": 36,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 36 · Clockwork Brasserie: Daily Routine, Clocks & Habits",
    "subtitle": "Word Shift: Daily Routine, Clocks & Habits",
    "primaryStep": null,
    "legacySteps": [
      4,
      5,
      6,
      7
    ],
    "vocabFocusShift": 36,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7348
  },
  {
    "levelNumber": 37,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 37 · Clockwork Brasserie: Daily Routine, Clocks & Habits",
    "subtitle": "Word Shift: Daily Routine, Clocks & Habits",
    "primaryStep": null,
    "legacySteps": [
      4,
      5,
      6,
      7
    ],
    "vocabFocusShift": 37,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7341
  },
  {
    "levelNumber": 38,
    "sector": 3,
    "type": "Grammar",
    "title": "Shift 38 · Polite Past Tense (〜ました / 〜ませんでした)",
    "subtitle": "Step 8: ました / ませんでした",
    "primaryStep": 8,
    "legacySteps": [
      4,
      5,
      6,
      7
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7334
  },
  {
    "levelNumber": 39,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 39 · Clockwork Brasserie: Daily Routine, Clocks & Habits",
    "subtitle": "Word Shift: Daily Routine, Clocks & Habits",
    "primaryStep": null,
    "legacySteps": [
      5,
      6,
      7,
      8
    ],
    "vocabFocusShift": 39,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7327
  },
  {
    "levelNumber": 40,
    "sector": 3,
    "type": "Review",
    "title": "Shift 40 · Clockwork Brasserie SRS Review",
    "subtitle": "Spaced Repetition: Daily Routine, Clocks & Habits & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      5,
      6,
      7,
      8
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7320
  },
  {
    "levelNumber": 41,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 41 · Clockwork Brasserie: Daily Routine, Clocks & Habits",
    "subtitle": "Word Shift: Daily Routine, Clocks & Habits",
    "primaryStep": null,
    "legacySteps": [
      5,
      6,
      7,
      8
    ],
    "vocabFocusShift": 41,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7313
  },
  {
    "levelNumber": 42,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 42 · Clockwork Brasserie: Daily Routine, Clocks & Habits",
    "subtitle": "Word Shift: Daily Routine, Clocks & Habits",
    "primaryStep": null,
    "legacySteps": [
      5,
      6,
      7,
      8
    ],
    "vocabFocusShift": 42,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7306
  },
  {
    "levelNumber": 43,
    "sector": 3,
    "type": "Grammar",
    "title": "Shift 43 · Frequency & Time Ranges (から / まで)",
    "subtitle": "Step 9: から〜まで",
    "primaryStep": 9,
    "legacySteps": [
      5,
      6,
      7,
      8
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7299
  },
  {
    "levelNumber": 44,
    "sector": 3,
    "type": "Message",
    "title": "Shift 44 · Clockwork Brasserie Mini-Note",
    "subtitle": "Multi-Blank Note: Daily Routine, Clocks & Habits",
    "primaryStep": null,
    "legacySteps": [
      6,
      7,
      8,
      9
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7292
  },
  {
    "levelNumber": 45,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 45 · Clockwork Brasserie: Daily Routine, Clocks & Habits",
    "subtitle": "Word Shift: Daily Routine, Clocks & Habits",
    "primaryStep": null,
    "legacySteps": [
      6,
      7,
      8,
      9
    ],
    "vocabFocusShift": 45,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7285
  },
  {
    "levelNumber": 46,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 46 · Clockwork Brasserie: Daily Routine, Clocks & Habits",
    "subtitle": "Word Shift: Daily Routine, Clocks & Habits",
    "primaryStep": null,
    "legacySteps": [
      6,
      7,
      8,
      9
    ],
    "vocabFocusShift": 46,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7278
  },
  {
    "levelNumber": 47,
    "sector": 3,
    "type": "Review",
    "title": "Shift 47 · Clockwork Brasserie SRS Review",
    "subtitle": "Spaced Repetition: Daily Routine, Clocks & Habits & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      6,
      7,
      8,
      9
    ],
    "vocabFocusShift": null,
    "targetOrders": 6,
    "baseSpawnIntervalMs": 7271
  },
  {
    "levelNumber": 48,
    "sector": 3,
    "type": "Boss",
    "title": "Shift 48 · Clockwork Brasserie Mid-Boss",
    "subtitle": "Tour 1 Finale: Daily Routine, Clocks & Habits",
    "primaryStep": null,
    "legacySteps": [
      6,
      7,
      8,
      9
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 7264
  },
  {
    "levelNumber": 49,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 49 · Market Velvet: Market, Money & Clothes",
    "subtitle": "Word Shift: Market, Money & Clothes",
    "primaryStep": null,
    "legacySteps": [
      6,
      7,
      8,
      9
    ],
    "vocabFocusShift": 49,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7257
  },
  {
    "levelNumber": 50,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 50 · Market Velvet: Market, Money & Clothes",
    "subtitle": "Word Shift: Market, Money & Clothes",
    "primaryStep": null,
    "legacySteps": [
      6,
      7,
      8,
      9
    ],
    "vocabFocusShift": 50,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7250
  },
  {
    "levelNumber": 51,
    "sector": 4,
    "type": "Grammar",
    "title": "Shift 51 · い-Adjectives (Affirmative & Negative)",
    "subtitle": "Step 10: 〜い / 〜くない",
    "primaryStep": 10,
    "legacySteps": [
      6,
      7,
      8,
      9
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7243
  },
  {
    "levelNumber": 52,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 52 · Market Velvet: Market, Money & Clothes",
    "subtitle": "Word Shift: Market, Money & Clothes",
    "primaryStep": null,
    "legacySteps": [
      7,
      8,
      9,
      10
    ],
    "vocabFocusShift": 52,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7236
  },
  {
    "levelNumber": 53,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 53 · Market Velvet: Market, Money & Clothes",
    "subtitle": "Word Shift: Market, Money & Clothes",
    "primaryStep": null,
    "legacySteps": [
      7,
      8,
      9,
      10
    ],
    "vocabFocusShift": 53,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7229
  },
  {
    "levelNumber": 54,
    "sector": 4,
    "type": "Grammar",
    "title": "Shift 54 · な-Adjectives (〜な + Noun / 〜じゃない)",
    "subtitle": "Step 11: 〜な / じゃない",
    "primaryStep": 11,
    "legacySteps": [
      7,
      8,
      9,
      10
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7222
  },
  {
    "levelNumber": 55,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 55 · Market Velvet: Market, Money & Clothes",
    "subtitle": "Word Shift: Market, Money & Clothes",
    "primaryStep": null,
    "legacySteps": [
      8,
      9,
      10,
      11
    ],
    "vocabFocusShift": 55,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7215
  },
  {
    "levelNumber": 56,
    "sector": 4,
    "type": "Review",
    "title": "Shift 56 · Market Velvet SRS Review",
    "subtitle": "Spaced Repetition: Market, Money & Clothes & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      8,
      9,
      10,
      11
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7208
  },
  {
    "levelNumber": 57,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 57 · Market Velvet: Market, Money & Clothes",
    "subtitle": "Word Shift: Market, Money & Clothes",
    "primaryStep": null,
    "legacySteps": [
      8,
      9,
      10,
      11
    ],
    "vocabFocusShift": 57,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7201
  },
  {
    "levelNumber": 58,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 58 · Market Velvet: Market, Money & Clothes",
    "subtitle": "Word Shift: Market, Money & Clothes",
    "primaryStep": null,
    "legacySteps": [
      8,
      9,
      10,
      11
    ],
    "vocabFocusShift": 58,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7194
  },
  {
    "levelNumber": 59,
    "sector": 4,
    "type": "Grammar",
    "title": "Shift 59 · Asking Questions (か / いくら / どこ)",
    "subtitle": "Step 12: か / いくら / どこ",
    "primaryStep": 12,
    "legacySteps": [
      8,
      9,
      10,
      11
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7187
  },
  {
    "levelNumber": 60,
    "sector": 4,
    "type": "Message",
    "title": "Shift 60 · Market Velvet Mini-Note",
    "subtitle": "Multi-Blank Note: Market, Money & Clothes",
    "primaryStep": null,
    "legacySteps": [
      9,
      10,
      11,
      12
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7180
  },
  {
    "levelNumber": 61,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 61 · Market Velvet: Market, Money & Clothes",
    "subtitle": "Word Shift: Market, Money & Clothes",
    "primaryStep": null,
    "legacySteps": [
      9,
      10,
      11,
      12
    ],
    "vocabFocusShift": 61,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7173
  },
  {
    "levelNumber": 62,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 62 · Market Velvet: Market, Money & Clothes",
    "subtitle": "Word Shift: Market, Money & Clothes",
    "primaryStep": null,
    "legacySteps": [
      9,
      10,
      11,
      12
    ],
    "vocabFocusShift": 62,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7166
  },
  {
    "levelNumber": 63,
    "sector": 4,
    "type": "Review",
    "title": "Shift 63 · Market Velvet SRS Review",
    "subtitle": "Spaced Repetition: Market, Money & Clothes & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      9,
      10,
      11,
      12
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7159
  },
  {
    "levelNumber": 64,
    "sector": 4,
    "type": "Boss",
    "title": "Shift 64 · Market Velvet Mid-Boss",
    "subtitle": "Tour 1 Finale: Market, Money & Clothes",
    "primaryStep": null,
    "legacySteps": [
      9,
      10,
      11,
      12
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 7152
  },
  {
    "levelNumber": 65,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 65 · Coastal Cantina: Transit, Travel & Weather",
    "subtitle": "Word Shift: Transit, Travel & Weather",
    "primaryStep": null,
    "legacySteps": [
      9,
      10,
      11,
      12
    ],
    "vocabFocusShift": 65,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7145
  },
  {
    "levelNumber": 66,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 66 · Coastal Cantina: Transit, Travel & Weather",
    "subtitle": "Word Shift: Transit, Travel & Weather",
    "primaryStep": null,
    "legacySteps": [
      9,
      10,
      11,
      12
    ],
    "vocabFocusShift": 66,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7138
  },
  {
    "levelNumber": 67,
    "sector": 5,
    "type": "Grammar",
    "title": "Shift 67 · Direction & Transport (へ / で)",
    "subtitle": "Step 13: へ (toward) / で (by)",
    "primaryStep": 13,
    "legacySteps": [
      9,
      10,
      11,
      12
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7131
  },
  {
    "levelNumber": 68,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 68 · Coastal Cantina: Transit, Travel & Weather",
    "subtitle": "Word Shift: Transit, Travel & Weather",
    "primaryStep": null,
    "legacySteps": [
      10,
      11,
      12,
      13
    ],
    "vocabFocusShift": 68,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7124
  },
  {
    "levelNumber": 69,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 69 · Coastal Cantina: Transit, Travel & Weather",
    "subtitle": "Word Shift: Transit, Travel & Weather",
    "primaryStep": null,
    "legacySteps": [
      10,
      11,
      12,
      13
    ],
    "vocabFocusShift": 69,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7117
  },
  {
    "levelNumber": 70,
    "sector": 5,
    "type": "Grammar",
    "title": "Shift 70 · Wanting Things & Actions (ほしい / 〜たい)",
    "subtitle": "Step 14: ほしい / 〜たい",
    "primaryStep": 14,
    "legacySteps": [
      10,
      11,
      12,
      13
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7110
  },
  {
    "levelNumber": 71,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 71 · Coastal Cantina: Transit, Travel & Weather",
    "subtitle": "Word Shift: Transit, Travel & Weather",
    "primaryStep": null,
    "legacySteps": [
      11,
      12,
      13,
      14
    ],
    "vocabFocusShift": 71,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7103
  },
  {
    "levelNumber": 72,
    "sector": 5,
    "type": "Review",
    "title": "Shift 72 · Coastal Cantina SRS Review",
    "subtitle": "Spaced Repetition: Transit, Travel & Weather & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      11,
      12,
      13,
      14
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7096
  },
  {
    "levelNumber": 73,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 73 · Coastal Cantina: Transit, Travel & Weather",
    "subtitle": "Word Shift: Transit, Travel & Weather",
    "primaryStep": null,
    "legacySteps": [
      11,
      12,
      13,
      14
    ],
    "vocabFocusShift": 73,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7089
  },
  {
    "levelNumber": 74,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 74 · Coastal Cantina: Transit, Travel & Weather",
    "subtitle": "Word Shift: Transit, Travel & Weather",
    "primaryStep": null,
    "legacySteps": [
      11,
      12,
      13,
      14
    ],
    "vocabFocusShift": 74,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7082
  },
  {
    "levelNumber": 75,
    "sector": 5,
    "type": "Grammar",
    "title": "Shift 75 · Making Polite Requests (〜てください)",
    "subtitle": "Step 15: て-form + ください",
    "primaryStep": 15,
    "legacySteps": [
      11,
      12,
      13,
      14
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7075
  },
  {
    "levelNumber": 76,
    "sector": 5,
    "type": "Message",
    "title": "Shift 76 · Coastal Cantina Mini-Note",
    "subtitle": "Multi-Blank Note: Transit, Travel & Weather",
    "primaryStep": null,
    "legacySteps": [
      12,
      13,
      14,
      15
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7068
  },
  {
    "levelNumber": 77,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 77 · Coastal Cantina: Transit, Travel & Weather",
    "subtitle": "Word Shift: Transit, Travel & Weather",
    "primaryStep": null,
    "legacySteps": [
      12,
      13,
      14,
      15
    ],
    "vocabFocusShift": 77,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7061
  },
  {
    "levelNumber": 78,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 78 · Coastal Cantina: Transit, Travel & Weather",
    "subtitle": "Word Shift: Transit, Travel & Weather",
    "primaryStep": null,
    "legacySteps": [
      12,
      13,
      14,
      15
    ],
    "vocabFocusShift": 78,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7054
  },
  {
    "levelNumber": 79,
    "sector": 5,
    "type": "Review",
    "title": "Shift 79 · Coastal Cantina SRS Review",
    "subtitle": "Spaced Repetition: Transit, Travel & Weather & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      12,
      13,
      14,
      15
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7047
  },
  {
    "levelNumber": 80,
    "sector": 5,
    "type": "Boss",
    "title": "Shift 80 · Coastal Cantina Mid-Boss",
    "subtitle": "Tour 1 Finale: Transit, Travel & Weather",
    "primaryStep": null,
    "legacySteps": [
      12,
      13,
      14,
      15
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 7040
  },
  {
    "levelNumber": 81,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 81 · Downtown Studio: Office, Study & Digital Tools",
    "subtitle": "Word Shift: Office, Study & Digital Tools",
    "primaryStep": null,
    "legacySteps": [
      12,
      13,
      14,
      15
    ],
    "vocabFocusShift": 81,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7033
  },
  {
    "levelNumber": 82,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 82 · Downtown Studio: Office, Study & Digital Tools",
    "subtitle": "Word Shift: Office, Study & Digital Tools",
    "primaryStep": null,
    "legacySteps": [
      12,
      13,
      14,
      15
    ],
    "vocabFocusShift": 82,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7026
  },
  {
    "levelNumber": 83,
    "sector": 6,
    "type": "Grammar",
    "title": "Shift 83 · Ongoing Actions & States (〜ている)",
    "subtitle": "Step 16: 〜ています",
    "primaryStep": 16,
    "legacySteps": [
      12,
      13,
      14,
      15
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7019
  },
  {
    "levelNumber": 84,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 84 · Downtown Studio: Office, Study & Digital Tools",
    "subtitle": "Word Shift: Office, Study & Digital Tools",
    "primaryStep": null,
    "legacySteps": [
      13,
      14,
      15,
      16
    ],
    "vocabFocusShift": 84,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7012
  },
  {
    "levelNumber": 85,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 85 · Downtown Studio: Office, Study & Digital Tools",
    "subtitle": "Word Shift: Office, Study & Digital Tools",
    "primaryStep": null,
    "legacySteps": [
      13,
      14,
      15,
      16
    ],
    "vocabFocusShift": 85,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 7005
  },
  {
    "levelNumber": 86,
    "sector": 6,
    "type": "Grammar",
    "title": "Shift 86 · Permission & Prohibition (〜てもいい / 〜てはいけない)",
    "subtitle": "Step 17: てもいい / てはいけない",
    "primaryStep": 17,
    "legacySteps": [
      13,
      14,
      15,
      16
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 6998
  },
  {
    "levelNumber": 87,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 87 · Downtown Studio: Office, Study & Digital Tools",
    "subtitle": "Word Shift: Office, Study & Digital Tools",
    "primaryStep": null,
    "legacySteps": [
      14,
      15,
      16,
      17
    ],
    "vocabFocusShift": 87,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 6991
  },
  {
    "levelNumber": 88,
    "sector": 6,
    "type": "Review",
    "title": "Shift 88 · Downtown Studio SRS Review",
    "subtitle": "Spaced Repetition: Office, Study & Digital Tools & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      14,
      15,
      16,
      17
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 6984
  },
  {
    "levelNumber": 89,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 89 · Downtown Studio: Office, Study & Digital Tools",
    "subtitle": "Word Shift: Office, Study & Digital Tools",
    "primaryStep": null,
    "legacySteps": [
      14,
      15,
      16,
      17
    ],
    "vocabFocusShift": 89,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 6977
  },
  {
    "levelNumber": 90,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 90 · Downtown Studio: Office, Study & Digital Tools",
    "subtitle": "Word Shift: Office, Study & Digital Tools",
    "primaryStep": null,
    "legacySteps": [
      14,
      15,
      16,
      17
    ],
    "vocabFocusShift": 90,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 6970
  },
  {
    "levelNumber": 91,
    "sector": 6,
    "type": "Grammar",
    "title": "Shift 91 · Reasons with から & ので",
    "subtitle": "Step 18: 〜から / 〜ので",
    "primaryStep": 18,
    "legacySteps": [
      14,
      15,
      16,
      17
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 6963
  },
  {
    "levelNumber": 92,
    "sector": 6,
    "type": "Message",
    "title": "Shift 92 · Downtown Studio Mini-Note",
    "subtitle": "Multi-Blank Note: Office, Study & Digital Tools",
    "primaryStep": null,
    "legacySteps": [
      15,
      16,
      17,
      18
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 6956
  },
  {
    "levelNumber": 93,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 93 · Downtown Studio: Office, Study & Digital Tools",
    "subtitle": "Word Shift: Office, Study & Digital Tools",
    "primaryStep": null,
    "legacySteps": [
      15,
      16,
      17,
      18
    ],
    "vocabFocusShift": 93,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 6949
  },
  {
    "levelNumber": 94,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 94 · Downtown Studio: Office, Study & Digital Tools",
    "subtitle": "Word Shift: Office, Study & Digital Tools",
    "primaryStep": null,
    "legacySteps": [
      15,
      16,
      17,
      18
    ],
    "vocabFocusShift": 94,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 6942
  },
  {
    "levelNumber": 95,
    "sector": 6,
    "type": "Review",
    "title": "Shift 95 · Downtown Studio SRS Review",
    "subtitle": "Spaced Repetition: Office, Study & Digital Tools & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      15,
      16,
      17,
      18
    ],
    "vocabFocusShift": null,
    "targetOrders": 7,
    "baseSpawnIntervalMs": 6935
  },
  {
    "levelNumber": 96,
    "sector": 6,
    "type": "Boss",
    "title": "Shift 96 · Downtown Studio Mid-Boss",
    "subtitle": "Tour 1 Finale: Office, Study & Digital Tools",
    "primaryStep": null,
    "legacySteps": [
      15,
      16,
      17,
      18
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6928
  },
  {
    "levelNumber": 97,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 97 · Invernadero: Health, Wellness & Hobbies",
    "subtitle": "Word Shift: Health, Wellness & Hobbies",
    "primaryStep": null,
    "legacySteps": [
      15,
      16,
      17,
      18
    ],
    "vocabFocusShift": 97,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6921
  },
  {
    "levelNumber": 98,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 98 · Invernadero: Health, Wellness & Hobbies",
    "subtitle": "Word Shift: Health, Wellness & Hobbies",
    "primaryStep": null,
    "legacySteps": [
      15,
      16,
      17,
      18
    ],
    "vocabFocusShift": 98,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6914
  },
  {
    "levelNumber": 99,
    "sector": 7,
    "type": "Grammar",
    "title": "Shift 99 · Plain Dictionary & ない-Form",
    "subtitle": "Step 19: 辞書形 / ない形",
    "primaryStep": 19,
    "legacySteps": [
      15,
      16,
      17,
      18
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6907
  },
  {
    "levelNumber": 100,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 100 · Invernadero: Health, Wellness & Hobbies",
    "subtitle": "Word Shift: Health, Wellness & Hobbies",
    "primaryStep": null,
    "legacySteps": [
      16,
      17,
      18,
      19
    ],
    "vocabFocusShift": 100,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6900
  },
  {
    "levelNumber": 101,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 101 · Invernadero: Health, Wellness & Hobbies",
    "subtitle": "Word Shift: Health, Wellness & Hobbies",
    "primaryStep": null,
    "legacySteps": [
      16,
      17,
      18,
      19
    ],
    "vocabFocusShift": 101,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6893
  },
  {
    "levelNumber": 102,
    "sector": 7,
    "type": "Grammar",
    "title": "Shift 102 · Plain Past (た-Form) & Experience (〜たことがある)",
    "subtitle": "Step 20: 〜たことがある",
    "primaryStep": 20,
    "legacySteps": [
      16,
      17,
      18,
      19
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6886
  },
  {
    "levelNumber": 103,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 103 · Invernadero: Health, Wellness & Hobbies",
    "subtitle": "Word Shift: Health, Wellness & Hobbies",
    "primaryStep": null,
    "legacySteps": [
      17,
      18,
      19,
      20
    ],
    "vocabFocusShift": 103,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6879
  },
  {
    "levelNumber": 104,
    "sector": 7,
    "type": "Review",
    "title": "Shift 104 · Invernadero SRS Review",
    "subtitle": "Spaced Repetition: Health, Wellness & Hobbies & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      17,
      18,
      19,
      20
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6872
  },
  {
    "levelNumber": 105,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 105 · Invernadero: Health, Wellness & Hobbies",
    "subtitle": "Word Shift: Health, Wellness & Hobbies",
    "primaryStep": null,
    "legacySteps": [
      17,
      18,
      19,
      20
    ],
    "vocabFocusShift": 105,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6865
  },
  {
    "levelNumber": 106,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 106 · Invernadero: Health, Wellness & Hobbies",
    "subtitle": "Word Shift: Health, Wellness & Hobbies",
    "primaryStep": null,
    "legacySteps": [
      17,
      18,
      19,
      20
    ],
    "vocabFocusShift": 106,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6858
  },
  {
    "levelNumber": 107,
    "sector": 7,
    "type": "Grammar",
    "title": "Shift 107 · Comparisons (より / のほうが / いちばん)",
    "subtitle": "Step 21: より / のほうが",
    "primaryStep": 21,
    "legacySteps": [
      17,
      18,
      19,
      20
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6851
  },
  {
    "levelNumber": 108,
    "sector": 7,
    "type": "Message",
    "title": "Shift 108 · Invernadero Mini-Note",
    "subtitle": "Multi-Blank Note: Health, Wellness & Hobbies",
    "primaryStep": null,
    "legacySteps": [
      18,
      19,
      20,
      21
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6844
  },
  {
    "levelNumber": 109,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 109 · Invernadero: Health, Wellness & Hobbies",
    "subtitle": "Word Shift: Health, Wellness & Hobbies",
    "primaryStep": null,
    "legacySteps": [
      18,
      19,
      20,
      21
    ],
    "vocabFocusShift": 109,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6837
  },
  {
    "levelNumber": 110,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 110 · Invernadero: Health, Wellness & Hobbies",
    "subtitle": "Word Shift: Health, Wellness & Hobbies",
    "primaryStep": null,
    "legacySteps": [
      18,
      19,
      20,
      21
    ],
    "vocabFocusShift": 110,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6830
  },
  {
    "levelNumber": 111,
    "sector": 7,
    "type": "Review",
    "title": "Shift 111 · Invernadero SRS Review",
    "subtitle": "Spaced Repetition: Health, Wellness & Hobbies & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      18,
      19,
      20,
      21
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6823
  },
  {
    "levelNumber": 112,
    "sector": 7,
    "type": "Boss",
    "title": "Shift 112 · Invernadero Mid-Boss",
    "subtitle": "Tour 1 Finale: Health, Wellness & Hobbies",
    "primaryStep": null,
    "legacySteps": [
      18,
      19,
      20,
      21
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6816
  },
  {
    "levelNumber": 113,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 113 · Rooftop Gala: Celebrations & Feelings",
    "subtitle": "Word Shift: Celebrations & Feelings",
    "primaryStep": null,
    "legacySteps": [
      18,
      19,
      20,
      21
    ],
    "vocabFocusShift": 113,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6809
  },
  {
    "levelNumber": 114,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 114 · Rooftop Gala: Celebrations & Feelings",
    "subtitle": "Word Shift: Celebrations & Feelings",
    "primaryStep": null,
    "legacySteps": [
      18,
      19,
      20,
      21
    ],
    "vocabFocusShift": 114,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6802
  },
  {
    "levelNumber": 115,
    "sector": 8,
    "type": "Grammar",
    "title": "Shift 115 · Quoting Thoughts & Speech (〜と思う / 〜と言う)",
    "subtitle": "Step 22: 〜と思います",
    "primaryStep": 22,
    "legacySteps": [
      18,
      19,
      20,
      21
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6795
  },
  {
    "levelNumber": 116,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 116 · Rooftop Gala: Celebrations & Feelings",
    "subtitle": "Word Shift: Celebrations & Feelings",
    "primaryStep": null,
    "legacySteps": [
      19,
      20,
      21,
      22
    ],
    "vocabFocusShift": 116,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6788
  },
  {
    "levelNumber": 117,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 117 · Rooftop Gala: Celebrations & Feelings",
    "subtitle": "Word Shift: Celebrations & Feelings",
    "primaryStep": null,
    "legacySteps": [
      19,
      20,
      21,
      22
    ],
    "vocabFocusShift": 117,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6781
  },
  {
    "levelNumber": 118,
    "sector": 8,
    "type": "Grammar",
    "title": "Shift 118 · Giving Advice (〜たほうがいい)",
    "subtitle": "Step 23: 〜たほうがいい",
    "primaryStep": 23,
    "legacySteps": [
      19,
      20,
      21,
      22
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6774
  },
  {
    "levelNumber": 119,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 119 · Rooftop Gala: Celebrations & Feelings",
    "subtitle": "Word Shift: Celebrations & Feelings",
    "primaryStep": null,
    "legacySteps": [
      20,
      21,
      22,
      23
    ],
    "vocabFocusShift": 119,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6767
  },
  {
    "levelNumber": 120,
    "sector": 8,
    "type": "Review",
    "title": "Shift 120 · Rooftop Gala SRS Review",
    "subtitle": "Spaced Repetition: Celebrations & Feelings & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      20,
      21,
      22,
      23
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6760
  },
  {
    "levelNumber": 121,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 121 · Rooftop Gala: Celebrations & Feelings",
    "subtitle": "Word Shift: Celebrations & Feelings",
    "primaryStep": null,
    "legacySteps": [
      20,
      21,
      22,
      23
    ],
    "vocabFocusShift": 121,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6753
  },
  {
    "levelNumber": 122,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 122 · Rooftop Gala: Celebrations & Feelings",
    "subtitle": "Word Shift: Celebrations & Feelings",
    "primaryStep": null,
    "legacySteps": [
      20,
      21,
      22,
      23
    ],
    "vocabFocusShift": 122,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6746
  },
  {
    "levelNumber": 123,
    "sector": 8,
    "type": "Grammar",
    "title": "Shift 123 · Trying & Completing (〜てみる / 〜てしまう)",
    "subtitle": "Step 24: てみる / てしまう",
    "primaryStep": 24,
    "legacySteps": [
      20,
      21,
      22,
      23
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6739
  },
  {
    "levelNumber": 124,
    "sector": 8,
    "type": "Message",
    "title": "Shift 124 · Rooftop Gala Mini-Note",
    "subtitle": "Multi-Blank Note: Celebrations & Feelings",
    "primaryStep": null,
    "legacySteps": [
      21,
      22,
      23,
      24
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6732
  },
  {
    "levelNumber": 125,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 125 · Rooftop Gala: Celebrations & Feelings",
    "subtitle": "Word Shift: Celebrations & Feelings",
    "primaryStep": null,
    "legacySteps": [
      21,
      22,
      23,
      24
    ],
    "vocabFocusShift": 125,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6725
  },
  {
    "levelNumber": 126,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 126 · Rooftop Gala: Celebrations & Feelings",
    "subtitle": "Word Shift: Celebrations & Feelings",
    "primaryStep": null,
    "legacySteps": [
      21,
      22,
      23,
      24
    ],
    "vocabFocusShift": 126,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6718
  },
  {
    "levelNumber": 127,
    "sector": 8,
    "type": "Review",
    "title": "Shift 127 · Rooftop Gala SRS Review",
    "subtitle": "Spaced Repetition: Celebrations & Feelings & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      21,
      22,
      23,
      24
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6711
  },
  {
    "levelNumber": 128,
    "sector": 8,
    "type": "Boss",
    "title": "Shift 128 · Rooftop Gala Mid-Boss",
    "subtitle": "Tour 1 Finale: Celebrations & Feelings",
    "primaryStep": null,
    "legacySteps": [
      21,
      22,
      23,
      24
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6704
  },
  {
    "levelNumber": 129,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 129 · Night-Market Plaza: Local Stories & Civic Life",
    "subtitle": "Word Shift: Local Stories & Civic Life",
    "primaryStep": null,
    "legacySteps": [
      21,
      22,
      23,
      24
    ],
    "vocabFocusShift": 129,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6697
  },
  {
    "levelNumber": 130,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 130 · Night-Market Plaza: Local Stories & Civic Life",
    "subtitle": "Word Shift: Local Stories & Civic Life",
    "primaryStep": null,
    "legacySteps": [
      21,
      22,
      23,
      24
    ],
    "vocabFocusShift": 130,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6690
  },
  {
    "levelNumber": 131,
    "sector": 9,
    "type": "Grammar",
    "title": "Shift 131 · Simultaneous Actions (〜ながら)",
    "subtitle": "Step 25: 〜ながら",
    "primaryStep": 25,
    "legacySteps": [
      21,
      22,
      23,
      24
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6683
  },
  {
    "levelNumber": 132,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 132 · Night-Market Plaza: Local Stories & Civic Life",
    "subtitle": "Word Shift: Local Stories & Civic Life",
    "primaryStep": null,
    "legacySteps": [
      22,
      23,
      24,
      25
    ],
    "vocabFocusShift": 132,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6676
  },
  {
    "levelNumber": 133,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 133 · Night-Market Plaza: Local Stories & Civic Life",
    "subtitle": "Word Shift: Local Stories & Civic Life",
    "primaryStep": null,
    "legacySteps": [
      22,
      23,
      24,
      25
    ],
    "vocabFocusShift": 133,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6669
  },
  {
    "levelNumber": 134,
    "sector": 9,
    "type": "Grammar",
    "title": "Shift 134 · Listing Actions (〜たり〜たりする)",
    "subtitle": "Step 26: 〜たり〜たり",
    "primaryStep": 26,
    "legacySteps": [
      22,
      23,
      24,
      25
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6662
  },
  {
    "levelNumber": 135,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 135 · Night-Market Plaza: Local Stories & Civic Life",
    "subtitle": "Word Shift: Local Stories & Civic Life",
    "primaryStep": null,
    "legacySteps": [
      23,
      24,
      25,
      26
    ],
    "vocabFocusShift": 135,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6655
  },
  {
    "levelNumber": 136,
    "sector": 9,
    "type": "Review",
    "title": "Shift 136 · Night-Market Plaza SRS Review",
    "subtitle": "Spaced Repetition: Local Stories & Civic Life & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      23,
      24,
      25,
      26
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6648
  },
  {
    "levelNumber": 137,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 137 · Night-Market Plaza: Local Stories & Civic Life",
    "subtitle": "Word Shift: Local Stories & Civic Life",
    "primaryStep": null,
    "legacySteps": [
      23,
      24,
      25,
      26
    ],
    "vocabFocusShift": 137,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6641
  },
  {
    "levelNumber": 138,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 138 · Night-Market Plaza: Local Stories & Civic Life",
    "subtitle": "Word Shift: Local Stories & Civic Life",
    "primaryStep": null,
    "legacySteps": [
      23,
      24,
      25,
      26
    ],
    "vocabFocusShift": 138,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6634
  },
  {
    "levelNumber": 139,
    "sector": 9,
    "type": "Grammar",
    "title": "Shift 139 · Contrast with けど & が",
    "subtitle": "Step 27: 〜けど / 〜が",
    "primaryStep": 27,
    "legacySteps": [
      23,
      24,
      25,
      26
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6627
  },
  {
    "levelNumber": 140,
    "sector": 9,
    "type": "Message",
    "title": "Shift 140 · Night-Market Plaza Mini-Note",
    "subtitle": "Multi-Blank Note: Local Stories & Civic Life",
    "primaryStep": null,
    "legacySteps": [
      24,
      25,
      26,
      27
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6620
  },
  {
    "levelNumber": 141,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 141 · Night-Market Plaza: Local Stories & Civic Life",
    "subtitle": "Word Shift: Local Stories & Civic Life",
    "primaryStep": null,
    "legacySteps": [
      24,
      25,
      26,
      27
    ],
    "vocabFocusShift": 141,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6613
  },
  {
    "levelNumber": 142,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 142 · Night-Market Plaza: Local Stories & Civic Life",
    "subtitle": "Word Shift: Local Stories & Civic Life",
    "primaryStep": null,
    "legacySteps": [
      24,
      25,
      26,
      27
    ],
    "vocabFocusShift": 142,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6606
  },
  {
    "levelNumber": 143,
    "sector": 9,
    "type": "Review",
    "title": "Shift 143 · Night-Market Plaza SRS Review",
    "subtitle": "Spaced Repetition: Local Stories & Civic Life & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      24,
      25,
      26,
      27
    ],
    "vocabFocusShift": null,
    "targetOrders": 8,
    "baseSpawnIntervalMs": 6599
  },
  {
    "levelNumber": 144,
    "sector": 9,
    "type": "Boss",
    "title": "Shift 144 · Night-Market Plaza Mid-Boss",
    "subtitle": "Tour 1 Finale: Local Stories & Civic Life",
    "primaryStep": null,
    "legacySteps": [
      24,
      25,
      26,
      27
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6592
  },
  {
    "levelNumber": 145,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 145 · Sierra Chalet: Logic, Inquiry & Science",
    "subtitle": "Word Shift: Logic, Inquiry & Science",
    "primaryStep": null,
    "legacySteps": [
      24,
      25,
      26,
      27
    ],
    "vocabFocusShift": 145,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6585
  },
  {
    "levelNumber": 146,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 146 · Sierra Chalet: Logic, Inquiry & Science",
    "subtitle": "Word Shift: Logic, Inquiry & Science",
    "primaryStep": null,
    "legacySteps": [
      24,
      25,
      26,
      27
    ],
    "vocabFocusShift": 146,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6578
  },
  {
    "levelNumber": 147,
    "sector": 10,
    "type": "Grammar",
    "title": "Shift 147 · Potential Form ('Can Do')",
    "subtitle": "Step 28: 〜られる / 〜える",
    "primaryStep": 28,
    "legacySteps": [
      24,
      25,
      26,
      27
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6571
  },
  {
    "levelNumber": 148,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 148 · Sierra Chalet: Logic, Inquiry & Science",
    "subtitle": "Word Shift: Logic, Inquiry & Science",
    "primaryStep": null,
    "legacySteps": [
      25,
      26,
      27,
      28
    ],
    "vocabFocusShift": 148,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6564
  },
  {
    "levelNumber": 149,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 149 · Sierra Chalet: Logic, Inquiry & Science",
    "subtitle": "Word Shift: Logic, Inquiry & Science",
    "primaryStep": null,
    "legacySteps": [
      25,
      26,
      27,
      28
    ],
    "vocabFocusShift": 149,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6557
  },
  {
    "levelNumber": 150,
    "sector": 10,
    "type": "Grammar",
    "title": "Shift 150 · Obligation ('Must Do': 〜なければならない)",
    "subtitle": "Step 29: なければならない",
    "primaryStep": 29,
    "legacySteps": [
      25,
      26,
      27,
      28
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6550
  },
  {
    "levelNumber": 151,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 151 · Sierra Chalet: Logic, Inquiry & Science",
    "subtitle": "Word Shift: Logic, Inquiry & Science",
    "primaryStep": null,
    "legacySteps": [
      26,
      27,
      28,
      29
    ],
    "vocabFocusShift": 151,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6543
  },
  {
    "levelNumber": 152,
    "sector": 10,
    "type": "Review",
    "title": "Shift 152 · Sierra Chalet SRS Review",
    "subtitle": "Spaced Repetition: Logic, Inquiry & Science & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      26,
      27,
      28,
      29
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6536
  },
  {
    "levelNumber": 153,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 153 · Sierra Chalet: Logic, Inquiry & Science",
    "subtitle": "Word Shift: Logic, Inquiry & Science",
    "primaryStep": null,
    "legacySteps": [
      26,
      27,
      28,
      29
    ],
    "vocabFocusShift": 153,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6529
  },
  {
    "levelNumber": 154,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 154 · Sierra Chalet: Logic, Inquiry & Science",
    "subtitle": "Word Shift: Logic, Inquiry & Science",
    "primaryStep": null,
    "legacySteps": [
      26,
      27,
      28,
      29
    ],
    "vocabFocusShift": 154,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6522
  },
  {
    "levelNumber": 155,
    "sector": 10,
    "type": "Grammar",
    "title": "Shift 155 · Volitional Form ('Let's' / 'Plan to')",
    "subtitle": "Step 30: 〜よう / 〜おう",
    "primaryStep": 30,
    "legacySteps": [
      26,
      27,
      28,
      29
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6515
  },
  {
    "levelNumber": 156,
    "sector": 10,
    "type": "Message",
    "title": "Shift 156 · Sierra Chalet Mini-Note",
    "subtitle": "Multi-Blank Note: Logic, Inquiry & Science",
    "primaryStep": null,
    "legacySteps": [
      27,
      28,
      29,
      30
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6508
  },
  {
    "levelNumber": 157,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 157 · Sierra Chalet: Logic, Inquiry & Science",
    "subtitle": "Word Shift: Logic, Inquiry & Science",
    "primaryStep": null,
    "legacySteps": [
      27,
      28,
      29,
      30
    ],
    "vocabFocusShift": 157,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6501
  },
  {
    "levelNumber": 158,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 158 · Sierra Chalet: Logic, Inquiry & Science",
    "subtitle": "Word Shift: Logic, Inquiry & Science",
    "primaryStep": null,
    "legacySteps": [
      27,
      28,
      29,
      30
    ],
    "vocabFocusShift": 158,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6494
  },
  {
    "levelNumber": 159,
    "sector": 10,
    "type": "Review",
    "title": "Shift 159 · Sierra Chalet SRS Review",
    "subtitle": "Spaced Repetition: Logic, Inquiry & Science & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      27,
      28,
      29,
      30
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6487
  },
  {
    "levelNumber": 160,
    "sector": 10,
    "type": "Boss",
    "title": "Shift 160 · Sierra Chalet Mid-Boss",
    "subtitle": "Tour 1 Finale: Logic, Inquiry & Science",
    "primaryStep": null,
    "legacySteps": [
      27,
      28,
      29,
      30
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 6480
  },
  {
    "levelNumber": 161,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 161 · Harbor Terrace: Music, Film & Arts",
    "subtitle": "Word Shift: Music, Film & Arts",
    "primaryStep": null,
    "legacySteps": [
      27,
      28,
      29,
      30
    ],
    "vocabFocusShift": 161,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6473
  },
  {
    "levelNumber": 162,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 162 · Harbor Terrace: Music, Film & Arts",
    "subtitle": "Word Shift: Music, Film & Arts",
    "primaryStep": null,
    "legacySteps": [
      27,
      28,
      29,
      30
    ],
    "vocabFocusShift": 162,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6466
  },
  {
    "levelNumber": 163,
    "sector": 11,
    "type": "Grammar",
    "title": "Shift 163 · Conditionals with たら (If / When)",
    "subtitle": "Step 31: 〜たら",
    "primaryStep": 31,
    "legacySteps": [
      27,
      28,
      29,
      30
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6459
  },
  {
    "levelNumber": 164,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 164 · Harbor Terrace: Music, Film & Arts",
    "subtitle": "Word Shift: Music, Film & Arts",
    "primaryStep": null,
    "legacySteps": [
      28,
      29,
      30,
      31
    ],
    "vocabFocusShift": 164,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6452
  },
  {
    "levelNumber": 165,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 165 · Harbor Terrace: Music, Film & Arts",
    "subtitle": "Word Shift: Music, Film & Arts",
    "primaryStep": null,
    "legacySteps": [
      28,
      29,
      30,
      31
    ],
    "vocabFocusShift": 165,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6445
  },
  {
    "levelNumber": 166,
    "sector": 11,
    "type": "Grammar",
    "title": "Shift 166 · Giving & Receiving (あげる / くれる / もらう)",
    "subtitle": "Step 32: あげる / くれる / もらう",
    "primaryStep": 32,
    "legacySteps": [
      28,
      29,
      30,
      31
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6438
  },
  {
    "levelNumber": 167,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 167 · Harbor Terrace: Music, Film & Arts",
    "subtitle": "Word Shift: Music, Film & Arts",
    "primaryStep": null,
    "legacySteps": [
      29,
      30,
      31,
      32
    ],
    "vocabFocusShift": 167,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6431
  },
  {
    "levelNumber": 168,
    "sector": 11,
    "type": "Review",
    "title": "Shift 168 · Harbor Terrace SRS Review",
    "subtitle": "Spaced Repetition: Music, Film & Arts & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      29,
      30,
      31,
      32
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6424
  },
  {
    "levelNumber": 169,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 169 · Harbor Terrace: Music, Film & Arts",
    "subtitle": "Word Shift: Music, Film & Arts",
    "primaryStep": null,
    "legacySteps": [
      29,
      30,
      31,
      32
    ],
    "vocabFocusShift": 169,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6417
  },
  {
    "levelNumber": 170,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 170 · Harbor Terrace: Music, Film & Arts",
    "subtitle": "Word Shift: Music, Film & Arts",
    "primaryStep": null,
    "legacySteps": [
      29,
      30,
      31,
      32
    ],
    "vocabFocusShift": 170,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6410
  },
  {
    "levelNumber": 171,
    "sector": 11,
    "type": "Grammar",
    "title": "Shift 171 · Hearsay & Appearance (〜そうです)",
    "subtitle": "Step 33: 〜そう (looks / heard)",
    "primaryStep": 33,
    "legacySteps": [
      29,
      30,
      31,
      32
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6403
  },
  {
    "levelNumber": 172,
    "sector": 11,
    "type": "Message",
    "title": "Shift 172 · Harbor Terrace Mini-Note",
    "subtitle": "Multi-Blank Note: Music, Film & Arts",
    "primaryStep": null,
    "legacySteps": [
      30,
      31,
      32,
      33
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6396
  },
  {
    "levelNumber": 173,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 173 · Harbor Terrace: Music, Film & Arts",
    "subtitle": "Word Shift: Music, Film & Arts",
    "primaryStep": null,
    "legacySteps": [
      30,
      31,
      32,
      33
    ],
    "vocabFocusShift": 173,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6389
  },
  {
    "levelNumber": 174,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 174 · Harbor Terrace: Music, Film & Arts",
    "subtitle": "Word Shift: Music, Film & Arts",
    "primaryStep": null,
    "legacySteps": [
      30,
      31,
      32,
      33
    ],
    "vocabFocusShift": 174,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6382
  },
  {
    "levelNumber": 175,
    "sector": 11,
    "type": "Review",
    "title": "Shift 175 · Harbor Terrace SRS Review",
    "subtitle": "Spaced Repetition: Music, Film & Arts & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      30,
      31,
      32,
      33
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6375
  },
  {
    "levelNumber": 176,
    "sector": 11,
    "type": "Boss",
    "title": "Shift 176 · Harbor Terrace Mid-Boss",
    "subtitle": "Tour 1 Finale: Music, Film & Arts",
    "primaryStep": null,
    "legacySteps": [
      30,
      31,
      32,
      33
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 6368
  },
  {
    "levelNumber": 177,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 177 · Plaza Real Salón: Opinions & Tour 1 Finale",
    "subtitle": "Word Shift: Opinions & Tour 1 Finale",
    "primaryStep": null,
    "legacySteps": [
      30,
      31,
      32,
      33
    ],
    "vocabFocusShift": 177,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6361
  },
  {
    "levelNumber": 178,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 178 · Plaza Real Salón: Opinions & Tour 1 Finale",
    "subtitle": "Word Shift: Opinions & Tour 1 Finale",
    "primaryStep": null,
    "legacySteps": [
      30,
      31,
      32,
      33
    ],
    "vocabFocusShift": 178,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6354
  },
  {
    "levelNumber": 179,
    "sector": 12,
    "type": "Grammar",
    "title": "Shift 179 · Purpose with ために & ように",
    "subtitle": "Step 34: ために / ように",
    "primaryStep": 34,
    "legacySteps": [
      30,
      31,
      32,
      33
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6347
  },
  {
    "levelNumber": 180,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 180 · Plaza Real Salón: Opinions & Tour 1 Finale",
    "subtitle": "Word Shift: Opinions & Tour 1 Finale",
    "primaryStep": null,
    "legacySteps": [
      31,
      32,
      33,
      34
    ],
    "vocabFocusShift": 180,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6340
  },
  {
    "levelNumber": 181,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 181 · Plaza Real Salón: Opinions & Tour 1 Finale",
    "subtitle": "Word Shift: Opinions & Tour 1 Finale",
    "primaryStep": null,
    "legacySteps": [
      31,
      32,
      33,
      34
    ],
    "vocabFocusShift": 181,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6333
  },
  {
    "levelNumber": 182,
    "sector": 12,
    "type": "Grammar",
    "title": "Shift 182 · Noun Modifiers (Relative Clauses)",
    "subtitle": "Step 35: Plain + Noun",
    "primaryStep": 35,
    "legacySteps": [
      31,
      32,
      33,
      34
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6326
  },
  {
    "levelNumber": 183,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 183 · Plaza Real Salón: Opinions & Tour 1 Finale",
    "subtitle": "Word Shift: Opinions & Tour 1 Finale",
    "primaryStep": null,
    "legacySteps": [
      32,
      33,
      34,
      35
    ],
    "vocabFocusShift": 183,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6319
  },
  {
    "levelNumber": 184,
    "sector": 12,
    "type": "Review",
    "title": "Shift 184 · Plaza Real Salón SRS Review",
    "subtitle": "Spaced Repetition: Opinions & Tour 1 Finale & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      32,
      33,
      34,
      35
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6312
  },
  {
    "levelNumber": 185,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 185 · Plaza Real Salón: Opinions & Tour 1 Finale",
    "subtitle": "Word Shift: Opinions & Tour 1 Finale",
    "primaryStep": null,
    "legacySteps": [
      32,
      33,
      34,
      35
    ],
    "vocabFocusShift": 185,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6305
  },
  {
    "levelNumber": 186,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 186 · Plaza Real Salón: Opinions & Tour 1 Finale",
    "subtitle": "Word Shift: Opinions & Tour 1 Finale",
    "primaryStep": null,
    "legacySteps": [
      32,
      33,
      34,
      35
    ],
    "vocabFocusShift": 186,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6298
  },
  {
    "levelNumber": 187,
    "sector": 12,
    "type": "Grammar",
    "title": "Shift 187 · Expectation & Contrast (〜はず / 〜のに)",
    "subtitle": "Step 36: はず / のに",
    "primaryStep": 36,
    "legacySteps": [
      32,
      33,
      34,
      35
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6291
  },
  {
    "levelNumber": 188,
    "sector": 12,
    "type": "Message",
    "title": "Shift 188 · Plaza Real Salón Mini-Note",
    "subtitle": "Multi-Blank Note: Opinions & Tour 1 Finale",
    "primaryStep": null,
    "legacySteps": [
      33,
      34,
      35,
      36
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6284
  },
  {
    "levelNumber": 189,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 189 · Plaza Real Salón: Opinions & Tour 1 Finale",
    "subtitle": "Word Shift: Opinions & Tour 1 Finale",
    "primaryStep": null,
    "legacySteps": [
      33,
      34,
      35,
      36
    ],
    "vocabFocusShift": 189,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6277
  },
  {
    "levelNumber": 190,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 190 · Plaza Real Salón: Opinions & Tour 1 Finale",
    "subtitle": "Word Shift: Opinions & Tour 1 Finale",
    "primaryStep": null,
    "legacySteps": [
      33,
      34,
      35,
      36
    ],
    "vocabFocusShift": 190,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6270
  },
  {
    "levelNumber": 191,
    "sector": 12,
    "type": "Review",
    "title": "Shift 191 · Plaza Real Salón SRS Review",
    "subtitle": "Spaced Repetition: Opinions & Tour 1 Finale & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      33,
      34,
      35,
      36
    ],
    "vocabFocusShift": null,
    "targetOrders": 9,
    "baseSpawnIntervalMs": 6263
  },
  {
    "levelNumber": 192,
    "sector": 12,
    "type": "Boss",
    "title": "Shift 192 · Plaza Real Salón Mid-Boss",
    "subtitle": "Tour 1 Finale: Opinions & Tour 1 Finale",
    "primaryStep": null,
    "legacySteps": [
      33,
      34,
      35,
      36
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 6256
  },
  {
    "levelNumber": 193,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 193 · Morning Café: Gourmet Nuance & Dining Fluency",
    "subtitle": "Word Shift: Gourmet Nuance & Dining Fluency",
    "primaryStep": null,
    "legacySteps": [
      33,
      34,
      35,
      36
    ],
    "vocabFocusShift": 193,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6249
  },
  {
    "levelNumber": 194,
    "sector": 1,
    "type": "Grammar",
    "title": "Shift 194 · Passive Form (〜られる / 〜に〜られる)",
    "subtitle": "Step 37: 受身形 (Passive)",
    "primaryStep": 37,
    "legacySteps": [
      33,
      34,
      35,
      36
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6242
  },
  {
    "levelNumber": 195,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 195 · Morning Café: Gourmet Nuance & Dining Fluency",
    "subtitle": "Word Shift: Gourmet Nuance & Dining Fluency",
    "primaryStep": null,
    "legacySteps": [
      34,
      35,
      36,
      37
    ],
    "vocabFocusShift": 195,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6235
  },
  {
    "levelNumber": 196,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 196 · Morning Café: Gourmet Nuance & Dining Fluency",
    "subtitle": "Word Shift: Gourmet Nuance & Dining Fluency",
    "primaryStep": null,
    "legacySteps": [
      34,
      35,
      36,
      37
    ],
    "vocabFocusShift": 196,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6228
  },
  {
    "levelNumber": 197,
    "sector": 1,
    "type": "Grammar",
    "title": "Shift 197 · Passive Form (〜られる / 〜に〜られる)",
    "subtitle": "Step 37: 受身形 (Passive)",
    "primaryStep": 37,
    "legacySteps": [
      33,
      34,
      35,
      36
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6221
  },
  {
    "levelNumber": 198,
    "sector": 1,
    "type": "Message",
    "title": "Shift 198 · Morning Café Mini-Note",
    "subtitle": "Multi-Blank Note: Gourmet Nuance & Dining Fluency",
    "primaryStep": null,
    "legacySteps": [
      34,
      35,
      36,
      37
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6214
  },
  {
    "levelNumber": 199,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 199 · Morning Café: Gourmet Nuance & Dining Fluency",
    "subtitle": "Word Shift: Gourmet Nuance & Dining Fluency",
    "primaryStep": null,
    "legacySteps": [
      34,
      35,
      36,
      37
    ],
    "vocabFocusShift": 199,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6207
  },
  {
    "levelNumber": 200,
    "sector": 1,
    "type": "Review",
    "title": "Shift 200 · Morning Café SRS Review",
    "subtitle": "Spaced Repetition: Gourmet Nuance & Dining Fluency & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      34,
      35,
      36,
      37
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6200
  },
  {
    "levelNumber": 201,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 201 · Morning Café: Gourmet Nuance & Dining Fluency",
    "subtitle": "Word Shift: Gourmet Nuance & Dining Fluency",
    "primaryStep": null,
    "legacySteps": [
      34,
      35,
      36,
      37
    ],
    "vocabFocusShift": 201,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6193
  },
  {
    "levelNumber": 202,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 202 · Morning Café: Gourmet Nuance & Dining Fluency",
    "subtitle": "Word Shift: Gourmet Nuance & Dining Fluency",
    "primaryStep": null,
    "legacySteps": [
      34,
      35,
      36,
      37
    ],
    "vocabFocusShift": 202,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6186
  },
  {
    "levelNumber": 203,
    "sector": 1,
    "type": "Grammar",
    "title": "Shift 203 · Passive Form (〜られる / 〜に〜られる)",
    "subtitle": "Step 37: 受身形 (Passive)",
    "primaryStep": 37,
    "legacySteps": [
      33,
      34,
      35,
      36
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6179
  },
  {
    "levelNumber": 204,
    "sector": 1,
    "type": "Vocab",
    "title": "Shift 204 · Morning Café: Gourmet Nuance & Dining Fluency",
    "subtitle": "Word Shift: Gourmet Nuance & Dining Fluency",
    "primaryStep": null,
    "legacySteps": [
      34,
      35,
      36,
      37
    ],
    "vocabFocusShift": 204,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6172
  },
  {
    "levelNumber": 205,
    "sector": 1,
    "type": "Message",
    "title": "Shift 205 · Morning Café Mini-Note",
    "subtitle": "Multi-Blank Note: Gourmet Nuance & Dining Fluency",
    "primaryStep": null,
    "legacySteps": [
      34,
      35,
      36,
      37
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6165
  },
  {
    "levelNumber": 206,
    "sector": 1,
    "type": "Review",
    "title": "Shift 206 · Morning Café SRS Review",
    "subtitle": "Spaced Repetition: Gourmet Nuance & Dining Fluency & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      34,
      35,
      36,
      37
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6158
  },
  {
    "levelNumber": 207,
    "sector": 1,
    "type": "Rush",
    "title": "Shift 207 · Morning Café Rush Hour",
    "subtitle": "Speed Review: Gourmet Nuance & Dining Fluency",
    "primaryStep": null,
    "legacySteps": [
      34,
      35,
      36,
      37
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 6151
  },
  {
    "levelNumber": 208,
    "sector": 1,
    "type": "Boss",
    "title": "Shift 208 · Morning Café Grand Boss",
    "subtitle": "Tour 2 Finale: Gourmet Nuance & Dining Fluency",
    "primaryStep": null,
    "legacySteps": [
      34,
      35,
      36,
      37
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 6144
  },
  {
    "levelNumber": 209,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 209 · Courtyard Home: Heritage, Roots & Community",
    "subtitle": "Word Shift: Heritage, Roots & Community",
    "primaryStep": null,
    "legacySteps": [
      34,
      35,
      36,
      37
    ],
    "vocabFocusShift": 209,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6137
  },
  {
    "levelNumber": 210,
    "sector": 2,
    "type": "Grammar",
    "title": "Shift 210 · Causative Form (〜させる)",
    "subtitle": "Step 38: 使役形 (Make/Let)",
    "primaryStep": 38,
    "legacySteps": [
      34,
      35,
      36,
      37
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6130
  },
  {
    "levelNumber": 211,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 211 · Courtyard Home: Heritage, Roots & Community",
    "subtitle": "Word Shift: Heritage, Roots & Community",
    "primaryStep": null,
    "legacySteps": [
      35,
      36,
      37,
      38
    ],
    "vocabFocusShift": 211,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6123
  },
  {
    "levelNumber": 212,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 212 · Courtyard Home: Heritage, Roots & Community",
    "subtitle": "Word Shift: Heritage, Roots & Community",
    "primaryStep": null,
    "legacySteps": [
      35,
      36,
      37,
      38
    ],
    "vocabFocusShift": 212,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6116
  },
  {
    "levelNumber": 213,
    "sector": 2,
    "type": "Grammar",
    "title": "Shift 213 · Passive Form (〜られる / 〜に〜られる)",
    "subtitle": "Step 37: 受身形 (Passive)",
    "primaryStep": 37,
    "legacySteps": [
      34,
      35,
      36,
      38
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6109
  },
  {
    "levelNumber": 214,
    "sector": 2,
    "type": "Message",
    "title": "Shift 214 · Courtyard Home Mini-Note",
    "subtitle": "Multi-Blank Note: Heritage, Roots & Community",
    "primaryStep": null,
    "legacySteps": [
      35,
      36,
      37,
      38
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6102
  },
  {
    "levelNumber": 215,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 215 · Courtyard Home: Heritage, Roots & Community",
    "subtitle": "Word Shift: Heritage, Roots & Community",
    "primaryStep": null,
    "legacySteps": [
      35,
      36,
      37,
      38
    ],
    "vocabFocusShift": 215,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6095
  },
  {
    "levelNumber": 216,
    "sector": 2,
    "type": "Review",
    "title": "Shift 216 · Courtyard Home SRS Review",
    "subtitle": "Spaced Repetition: Heritage, Roots & Community & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      35,
      36,
      37,
      38
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6088
  },
  {
    "levelNumber": 217,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 217 · Courtyard Home: Heritage, Roots & Community",
    "subtitle": "Word Shift: Heritage, Roots & Community",
    "primaryStep": null,
    "legacySteps": [
      35,
      36,
      37,
      38
    ],
    "vocabFocusShift": 217,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6081
  },
  {
    "levelNumber": 218,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 218 · Courtyard Home: Heritage, Roots & Community",
    "subtitle": "Word Shift: Heritage, Roots & Community",
    "primaryStep": null,
    "legacySteps": [
      35,
      36,
      37,
      38
    ],
    "vocabFocusShift": 218,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6074
  },
  {
    "levelNumber": 219,
    "sector": 2,
    "type": "Grammar",
    "title": "Shift 219 · Causative Form (〜させる)",
    "subtitle": "Step 38: 使役形 (Make/Let)",
    "primaryStep": 38,
    "legacySteps": [
      34,
      35,
      36,
      37
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6067
  },
  {
    "levelNumber": 220,
    "sector": 2,
    "type": "Vocab",
    "title": "Shift 220 · Courtyard Home: Heritage, Roots & Community",
    "subtitle": "Word Shift: Heritage, Roots & Community",
    "primaryStep": null,
    "legacySteps": [
      35,
      36,
      37,
      38
    ],
    "vocabFocusShift": 220,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6060
  },
  {
    "levelNumber": 221,
    "sector": 2,
    "type": "Message",
    "title": "Shift 221 · Courtyard Home Mini-Note",
    "subtitle": "Multi-Blank Note: Heritage, Roots & Community",
    "primaryStep": null,
    "legacySteps": [
      35,
      36,
      37,
      38
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6053
  },
  {
    "levelNumber": 222,
    "sector": 2,
    "type": "Review",
    "title": "Shift 222 · Courtyard Home SRS Review",
    "subtitle": "Spaced Repetition: Heritage, Roots & Community & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      35,
      36,
      37,
      38
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6046
  },
  {
    "levelNumber": 223,
    "sector": 2,
    "type": "Rush",
    "title": "Shift 223 · Courtyard Home Rush Hour",
    "subtitle": "Speed Review: Heritage, Roots & Community",
    "primaryStep": null,
    "legacySteps": [
      35,
      36,
      37,
      38
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 6039
  },
  {
    "levelNumber": 224,
    "sector": 2,
    "type": "Boss",
    "title": "Shift 224 · Courtyard Home Grand Boss",
    "subtitle": "Tour 2 Finale: Heritage, Roots & Community",
    "primaryStep": null,
    "legacySteps": [
      35,
      36,
      37,
      38
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 6032
  },
  {
    "levelNumber": 225,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 225 · Clockwork Brasserie: Productivity, Deadlines & Eras",
    "subtitle": "Word Shift: Productivity, Deadlines & Eras",
    "primaryStep": null,
    "legacySteps": [
      35,
      36,
      37,
      38
    ],
    "vocabFocusShift": 225,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6025
  },
  {
    "levelNumber": 226,
    "sector": 3,
    "type": "Grammar",
    "title": "Shift 226 · Conditional ば & なら",
    "subtitle": "Step 39: 〜ば / 〜なら",
    "primaryStep": 39,
    "legacySteps": [
      35,
      36,
      37,
      38
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6018
  },
  {
    "levelNumber": 227,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 227 · Clockwork Brasserie: Productivity, Deadlines & Eras",
    "subtitle": "Word Shift: Productivity, Deadlines & Eras",
    "primaryStep": null,
    "legacySteps": [
      36,
      37,
      38,
      39
    ],
    "vocabFocusShift": 227,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6011
  },
  {
    "levelNumber": 228,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 228 · Clockwork Brasserie: Productivity, Deadlines & Eras",
    "subtitle": "Word Shift: Productivity, Deadlines & Eras",
    "primaryStep": null,
    "legacySteps": [
      36,
      37,
      38,
      39
    ],
    "vocabFocusShift": 228,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 6004
  },
  {
    "levelNumber": 229,
    "sector": 3,
    "type": "Grammar",
    "title": "Shift 229 · Causative Form (〜させる)",
    "subtitle": "Step 38: 使役形 (Make/Let)",
    "primaryStep": 38,
    "legacySteps": [
      35,
      36,
      37,
      39
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 5997
  },
  {
    "levelNumber": 230,
    "sector": 3,
    "type": "Message",
    "title": "Shift 230 · Clockwork Brasserie Mini-Note",
    "subtitle": "Multi-Blank Note: Productivity, Deadlines & Eras",
    "primaryStep": null,
    "legacySteps": [
      36,
      37,
      38,
      39
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 5990
  },
  {
    "levelNumber": 231,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 231 · Clockwork Brasserie: Productivity, Deadlines & Eras",
    "subtitle": "Word Shift: Productivity, Deadlines & Eras",
    "primaryStep": null,
    "legacySteps": [
      36,
      37,
      38,
      39
    ],
    "vocabFocusShift": 231,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 5983
  },
  {
    "levelNumber": 232,
    "sector": 3,
    "type": "Review",
    "title": "Shift 232 · Clockwork Brasserie SRS Review",
    "subtitle": "Spaced Repetition: Productivity, Deadlines & Eras & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      36,
      37,
      38,
      39
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 5976
  },
  {
    "levelNumber": 233,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 233 · Clockwork Brasserie: Productivity, Deadlines & Eras",
    "subtitle": "Word Shift: Productivity, Deadlines & Eras",
    "primaryStep": null,
    "legacySteps": [
      36,
      37,
      38,
      39
    ],
    "vocabFocusShift": 233,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 5969
  },
  {
    "levelNumber": 234,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 234 · Clockwork Brasserie: Productivity, Deadlines & Eras",
    "subtitle": "Word Shift: Productivity, Deadlines & Eras",
    "primaryStep": null,
    "legacySteps": [
      36,
      37,
      38,
      39
    ],
    "vocabFocusShift": 234,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 5962
  },
  {
    "levelNumber": 235,
    "sector": 3,
    "type": "Grammar",
    "title": "Shift 235 · Conditional ば & なら",
    "subtitle": "Step 39: 〜ば / 〜なら",
    "primaryStep": 39,
    "legacySteps": [
      35,
      36,
      37,
      38
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 5955
  },
  {
    "levelNumber": 236,
    "sector": 3,
    "type": "Vocab",
    "title": "Shift 236 · Clockwork Brasserie: Productivity, Deadlines & Eras",
    "subtitle": "Word Shift: Productivity, Deadlines & Eras",
    "primaryStep": null,
    "legacySteps": [
      36,
      37,
      38,
      39
    ],
    "vocabFocusShift": 236,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 5948
  },
  {
    "levelNumber": 237,
    "sector": 3,
    "type": "Message",
    "title": "Shift 237 · Clockwork Brasserie Mini-Note",
    "subtitle": "Multi-Blank Note: Productivity, Deadlines & Eras",
    "primaryStep": null,
    "legacySteps": [
      36,
      37,
      38,
      39
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 5941
  },
  {
    "levelNumber": 238,
    "sector": 3,
    "type": "Review",
    "title": "Shift 238 · Clockwork Brasserie SRS Review",
    "subtitle": "Spaced Repetition: Productivity, Deadlines & Eras & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      36,
      37,
      38,
      39
    ],
    "vocabFocusShift": null,
    "targetOrders": 10,
    "baseSpawnIntervalMs": 5934
  },
  {
    "levelNumber": 239,
    "sector": 3,
    "type": "Rush",
    "title": "Shift 239 · Clockwork Brasserie Rush Hour",
    "subtitle": "Speed Review: Productivity, Deadlines & Eras",
    "primaryStep": null,
    "legacySteps": [
      36,
      37,
      38,
      39
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5927
  },
  {
    "levelNumber": 240,
    "sector": 3,
    "type": "Boss",
    "title": "Shift 240 · Clockwork Brasserie Grand Boss",
    "subtitle": "Tour 2 Finale: Productivity, Deadlines & Eras",
    "primaryStep": null,
    "legacySteps": [
      36,
      37,
      38,
      39
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5920
  },
  {
    "levelNumber": 241,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 241 · Market Velvet: Personal Finance, Budgets & Trade",
    "subtitle": "Word Shift: Personal Finance, Budgets & Trade",
    "primaryStep": null,
    "legacySteps": [
      36,
      37,
      38,
      39
    ],
    "vocabFocusShift": 241,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5913
  },
  {
    "levelNumber": 242,
    "sector": 4,
    "type": "Grammar",
    "title": "Shift 242 · Respectful & Humble Keigo (敬語)",
    "subtitle": "Step 40: いらっしゃいます / まいります",
    "primaryStep": 40,
    "legacySteps": [
      36,
      37,
      38,
      39
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5906
  },
  {
    "levelNumber": 243,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 243 · Market Velvet: Personal Finance, Budgets & Trade",
    "subtitle": "Word Shift: Personal Finance, Budgets & Trade",
    "primaryStep": null,
    "legacySteps": [
      37,
      38,
      39,
      40
    ],
    "vocabFocusShift": 243,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5899
  },
  {
    "levelNumber": 244,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 244 · Market Velvet: Personal Finance, Budgets & Trade",
    "subtitle": "Word Shift: Personal Finance, Budgets & Trade",
    "primaryStep": null,
    "legacySteps": [
      37,
      38,
      39,
      40
    ],
    "vocabFocusShift": 244,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5892
  },
  {
    "levelNumber": 245,
    "sector": 4,
    "type": "Grammar",
    "title": "Shift 245 · Conditional ば & なら",
    "subtitle": "Step 39: 〜ば / 〜なら",
    "primaryStep": 39,
    "legacySteps": [
      36,
      37,
      38,
      40
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5885
  },
  {
    "levelNumber": 246,
    "sector": 4,
    "type": "Message",
    "title": "Shift 246 · Market Velvet Mini-Note",
    "subtitle": "Multi-Blank Note: Personal Finance, Budgets & Trade",
    "primaryStep": null,
    "legacySteps": [
      37,
      38,
      39,
      40
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5878
  },
  {
    "levelNumber": 247,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 247 · Market Velvet: Personal Finance, Budgets & Trade",
    "subtitle": "Word Shift: Personal Finance, Budgets & Trade",
    "primaryStep": null,
    "legacySteps": [
      37,
      38,
      39,
      40
    ],
    "vocabFocusShift": 247,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5871
  },
  {
    "levelNumber": 248,
    "sector": 4,
    "type": "Review",
    "title": "Shift 248 · Market Velvet SRS Review",
    "subtitle": "Spaced Repetition: Personal Finance, Budgets & Trade & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      37,
      38,
      39,
      40
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5864
  },
  {
    "levelNumber": 249,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 249 · Market Velvet: Personal Finance, Budgets & Trade",
    "subtitle": "Word Shift: Personal Finance, Budgets & Trade",
    "primaryStep": null,
    "legacySteps": [
      37,
      38,
      39,
      40
    ],
    "vocabFocusShift": 249,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5857
  },
  {
    "levelNumber": 250,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 250 · Market Velvet: Personal Finance, Budgets & Trade",
    "subtitle": "Word Shift: Personal Finance, Budgets & Trade",
    "primaryStep": null,
    "legacySteps": [
      37,
      38,
      39,
      40
    ],
    "vocabFocusShift": 250,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5850
  },
  {
    "levelNumber": 251,
    "sector": 4,
    "type": "Grammar",
    "title": "Shift 251 · Respectful & Humble Keigo (敬語)",
    "subtitle": "Step 40: いらっしゃいます / まいります",
    "primaryStep": 40,
    "legacySteps": [
      36,
      37,
      38,
      39
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5843
  },
  {
    "levelNumber": 252,
    "sector": 4,
    "type": "Vocab",
    "title": "Shift 252 · Market Velvet: Personal Finance, Budgets & Trade",
    "subtitle": "Word Shift: Personal Finance, Budgets & Trade",
    "primaryStep": null,
    "legacySteps": [
      37,
      38,
      39,
      40
    ],
    "vocabFocusShift": 252,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5836
  },
  {
    "levelNumber": 253,
    "sector": 4,
    "type": "Message",
    "title": "Shift 253 · Market Velvet Mini-Note",
    "subtitle": "Multi-Blank Note: Personal Finance, Budgets & Trade",
    "primaryStep": null,
    "legacySteps": [
      37,
      38,
      39,
      40
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5829
  },
  {
    "levelNumber": 254,
    "sector": 4,
    "type": "Review",
    "title": "Shift 254 · Market Velvet SRS Review",
    "subtitle": "Spaced Repetition: Personal Finance, Budgets & Trade & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      37,
      38,
      39,
      40
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5822
  },
  {
    "levelNumber": 255,
    "sector": 4,
    "type": "Rush",
    "title": "Shift 255 · Market Velvet Rush Hour",
    "subtitle": "Speed Review: Personal Finance, Budgets & Trade",
    "primaryStep": null,
    "legacySteps": [
      37,
      38,
      39,
      40
    ],
    "vocabFocusShift": null,
    "targetOrders": 13,
    "baseSpawnIntervalMs": 5815
  },
  {
    "levelNumber": 256,
    "sector": 4,
    "type": "Boss",
    "title": "Shift 256 · Market Velvet Grand Boss",
    "subtitle": "Tour 2 Finale: Personal Finance, Budgets & Trade",
    "primaryStep": null,
    "legacySteps": [
      37,
      38,
      39,
      40
    ],
    "vocabFocusShift": null,
    "targetOrders": 13,
    "baseSpawnIntervalMs": 5808
  },
  {
    "levelNumber": 257,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 257 · Coastal Cantina: Climate, Nature & Borders",
    "subtitle": "Word Shift: Climate, Nature & Borders",
    "primaryStep": null,
    "legacySteps": [
      37,
      38,
      39,
      40
    ],
    "vocabFocusShift": 257,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5801
  },
  {
    "levelNumber": 258,
    "sector": 5,
    "type": "Grammar",
    "title": "Shift 258 · Cause & Basis (〜によって / 〜のおかげで)",
    "subtitle": "Step 41: によって / おかげで",
    "primaryStep": 41,
    "legacySteps": [
      37,
      38,
      39,
      40
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5794
  },
  {
    "levelNumber": 259,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 259 · Coastal Cantina: Climate, Nature & Borders",
    "subtitle": "Word Shift: Climate, Nature & Borders",
    "primaryStep": null,
    "legacySteps": [
      38,
      39,
      40,
      41
    ],
    "vocabFocusShift": 259,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5787
  },
  {
    "levelNumber": 260,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 260 · Coastal Cantina: Climate, Nature & Borders",
    "subtitle": "Word Shift: Climate, Nature & Borders",
    "primaryStep": null,
    "legacySteps": [
      38,
      39,
      40,
      41
    ],
    "vocabFocusShift": 260,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5780
  },
  {
    "levelNumber": 261,
    "sector": 5,
    "type": "Grammar",
    "title": "Shift 261 · Respectful & Humble Keigo (敬語)",
    "subtitle": "Step 40: いらっしゃいます / まいります",
    "primaryStep": 40,
    "legacySteps": [
      37,
      38,
      39,
      41
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5773
  },
  {
    "levelNumber": 262,
    "sector": 5,
    "type": "Message",
    "title": "Shift 262 · Coastal Cantina Mini-Note",
    "subtitle": "Multi-Blank Note: Climate, Nature & Borders",
    "primaryStep": null,
    "legacySteps": [
      38,
      39,
      40,
      41
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5766
  },
  {
    "levelNumber": 263,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 263 · Coastal Cantina: Climate, Nature & Borders",
    "subtitle": "Word Shift: Climate, Nature & Borders",
    "primaryStep": null,
    "legacySteps": [
      38,
      39,
      40,
      41
    ],
    "vocabFocusShift": 263,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5759
  },
  {
    "levelNumber": 264,
    "sector": 5,
    "type": "Review",
    "title": "Shift 264 · Coastal Cantina SRS Review",
    "subtitle": "Spaced Repetition: Climate, Nature & Borders & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      38,
      39,
      40,
      41
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5752
  },
  {
    "levelNumber": 265,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 265 · Coastal Cantina: Climate, Nature & Borders",
    "subtitle": "Word Shift: Climate, Nature & Borders",
    "primaryStep": null,
    "legacySteps": [
      38,
      39,
      40,
      41
    ],
    "vocabFocusShift": 265,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5745
  },
  {
    "levelNumber": 266,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 266 · Coastal Cantina: Climate, Nature & Borders",
    "subtitle": "Word Shift: Climate, Nature & Borders",
    "primaryStep": null,
    "legacySteps": [
      38,
      39,
      40,
      41
    ],
    "vocabFocusShift": 266,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5738
  },
  {
    "levelNumber": 267,
    "sector": 5,
    "type": "Grammar",
    "title": "Shift 267 · Cause & Basis (〜によって / 〜のおかげで)",
    "subtitle": "Step 41: によって / おかげで",
    "primaryStep": 41,
    "legacySteps": [
      37,
      38,
      39,
      40
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5731
  },
  {
    "levelNumber": 268,
    "sector": 5,
    "type": "Vocab",
    "title": "Shift 268 · Coastal Cantina: Climate, Nature & Borders",
    "subtitle": "Word Shift: Climate, Nature & Borders",
    "primaryStep": null,
    "legacySteps": [
      38,
      39,
      40,
      41
    ],
    "vocabFocusShift": 268,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5724
  },
  {
    "levelNumber": 269,
    "sector": 5,
    "type": "Message",
    "title": "Shift 269 · Coastal Cantina Mini-Note",
    "subtitle": "Multi-Blank Note: Climate, Nature & Borders",
    "primaryStep": null,
    "legacySteps": [
      38,
      39,
      40,
      41
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5717
  },
  {
    "levelNumber": 270,
    "sector": 5,
    "type": "Review",
    "title": "Shift 270 · Coastal Cantina SRS Review",
    "subtitle": "Spaced Repetition: Climate, Nature & Borders & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      38,
      39,
      40,
      41
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5710
  },
  {
    "levelNumber": 271,
    "sector": 5,
    "type": "Rush",
    "title": "Shift 271 · Coastal Cantina Rush Hour",
    "subtitle": "Speed Review: Climate, Nature & Borders",
    "primaryStep": null,
    "legacySteps": [
      38,
      39,
      40,
      41
    ],
    "vocabFocusShift": null,
    "targetOrders": 13,
    "baseSpawnIntervalMs": 5703
  },
  {
    "levelNumber": 272,
    "sector": 5,
    "type": "Boss",
    "title": "Shift 272 · Coastal Cantina Grand Boss",
    "subtitle": "Tour 2 Finale: Climate, Nature & Borders",
    "primaryStep": null,
    "legacySteps": [
      38,
      39,
      40,
      41
    ],
    "vocabFocusShift": null,
    "targetOrders": 13,
    "baseSpawnIntervalMs": 5696
  },
  {
    "levelNumber": 273,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 273 · Downtown Studio: Career, Tech & Strategy",
    "subtitle": "Word Shift: Career, Tech & Strategy",
    "primaryStep": null,
    "legacySteps": [
      38,
      39,
      40,
      41
    ],
    "vocabFocusShift": 273,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5689
  },
  {
    "levelNumber": 274,
    "sector": 6,
    "type": "Grammar",
    "title": "Shift 274 · Contrast & Concession (〜にもかかわらず / 〜一方で)",
    "subtitle": "Step 42: にもかかわらず / 一方で",
    "primaryStep": 42,
    "legacySteps": [
      38,
      39,
      40,
      41
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5682
  },
  {
    "levelNumber": 275,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 275 · Downtown Studio: Career, Tech & Strategy",
    "subtitle": "Word Shift: Career, Tech & Strategy",
    "primaryStep": null,
    "legacySteps": [
      39,
      40,
      41,
      42
    ],
    "vocabFocusShift": 275,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5675
  },
  {
    "levelNumber": 276,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 276 · Downtown Studio: Career, Tech & Strategy",
    "subtitle": "Word Shift: Career, Tech & Strategy",
    "primaryStep": null,
    "legacySteps": [
      39,
      40,
      41,
      42
    ],
    "vocabFocusShift": 276,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5668
  },
  {
    "levelNumber": 277,
    "sector": 6,
    "type": "Grammar",
    "title": "Shift 277 · Cause & Basis (〜によって / 〜のおかげで)",
    "subtitle": "Step 41: によって / おかげで",
    "primaryStep": 41,
    "legacySteps": [
      38,
      39,
      40,
      42
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5661
  },
  {
    "levelNumber": 278,
    "sector": 6,
    "type": "Message",
    "title": "Shift 278 · Downtown Studio Mini-Note",
    "subtitle": "Multi-Blank Note: Career, Tech & Strategy",
    "primaryStep": null,
    "legacySteps": [
      39,
      40,
      41,
      42
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5654
  },
  {
    "levelNumber": 279,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 279 · Downtown Studio: Career, Tech & Strategy",
    "subtitle": "Word Shift: Career, Tech & Strategy",
    "primaryStep": null,
    "legacySteps": [
      39,
      40,
      41,
      42
    ],
    "vocabFocusShift": 279,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5647
  },
  {
    "levelNumber": 280,
    "sector": 6,
    "type": "Review",
    "title": "Shift 280 · Downtown Studio SRS Review",
    "subtitle": "Spaced Repetition: Career, Tech & Strategy & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      39,
      40,
      41,
      42
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5640
  },
  {
    "levelNumber": 281,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 281 · Downtown Studio: Career, Tech & Strategy",
    "subtitle": "Word Shift: Career, Tech & Strategy",
    "primaryStep": null,
    "legacySteps": [
      39,
      40,
      41,
      42
    ],
    "vocabFocusShift": 281,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5633
  },
  {
    "levelNumber": 282,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 282 · Downtown Studio: Career, Tech & Strategy",
    "subtitle": "Word Shift: Career, Tech & Strategy",
    "primaryStep": null,
    "legacySteps": [
      39,
      40,
      41,
      42
    ],
    "vocabFocusShift": 282,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5626
  },
  {
    "levelNumber": 283,
    "sector": 6,
    "type": "Grammar",
    "title": "Shift 283 · Contrast & Concession (〜にもかかわらず / 〜一方で)",
    "subtitle": "Step 42: にもかかわらず / 一方で",
    "primaryStep": 42,
    "legacySteps": [
      38,
      39,
      40,
      41
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5619
  },
  {
    "levelNumber": 284,
    "sector": 6,
    "type": "Vocab",
    "title": "Shift 284 · Downtown Studio: Career, Tech & Strategy",
    "subtitle": "Word Shift: Career, Tech & Strategy",
    "primaryStep": null,
    "legacySteps": [
      39,
      40,
      41,
      42
    ],
    "vocabFocusShift": 284,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5612
  },
  {
    "levelNumber": 285,
    "sector": 6,
    "type": "Message",
    "title": "Shift 285 · Downtown Studio Mini-Note",
    "subtitle": "Multi-Blank Note: Career, Tech & Strategy",
    "primaryStep": null,
    "legacySteps": [
      39,
      40,
      41,
      42
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5605
  },
  {
    "levelNumber": 286,
    "sector": 6,
    "type": "Review",
    "title": "Shift 286 · Downtown Studio SRS Review",
    "subtitle": "Spaced Repetition: Career, Tech & Strategy & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      39,
      40,
      41,
      42
    ],
    "vocabFocusShift": null,
    "targetOrders": 11,
    "baseSpawnIntervalMs": 5598
  },
  {
    "levelNumber": 287,
    "sector": 6,
    "type": "Rush",
    "title": "Shift 287 · Downtown Studio Rush Hour",
    "subtitle": "Speed Review: Career, Tech & Strategy",
    "primaryStep": null,
    "legacySteps": [
      39,
      40,
      41,
      42
    ],
    "vocabFocusShift": null,
    "targetOrders": 13,
    "baseSpawnIntervalMs": 5591
  },
  {
    "levelNumber": 288,
    "sector": 6,
    "type": "Boss",
    "title": "Shift 288 · Downtown Studio Grand Boss",
    "subtitle": "Tour 2 Finale: Career, Tech & Strategy",
    "primaryStep": null,
    "legacySteps": [
      39,
      40,
      41,
      42
    ],
    "vocabFocusShift": null,
    "targetOrders": 13,
    "baseSpawnIntervalMs": 5584
  },
  {
    "levelNumber": 289,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 289 · Invernadero: Psychology & Inner Balance",
    "subtitle": "Word Shift: Psychology & Inner Balance",
    "primaryStep": null,
    "legacySteps": [
      39,
      40,
      41,
      42
    ],
    "vocabFocusShift": 289,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5577
  },
  {
    "levelNumber": 290,
    "sector": 7,
    "type": "Grammar",
    "title": "Shift 290 · Tendency & Seeming (〜がち / 〜っぽい / 〜らしい)",
    "subtitle": "Step 43: がち / らしい",
    "primaryStep": 43,
    "legacySteps": [
      39,
      40,
      41,
      42
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5570
  },
  {
    "levelNumber": 291,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 291 · Invernadero: Psychology & Inner Balance",
    "subtitle": "Word Shift: Psychology & Inner Balance",
    "primaryStep": null,
    "legacySteps": [
      40,
      41,
      42,
      43
    ],
    "vocabFocusShift": 291,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5563
  },
  {
    "levelNumber": 292,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 292 · Invernadero: Psychology & Inner Balance",
    "subtitle": "Word Shift: Psychology & Inner Balance",
    "primaryStep": null,
    "legacySteps": [
      40,
      41,
      42,
      43
    ],
    "vocabFocusShift": 292,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5556
  },
  {
    "levelNumber": 293,
    "sector": 7,
    "type": "Grammar",
    "title": "Shift 293 · Contrast & Concession (〜にもかかわらず / 〜一方で)",
    "subtitle": "Step 42: にもかかわらず / 一方で",
    "primaryStep": 42,
    "legacySteps": [
      39,
      40,
      41,
      43
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5549
  },
  {
    "levelNumber": 294,
    "sector": 7,
    "type": "Message",
    "title": "Shift 294 · Invernadero Mini-Note",
    "subtitle": "Multi-Blank Note: Psychology & Inner Balance",
    "primaryStep": null,
    "legacySteps": [
      40,
      41,
      42,
      43
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5542
  },
  {
    "levelNumber": 295,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 295 · Invernadero: Psychology & Inner Balance",
    "subtitle": "Word Shift: Psychology & Inner Balance",
    "primaryStep": null,
    "legacySteps": [
      40,
      41,
      42,
      43
    ],
    "vocabFocusShift": 295,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5535
  },
  {
    "levelNumber": 296,
    "sector": 7,
    "type": "Review",
    "title": "Shift 296 · Invernadero SRS Review",
    "subtitle": "Spaced Repetition: Psychology & Inner Balance & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      40,
      41,
      42,
      43
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5528
  },
  {
    "levelNumber": 297,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 297 · Invernadero: Psychology & Inner Balance",
    "subtitle": "Word Shift: Psychology & Inner Balance",
    "primaryStep": null,
    "legacySteps": [
      40,
      41,
      42,
      43
    ],
    "vocabFocusShift": 297,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5521
  },
  {
    "levelNumber": 298,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 298 · Invernadero: Psychology & Inner Balance",
    "subtitle": "Word Shift: Psychology & Inner Balance",
    "primaryStep": null,
    "legacySteps": [
      40,
      41,
      42,
      43
    ],
    "vocabFocusShift": 298,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5514
  },
  {
    "levelNumber": 299,
    "sector": 7,
    "type": "Grammar",
    "title": "Shift 299 · Tendency & Seeming (〜がち / 〜っぽい / 〜らしい)",
    "subtitle": "Step 43: がち / らしい",
    "primaryStep": 43,
    "legacySteps": [
      39,
      40,
      41,
      42
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5507
  },
  {
    "levelNumber": 300,
    "sector": 7,
    "type": "Vocab",
    "title": "Shift 300 · Invernadero: Psychology & Inner Balance",
    "subtitle": "Word Shift: Psychology & Inner Balance",
    "primaryStep": null,
    "legacySteps": [
      40,
      41,
      42,
      43
    ],
    "vocabFocusShift": 300,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5500
  },
  {
    "levelNumber": 301,
    "sector": 7,
    "type": "Message",
    "title": "Shift 301 · Invernadero Mini-Note",
    "subtitle": "Multi-Blank Note: Psychology & Inner Balance",
    "primaryStep": null,
    "legacySteps": [
      40,
      41,
      42,
      43
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5493
  },
  {
    "levelNumber": 302,
    "sector": 7,
    "type": "Review",
    "title": "Shift 302 · Invernadero SRS Review",
    "subtitle": "Spaced Repetition: Psychology & Inner Balance & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      40,
      41,
      42,
      43
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5486
  },
  {
    "levelNumber": 303,
    "sector": 7,
    "type": "Rush",
    "title": "Shift 303 · Invernadero Rush Hour",
    "subtitle": "Speed Review: Psychology & Inner Balance",
    "primaryStep": null,
    "legacySteps": [
      40,
      41,
      42,
      43
    ],
    "vocabFocusShift": null,
    "targetOrders": 14,
    "baseSpawnIntervalMs": 5479
  },
  {
    "levelNumber": 304,
    "sector": 7,
    "type": "Boss",
    "title": "Shift 304 · Invernadero Grand Boss",
    "subtitle": "Tour 2 Finale: Psychology & Inner Balance",
    "primaryStep": null,
    "legacySteps": [
      40,
      41,
      42,
      43
    ],
    "vocabFocusShift": null,
    "targetOrders": 14,
    "baseSpawnIntervalMs": 5472
  },
  {
    "levelNumber": 305,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 305 · Rooftop Gala: Relationships, Advice & Emotion",
    "subtitle": "Word Shift: Relationships, Advice & Emotion",
    "primaryStep": null,
    "legacySteps": [
      40,
      41,
      42,
      43
    ],
    "vocabFocusShift": 305,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5465
  },
  {
    "levelNumber": 306,
    "sector": 8,
    "type": "Grammar",
    "title": "Shift 306 · Partial Negation (〜わけではない / 〜とは限らない)",
    "subtitle": "Step 44: わけではない",
    "primaryStep": 44,
    "legacySteps": [
      40,
      41,
      42,
      43
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5458
  },
  {
    "levelNumber": 307,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 307 · Rooftop Gala: Relationships, Advice & Emotion",
    "subtitle": "Word Shift: Relationships, Advice & Emotion",
    "primaryStep": null,
    "legacySteps": [
      41,
      42,
      43,
      44
    ],
    "vocabFocusShift": 307,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5451
  },
  {
    "levelNumber": 308,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 308 · Rooftop Gala: Relationships, Advice & Emotion",
    "subtitle": "Word Shift: Relationships, Advice & Emotion",
    "primaryStep": null,
    "legacySteps": [
      41,
      42,
      43,
      44
    ],
    "vocabFocusShift": 308,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5444
  },
  {
    "levelNumber": 309,
    "sector": 8,
    "type": "Grammar",
    "title": "Shift 309 · Tendency & Seeming (〜がち / 〜っぽい / 〜らしい)",
    "subtitle": "Step 43: がち / らしい",
    "primaryStep": 43,
    "legacySteps": [
      40,
      41,
      42,
      44
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5437
  },
  {
    "levelNumber": 310,
    "sector": 8,
    "type": "Message",
    "title": "Shift 310 · Rooftop Gala Mini-Note",
    "subtitle": "Multi-Blank Note: Relationships, Advice & Emotion",
    "primaryStep": null,
    "legacySteps": [
      41,
      42,
      43,
      44
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5430
  },
  {
    "levelNumber": 311,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 311 · Rooftop Gala: Relationships, Advice & Emotion",
    "subtitle": "Word Shift: Relationships, Advice & Emotion",
    "primaryStep": null,
    "legacySteps": [
      41,
      42,
      43,
      44
    ],
    "vocabFocusShift": 311,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5423
  },
  {
    "levelNumber": 312,
    "sector": 8,
    "type": "Review",
    "title": "Shift 312 · Rooftop Gala SRS Review",
    "subtitle": "Spaced Repetition: Relationships, Advice & Emotion & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      41,
      42,
      43,
      44
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5416
  },
  {
    "levelNumber": 313,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 313 · Rooftop Gala: Relationships, Advice & Emotion",
    "subtitle": "Word Shift: Relationships, Advice & Emotion",
    "primaryStep": null,
    "legacySteps": [
      41,
      42,
      43,
      44
    ],
    "vocabFocusShift": 313,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5409
  },
  {
    "levelNumber": 314,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 314 · Rooftop Gala: Relationships, Advice & Emotion",
    "subtitle": "Word Shift: Relationships, Advice & Emotion",
    "primaryStep": null,
    "legacySteps": [
      41,
      42,
      43,
      44
    ],
    "vocabFocusShift": 314,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5402
  },
  {
    "levelNumber": 315,
    "sector": 8,
    "type": "Grammar",
    "title": "Shift 315 · Partial Negation (〜わけではない / 〜とは限らない)",
    "subtitle": "Step 44: わけではない",
    "primaryStep": 44,
    "legacySteps": [
      40,
      41,
      42,
      43
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5395
  },
  {
    "levelNumber": 316,
    "sector": 8,
    "type": "Vocab",
    "title": "Shift 316 · Rooftop Gala: Relationships, Advice & Emotion",
    "subtitle": "Word Shift: Relationships, Advice & Emotion",
    "primaryStep": null,
    "legacySteps": [
      41,
      42,
      43,
      44
    ],
    "vocabFocusShift": 316,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5388
  },
  {
    "levelNumber": 317,
    "sector": 8,
    "type": "Message",
    "title": "Shift 317 · Rooftop Gala Mini-Note",
    "subtitle": "Multi-Blank Note: Relationships, Advice & Emotion",
    "primaryStep": null,
    "legacySteps": [
      41,
      42,
      43,
      44
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5381
  },
  {
    "levelNumber": 318,
    "sector": 8,
    "type": "Review",
    "title": "Shift 318 · Rooftop Gala SRS Review",
    "subtitle": "Spaced Repetition: Relationships, Advice & Emotion & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      41,
      42,
      43,
      44
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5374
  },
  {
    "levelNumber": 319,
    "sector": 8,
    "type": "Rush",
    "title": "Shift 319 · Rooftop Gala Rush Hour",
    "subtitle": "Speed Review: Relationships, Advice & Emotion",
    "primaryStep": null,
    "legacySteps": [
      41,
      42,
      43,
      44
    ],
    "vocabFocusShift": null,
    "targetOrders": 14,
    "baseSpawnIntervalMs": 5367
  },
  {
    "levelNumber": 320,
    "sector": 8,
    "type": "Boss",
    "title": "Shift 320 · Rooftop Gala Grand Boss",
    "subtitle": "Tour 2 Finale: Relationships, Advice & Emotion",
    "primaryStep": null,
    "legacySteps": [
      41,
      42,
      43,
      44
    ],
    "vocabFocusShift": null,
    "targetOrders": 14,
    "baseSpawnIntervalMs": 5360
  },
  {
    "levelNumber": 321,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 321 · Night-Market Plaza: News, History & Public Debate",
    "subtitle": "Word Shift: News, History & Public Debate",
    "primaryStep": null,
    "legacySteps": [
      41,
      42,
      43,
      44
    ],
    "vocabFocusShift": 321,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5353
  },
  {
    "levelNumber": 322,
    "sector": 9,
    "type": "Grammar",
    "title": "Shift 322 · Formal Relation (〜に対して / 〜に関して)",
    "subtitle": "Step 45: に対して / に関して",
    "primaryStep": 45,
    "legacySteps": [
      41,
      42,
      43,
      44
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5346
  },
  {
    "levelNumber": 323,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 323 · Night-Market Plaza: News, History & Public Debate",
    "subtitle": "Word Shift: News, History & Public Debate",
    "primaryStep": null,
    "legacySteps": [
      42,
      43,
      44,
      45
    ],
    "vocabFocusShift": 323,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5339
  },
  {
    "levelNumber": 324,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 324 · Night-Market Plaza: News, History & Public Debate",
    "subtitle": "Word Shift: News, History & Public Debate",
    "primaryStep": null,
    "legacySteps": [
      42,
      43,
      44,
      45
    ],
    "vocabFocusShift": 324,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5332
  },
  {
    "levelNumber": 325,
    "sector": 9,
    "type": "Grammar",
    "title": "Shift 325 · Partial Negation (〜わけではない / 〜とは限らない)",
    "subtitle": "Step 44: わけではない",
    "primaryStep": 44,
    "legacySteps": [
      41,
      42,
      43,
      45
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5325
  },
  {
    "levelNumber": 326,
    "sector": 9,
    "type": "Message",
    "title": "Shift 326 · Night-Market Plaza Mini-Note",
    "subtitle": "Multi-Blank Note: News, History & Public Debate",
    "primaryStep": null,
    "legacySteps": [
      42,
      43,
      44,
      45
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5318
  },
  {
    "levelNumber": 327,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 327 · Night-Market Plaza: News, History & Public Debate",
    "subtitle": "Word Shift: News, History & Public Debate",
    "primaryStep": null,
    "legacySteps": [
      42,
      43,
      44,
      45
    ],
    "vocabFocusShift": 327,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5311
  },
  {
    "levelNumber": 328,
    "sector": 9,
    "type": "Review",
    "title": "Shift 328 · Night-Market Plaza SRS Review",
    "subtitle": "Spaced Repetition: News, History & Public Debate & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      42,
      43,
      44,
      45
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5304
  },
  {
    "levelNumber": 329,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 329 · Night-Market Plaza: News, History & Public Debate",
    "subtitle": "Word Shift: News, History & Public Debate",
    "primaryStep": null,
    "legacySteps": [
      42,
      43,
      44,
      45
    ],
    "vocabFocusShift": 329,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5297
  },
  {
    "levelNumber": 330,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 330 · Night-Market Plaza: News, History & Public Debate",
    "subtitle": "Word Shift: News, History & Public Debate",
    "primaryStep": null,
    "legacySteps": [
      42,
      43,
      44,
      45
    ],
    "vocabFocusShift": 330,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5290
  },
  {
    "levelNumber": 331,
    "sector": 9,
    "type": "Grammar",
    "title": "Shift 331 · Formal Relation (〜に対して / 〜に関して)",
    "subtitle": "Step 45: に対して / に関して",
    "primaryStep": 45,
    "legacySteps": [
      41,
      42,
      43,
      44
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5283
  },
  {
    "levelNumber": 332,
    "sector": 9,
    "type": "Vocab",
    "title": "Shift 332 · Night-Market Plaza: News, History & Public Debate",
    "subtitle": "Word Shift: News, History & Public Debate",
    "primaryStep": null,
    "legacySteps": [
      42,
      43,
      44,
      45
    ],
    "vocabFocusShift": 332,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5276
  },
  {
    "levelNumber": 333,
    "sector": 9,
    "type": "Message",
    "title": "Shift 333 · Night-Market Plaza Mini-Note",
    "subtitle": "Multi-Blank Note: News, History & Public Debate",
    "primaryStep": null,
    "legacySteps": [
      42,
      43,
      44,
      45
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5269
  },
  {
    "levelNumber": 334,
    "sector": 9,
    "type": "Review",
    "title": "Shift 334 · Night-Market Plaza SRS Review",
    "subtitle": "Spaced Repetition: News, History & Public Debate & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      42,
      43,
      44,
      45
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5262
  },
  {
    "levelNumber": 335,
    "sector": 9,
    "type": "Rush",
    "title": "Shift 335 · Night-Market Plaza Rush Hour",
    "subtitle": "Speed Review: News, History & Public Debate",
    "primaryStep": null,
    "legacySteps": [
      42,
      43,
      44,
      45
    ],
    "vocabFocusShift": null,
    "targetOrders": 14,
    "baseSpawnIntervalMs": 5255
  },
  {
    "levelNumber": 336,
    "sector": 9,
    "type": "Boss",
    "title": "Shift 336 · Night-Market Plaza Grand Boss",
    "subtitle": "Tour 2 Finale: News, History & Public Debate",
    "primaryStep": null,
    "legacySteps": [
      42,
      43,
      44,
      45
    ],
    "vocabFocusShift": null,
    "targetOrders": 14,
    "baseSpawnIntervalMs": 5248
  },
  {
    "levelNumber": 337,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 337 · Sierra Chalet: Hypotheticals, Law & Research",
    "subtitle": "Word Shift: Hypotheticals, Law & Research",
    "primaryStep": null,
    "legacySteps": [
      42,
      43,
      44,
      45
    ],
    "vocabFocusShift": 337,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5241
  },
  {
    "levelNumber": 338,
    "sector": 10,
    "type": "Grammar",
    "title": "Shift 338 · Inevitable & Unavoidable (〜ざるを得ない / 〜わけにはいかない)",
    "subtitle": "Step 46: わけにはいかない",
    "primaryStep": 46,
    "legacySteps": [
      42,
      43,
      44,
      45
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5234
  },
  {
    "levelNumber": 339,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 339 · Sierra Chalet: Hypotheticals, Law & Research",
    "subtitle": "Word Shift: Hypotheticals, Law & Research",
    "primaryStep": null,
    "legacySteps": [
      43,
      44,
      45,
      46
    ],
    "vocabFocusShift": 339,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5227
  },
  {
    "levelNumber": 340,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 340 · Sierra Chalet: Hypotheticals, Law & Research",
    "subtitle": "Word Shift: Hypotheticals, Law & Research",
    "primaryStep": null,
    "legacySteps": [
      43,
      44,
      45,
      46
    ],
    "vocabFocusShift": 340,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5220
  },
  {
    "levelNumber": 341,
    "sector": 10,
    "type": "Grammar",
    "title": "Shift 341 · Formal Relation (〜に対して / 〜に関して)",
    "subtitle": "Step 45: に対して / に関して",
    "primaryStep": 45,
    "legacySteps": [
      42,
      43,
      44,
      46
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5213
  },
  {
    "levelNumber": 342,
    "sector": 10,
    "type": "Message",
    "title": "Shift 342 · Sierra Chalet Mini-Note",
    "subtitle": "Multi-Blank Note: Hypotheticals, Law & Research",
    "primaryStep": null,
    "legacySteps": [
      43,
      44,
      45,
      46
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5206
  },
  {
    "levelNumber": 343,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 343 · Sierra Chalet: Hypotheticals, Law & Research",
    "subtitle": "Word Shift: Hypotheticals, Law & Research",
    "primaryStep": null,
    "legacySteps": [
      43,
      44,
      45,
      46
    ],
    "vocabFocusShift": 343,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5199
  },
  {
    "levelNumber": 344,
    "sector": 10,
    "type": "Review",
    "title": "Shift 344 · Sierra Chalet SRS Review",
    "subtitle": "Spaced Repetition: Hypotheticals, Law & Research & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      43,
      44,
      45,
      46
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5192
  },
  {
    "levelNumber": 345,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 345 · Sierra Chalet: Hypotheticals, Law & Research",
    "subtitle": "Word Shift: Hypotheticals, Law & Research",
    "primaryStep": null,
    "legacySteps": [
      43,
      44,
      45,
      46
    ],
    "vocabFocusShift": 345,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5185
  },
  {
    "levelNumber": 346,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 346 · Sierra Chalet: Hypotheticals, Law & Research",
    "subtitle": "Word Shift: Hypotheticals, Law & Research",
    "primaryStep": null,
    "legacySteps": [
      43,
      44,
      45,
      46
    ],
    "vocabFocusShift": 346,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5178
  },
  {
    "levelNumber": 347,
    "sector": 10,
    "type": "Grammar",
    "title": "Shift 347 · Inevitable & Unavoidable (〜ざるを得ない / 〜わけにはいかない)",
    "subtitle": "Step 46: わけにはいかない",
    "primaryStep": 46,
    "legacySteps": [
      42,
      43,
      44,
      45
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5171
  },
  {
    "levelNumber": 348,
    "sector": 10,
    "type": "Vocab",
    "title": "Shift 348 · Sierra Chalet: Hypotheticals, Law & Research",
    "subtitle": "Word Shift: Hypotheticals, Law & Research",
    "primaryStep": null,
    "legacySteps": [
      43,
      44,
      45,
      46
    ],
    "vocabFocusShift": 348,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5164
  },
  {
    "levelNumber": 349,
    "sector": 10,
    "type": "Message",
    "title": "Shift 349 · Sierra Chalet Mini-Note",
    "subtitle": "Multi-Blank Note: Hypotheticals, Law & Research",
    "primaryStep": null,
    "legacySteps": [
      43,
      44,
      45,
      46
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5157
  },
  {
    "levelNumber": 350,
    "sector": 10,
    "type": "Review",
    "title": "Shift 350 · Sierra Chalet SRS Review",
    "subtitle": "Spaced Repetition: Hypotheticals, Law & Research & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      43,
      44,
      45,
      46
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5150
  },
  {
    "levelNumber": 351,
    "sector": 10,
    "type": "Rush",
    "title": "Shift 351 · Sierra Chalet Rush Hour",
    "subtitle": "Speed Review: Hypotheticals, Law & Research",
    "primaryStep": null,
    "legacySteps": [
      43,
      44,
      45,
      46
    ],
    "vocabFocusShift": null,
    "targetOrders": 14,
    "baseSpawnIntervalMs": 5143
  },
  {
    "levelNumber": 352,
    "sector": 10,
    "type": "Boss",
    "title": "Shift 352 · Sierra Chalet Grand Boss",
    "subtitle": "Tour 2 Finale: Hypotheticals, Law & Research",
    "primaryStep": null,
    "legacySteps": [
      43,
      44,
      45,
      46
    ],
    "vocabFocusShift": null,
    "targetOrders": 14,
    "baseSpawnIntervalMs": 5136
  },
  {
    "levelNumber": 353,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 353 · Harbor Terrace: Culture, Literature & Society",
    "subtitle": "Word Shift: Culture, Literature & Society",
    "primaryStep": null,
    "legacySteps": [
      43,
      44,
      45,
      46
    ],
    "vocabFocusShift": 353,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5129
  },
  {
    "levelNumber": 354,
    "sector": 11,
    "type": "Grammar",
    "title": "Shift 354 · Extent & Change (〜につれて / 〜にしたがって)",
    "subtitle": "Step 47: につれて",
    "primaryStep": 47,
    "legacySteps": [
      43,
      44,
      45,
      46
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5122
  },
  {
    "levelNumber": 355,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 355 · Harbor Terrace: Culture, Literature & Society",
    "subtitle": "Word Shift: Culture, Literature & Society",
    "primaryStep": null,
    "legacySteps": [
      44,
      45,
      46,
      47
    ],
    "vocabFocusShift": 355,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5115
  },
  {
    "levelNumber": 356,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 356 · Harbor Terrace: Culture, Literature & Society",
    "subtitle": "Word Shift: Culture, Literature & Society",
    "primaryStep": null,
    "legacySteps": [
      44,
      45,
      46,
      47
    ],
    "vocabFocusShift": 356,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5108
  },
  {
    "levelNumber": 357,
    "sector": 11,
    "type": "Grammar",
    "title": "Shift 357 · Inevitable & Unavoidable (〜ざるを得ない / 〜わけにはいかない)",
    "subtitle": "Step 46: わけにはいかない",
    "primaryStep": 46,
    "legacySteps": [
      43,
      44,
      45,
      47
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5101
  },
  {
    "levelNumber": 358,
    "sector": 11,
    "type": "Message",
    "title": "Shift 358 · Harbor Terrace Mini-Note",
    "subtitle": "Multi-Blank Note: Culture, Literature & Society",
    "primaryStep": null,
    "legacySteps": [
      44,
      45,
      46,
      47
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5094
  },
  {
    "levelNumber": 359,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 359 · Harbor Terrace: Culture, Literature & Society",
    "subtitle": "Word Shift: Culture, Literature & Society",
    "primaryStep": null,
    "legacySteps": [
      44,
      45,
      46,
      47
    ],
    "vocabFocusShift": 359,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5087
  },
  {
    "levelNumber": 360,
    "sector": 11,
    "type": "Review",
    "title": "Shift 360 · Harbor Terrace SRS Review",
    "subtitle": "Spaced Repetition: Culture, Literature & Society & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      44,
      45,
      46,
      47
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5080
  },
  {
    "levelNumber": 361,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 361 · Harbor Terrace: Culture, Literature & Society",
    "subtitle": "Word Shift: Culture, Literature & Society",
    "primaryStep": null,
    "legacySteps": [
      44,
      45,
      46,
      47
    ],
    "vocabFocusShift": 361,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5073
  },
  {
    "levelNumber": 362,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 362 · Harbor Terrace: Culture, Literature & Society",
    "subtitle": "Word Shift: Culture, Literature & Society",
    "primaryStep": null,
    "legacySteps": [
      44,
      45,
      46,
      47
    ],
    "vocabFocusShift": 362,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5066
  },
  {
    "levelNumber": 363,
    "sector": 11,
    "type": "Grammar",
    "title": "Shift 363 · Extent & Change (〜につれて / 〜にしたがって)",
    "subtitle": "Step 47: につれて",
    "primaryStep": 47,
    "legacySteps": [
      43,
      44,
      45,
      46
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5059
  },
  {
    "levelNumber": 364,
    "sector": 11,
    "type": "Vocab",
    "title": "Shift 364 · Harbor Terrace: Culture, Literature & Society",
    "subtitle": "Word Shift: Culture, Literature & Society",
    "primaryStep": null,
    "legacySteps": [
      44,
      45,
      46,
      47
    ],
    "vocabFocusShift": 364,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5052
  },
  {
    "levelNumber": 365,
    "sector": 11,
    "type": "Message",
    "title": "Shift 365 · Harbor Terrace Mini-Note",
    "subtitle": "Multi-Blank Note: Culture, Literature & Society",
    "primaryStep": null,
    "legacySteps": [
      44,
      45,
      46,
      47
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5045
  },
  {
    "levelNumber": 366,
    "sector": 11,
    "type": "Review",
    "title": "Shift 366 · Harbor Terrace SRS Review",
    "subtitle": "Spaced Repetition: Culture, Literature & Society & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      44,
      45,
      46,
      47
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5038
  },
  {
    "levelNumber": 367,
    "sector": 11,
    "type": "Rush",
    "title": "Shift 367 · Harbor Terrace Rush Hour",
    "subtitle": "Speed Review: Culture, Literature & Society",
    "primaryStep": null,
    "legacySteps": [
      44,
      45,
      46,
      47
    ],
    "vocabFocusShift": null,
    "targetOrders": 14,
    "baseSpawnIntervalMs": 5031
  },
  {
    "levelNumber": 368,
    "sector": 11,
    "type": "Boss",
    "title": "Shift 368 · Harbor Terrace Grand Boss",
    "subtitle": "Tour 2 Finale: Culture, Literature & Society",
    "primaryStep": null,
    "legacySteps": [
      44,
      45,
      46,
      47
    ],
    "vocabFocusShift": null,
    "targetOrders": 14,
    "baseSpawnIntervalMs": 5024
  },
  {
    "levelNumber": 369,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 369 · Plaza Real Salón: Idioms, World Affairs & Mastery",
    "subtitle": "Word Shift: Idioms, World Affairs & Mastery",
    "primaryStep": null,
    "legacySteps": [
      44,
      45,
      46,
      47
    ],
    "vocabFocusShift": 369,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5017
  },
  {
    "levelNumber": 370,
    "sector": 12,
    "type": "Grammar",
    "title": "Shift 370 · N2 Formal Cohesion & Idiomatic Framing",
    "subtitle": "Step 48: すなわち / したがって / 〜ものだ",
    "primaryStep": 48,
    "legacySteps": [
      44,
      45,
      46,
      47
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5010
  },
  {
    "levelNumber": 371,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 371 · Plaza Real Salón: Idioms, World Affairs & Mastery",
    "subtitle": "Word Shift: Idioms, World Affairs & Mastery",
    "primaryStep": null,
    "legacySteps": [
      45,
      46,
      47,
      48
    ],
    "vocabFocusShift": 371,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 5003
  },
  {
    "levelNumber": 372,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 372 · Plaza Real Salón: Idioms, World Affairs & Mastery",
    "subtitle": "Word Shift: Idioms, World Affairs & Mastery",
    "primaryStep": null,
    "legacySteps": [
      45,
      46,
      47,
      48
    ],
    "vocabFocusShift": 372,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 4996
  },
  {
    "levelNumber": 373,
    "sector": 12,
    "type": "Grammar",
    "title": "Shift 373 · Extent & Change (〜につれて / 〜にしたがって)",
    "subtitle": "Step 47: につれて",
    "primaryStep": 47,
    "legacySteps": [
      44,
      45,
      46,
      48
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 4989
  },
  {
    "levelNumber": 374,
    "sector": 12,
    "type": "Message",
    "title": "Shift 374 · Plaza Real Salón Mini-Note",
    "subtitle": "Multi-Blank Note: Idioms, World Affairs & Mastery",
    "primaryStep": null,
    "legacySteps": [
      45,
      46,
      47,
      48
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 4982
  },
  {
    "levelNumber": 375,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 375 · Plaza Real Salón: Idioms, World Affairs & Mastery",
    "subtitle": "Word Shift: Idioms, World Affairs & Mastery",
    "primaryStep": null,
    "legacySteps": [
      45,
      46,
      47,
      48
    ],
    "vocabFocusShift": 375,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 4975
  },
  {
    "levelNumber": 376,
    "sector": 12,
    "type": "Review",
    "title": "Shift 376 · Plaza Real Salón SRS Review",
    "subtitle": "Spaced Repetition: Idioms, World Affairs & Mastery & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      45,
      46,
      47,
      48
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 4968
  },
  {
    "levelNumber": 377,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 377 · Plaza Real Salón: Idioms, World Affairs & Mastery",
    "subtitle": "Word Shift: Idioms, World Affairs & Mastery",
    "primaryStep": null,
    "legacySteps": [
      45,
      46,
      47,
      48
    ],
    "vocabFocusShift": 377,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 4961
  },
  {
    "levelNumber": 378,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 378 · Plaza Real Salón: Idioms, World Affairs & Mastery",
    "subtitle": "Word Shift: Idioms, World Affairs & Mastery",
    "primaryStep": null,
    "legacySteps": [
      45,
      46,
      47,
      48
    ],
    "vocabFocusShift": 378,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 4954
  },
  {
    "levelNumber": 379,
    "sector": 12,
    "type": "Grammar",
    "title": "Shift 379 · N2 Formal Cohesion & Idiomatic Framing",
    "subtitle": "Step 48: すなわち / したがって / 〜ものだ",
    "primaryStep": 48,
    "legacySteps": [
      44,
      45,
      46,
      47
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 4947
  },
  {
    "levelNumber": 380,
    "sector": 12,
    "type": "Vocab",
    "title": "Shift 380 · Plaza Real Salón: Idioms, World Affairs & Mastery",
    "subtitle": "Word Shift: Idioms, World Affairs & Mastery",
    "primaryStep": null,
    "legacySteps": [
      45,
      46,
      47,
      48
    ],
    "vocabFocusShift": 380,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 4940
  },
  {
    "levelNumber": 381,
    "sector": 12,
    "type": "Message",
    "title": "Shift 381 · Plaza Real Salón Mini-Note",
    "subtitle": "Multi-Blank Note: Idioms, World Affairs & Mastery",
    "primaryStep": null,
    "legacySteps": [
      45,
      46,
      47,
      48
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 4933
  },
  {
    "levelNumber": 382,
    "sector": 12,
    "type": "Review",
    "title": "Shift 382 · Plaza Real Salón SRS Review",
    "subtitle": "Spaced Repetition: Idioms, World Affairs & Mastery & Prior Worlds",
    "primaryStep": null,
    "legacySteps": [
      45,
      46,
      47,
      48
    ],
    "vocabFocusShift": null,
    "targetOrders": 12,
    "baseSpawnIntervalMs": 4926
  },
  {
    "levelNumber": 383,
    "sector": 12,
    "type": "Rush",
    "title": "Shift 383 · Plaza Real Salón Rush Hour",
    "subtitle": "Speed Review: Idioms, World Affairs & Mastery",
    "primaryStep": null,
    "legacySteps": [
      45,
      46,
      47,
      48
    ],
    "vocabFocusShift": null,
    "targetOrders": 14,
    "baseSpawnIntervalMs": 4919
  },
  {
    "levelNumber": 384,
    "sector": 12,
    "type": "Boss",
    "title": "Shift 384 · Plaza Real Salón Grand Boss",
    "subtitle": "Tour 2 Finale: Idioms, World Affairs & Mastery",
    "primaryStep": null,
    "legacySteps": [
      45,
      46,
      47,
      48
    ],
    "vocabFocusShift": null,
    "targetOrders": 14,
    "baseSpawnIntervalMs": 4912
  }
];
