export interface JaGrammarTemplateItem {
  en: string;
  prompt: string;
  answer: string;
  distractors: string[];
  accepted?: string[];
  explanation: string;
}

/**
 * Grammar-accurate multi-pattern drills for Japanese steps 4 and 8–48.
 * Every prompt blanks the exact grammar particle/conjugation/structure and uses
 * grammatical distractors — zero romaji spoilers in English prompts.
 */
export const JA_GRAMMAR_TEMPLATES: Record<number, JaGrammarTemplateItem[]> = {
  4: [
    { en: 'I drink coffee. (polite affirmative)', prompt: 'コーヒーを飲___。', answer: 'みます', distractors: ['みません', 'む', 'まない'], accepted: ['mimasu'], explanation: 'Polite present affirmative of 飲む is 飲みます (nomimasu).' },
    { en: 'I do not put in sugar. (polite negative)', prompt: 'さとうを入れ___。', answer: 'ません', distractors: ['ます', 'ました', 'ない'], accepted: ['masen'], explanation: 'Polite present negative ends with -ません (masen).' },
    { en: 'I eat bread every morning.', prompt: '毎朝パンを食べ___。', answer: 'ます', distractors: ['ません', 'ました', 'る'], accepted: ['masu'], explanation: 'Polite present affirmative of 食べる is 食べます (tabemasu).' },
  ],
  8: [
    { en: 'I bought it yesterday. (polite past)', prompt: 'きのう買い___。', answer: 'ました', distractors: ['ます', 'ません', 'ませんでした'], accepted: ['mashita'], explanation: 'Polite past affirmative ends with -ました (mashita).' },
    { en: 'I did not eat yesterday. (polite past negative)', prompt: 'きのう食べ___。', answer: 'ませんでした', distractors: ['ました', 'ません', 'ます'], accepted: ['masendeshita'], explanation: 'Polite past negative ends with -ませんでした (masendeshita).' },
    { en: 'We drank tea this morning.', prompt: 'けさお茶を飲み___。', answer: 'ました', distractors: ['ます', 'ません', 'ませんでした'], accepted: ['mashita'], explanation: 'Completed polite past uses -ました.' },
  ],
  9: [
    { en: 'From 9 o’clock to 5 o’clock.', prompt: '九時___五時までです。', answer: 'から', distractors: ['まで', 'に', 'で'], accepted: ['kara'], explanation: 'から (kara) marks the starting time/point ("from").' },
    { en: 'From 9 o’clock until 5 o’clock.', prompt: '九時から五時___です。', answer: 'まで', distractors: ['から', 'で', 'へ'], accepted: ['made'], explanation: 'まで (made) marks the ending time/point ("until / to").' },
    { en: 'I work from Monday to Friday.', prompt: '月曜日___金曜日まで働きます。', answer: 'から', distractors: ['まで', 'と', 'や'], accepted: ['kara'], explanation: 'Use から〜まで for "from ... to ...".' },
  ],
  10: [
    { en: 'It is not hot. (い-adjective negative)', prompt: 'あつ___です。', answer: 'くない', distractors: ['じゃない', 'いない', 'ではない'], accepted: ['kunai'], explanation: 'Drop final い and add くない to negate い-adjectives: あつくない.' },
    { en: 'This cake is not expensive.', prompt: 'このケーキはたか___です。', answer: 'くない', distractors: ['じゃない', 'い', 'な'], accepted: ['kunai'], explanation: 'たかい → たかくない (not expensive).' },
    { en: 'This tea is delicious.', prompt: 'このお茶はおいし___です。', answer: 'い', distractors: ['な', 'く', 'じゃ'], accepted: ['i'], explanation: 'い-adjectives keep their final い before です.' },
  ],
  11: [
    { en: 'It is a quiet shop.', prompt: 'しずか___店です。', answer: 'な', distractors: ['い', 'の', 'に'], accepted: ['na'], explanation: 'な-adjectives connect to nouns with な: しずかな店.' },
    { en: 'I am not free today.', prompt: 'きょうはひま___です。', answer: 'じゃない', distractors: ['くない', 'ない', 'な'], accepted: ['janai'], explanation: 'Negate な-adjectives with じゃないです: ひまじゃないです.' },
    { en: 'This is a famous café.', prompt: 'これは有名___カフェです。', answer: 'な', distractors: ['い', 'の', 'で'], accepted: ['na'], explanation: '有名 (yuumei) is a な-adjective → 有名なカフェ.' },
  ],
  12: [
    { en: 'How much is this?', prompt: 'これは___ですか。', answer: 'いくら', distractors: ['どこ', 'いつ', 'だれ'], accepted: ['ikura'], explanation: 'いくら (ikura) asks "how much" (price).' },
    { en: 'Where is the station?', prompt: '駅は___ですか。', answer: 'どこ', distractors: ['いくら', 'なに', 'いつ'], accepted: ['doko'], explanation: 'どこ (doko) asks "where".' },
    { en: 'Is this coffee? (question particle)', prompt: 'これはコーヒーです___。', answer: 'か', distractors: ['よ', 'ね', 'は'], accepted: ['ka'], explanation: 'Adding か (ka) turns a statement into a question.' },
  ],
  13: [
    { en: 'I go by train. (means of transport)', prompt: '電車___行きます。', answer: 'で', distractors: ['へ', 'を', 'の'], accepted: ['de'], explanation: 'Use で (de) to mark the means of transport.' },
    { en: 'I go toward Tokyo.', prompt: '東京___行きます。', answer: 'へ', distractors: ['で', 'を', 'が'], accepted: ['e', 'he'], explanation: 'Use へ (pronounced "e") to mark direction toward a place.' },
    { en: 'We go home by bus.', prompt: 'バス___帰ります。', answer: 'で', distractors: ['へ', 'を', 'は'], accepted: ['de'], explanation: 'Transport method takes で: バスで帰ります.' },
  ],
  14: [
    { en: 'I want to drink coffee.', prompt: 'コーヒーが飲み___です。', answer: 'たい', distractors: ['ます', 'ほしい', 'ている'], accepted: ['tai'], explanation: 'Verb-stem + たい expresses wanting to do an action.' },
    { en: 'I want cold water.', prompt: 'つめたい水が___です。', answer: 'ほしい', distractors: ['たい', 'ある', 'いる'], accepted: ['hoshii'], explanation: 'Noun + がほしい expresses wanting an object.' },
    { en: 'I want to go to Japan.', prompt: '日本へ行き___です。', answer: 'たい', distractors: ['ほしい', 'ます', 'ません'], accepted: ['tai'], explanation: '行きます → 行きたい (want to go).' },
  ],
  15: [
    { en: 'Please wait a little.', prompt: 'すこし待っ___ください。', answer: 'て', distractors: ['た', 'ます', 'ない'], accepted: ['te'], explanation: 'Polite requests use て-form + ください: 待ってください.' },
    { en: 'Please look at the menu.', prompt: 'メニューを見___ください。', answer: 'て', distractors: ['ます', 'た', 'る'], accepted: ['te'], explanation: '見る → 見てください (please look).' },
    { en: 'Please sit here.', prompt: 'ここに座っ___ください。', answer: 'て', distractors: ['た', 'に', 'を'], accepted: ['te'], explanation: '座る → 座ってください (please sit).' },
  ],
  16: [
    { en: 'I am working right now.', prompt: 'いま働い___います。', answer: 'て', distractors: ['た', 'ます', 'ない'], accepted: ['te'], explanation: 'Ongoing actions use て-form + います: 働いています.' },
    { en: 'She is drinking tea now.', prompt: 'いまお茶を飲ん___います。', answer: 'で', distractors: ['て', 'た', 'ます'], accepted: ['de'], explanation: '飲む takes voiced で in て-form: 飲んでいます.' },
    { en: 'I live in Tokyo (ongoing state).', prompt: '東京に住ん___います。', answer: 'で', distractors: ['て', 'に', 'を'], accepted: ['de'], explanation: '住む → 住んでいます (live / reside).' },
  ],
  17: [
    { en: 'May I sit here?', prompt: 'ここに座っ___いいですか。', answer: 'ても', distractors: ['ては', 'たら', 'て'], accepted: ['temo'], explanation: 'て-form + もいいですか asks permission ("May I...?").' },
    { en: 'You must not enter here.', prompt: 'ここに入っ___いけません。', answer: 'ては', distractors: ['ても', 'たら', 'て'], accepted: ['tewa'], explanation: 'て-form + はいけません states prohibition ("must not").' },
    { en: 'May I take a photo?', prompt: '写真をとっ___いいですか。', answer: 'ても', distractors: ['ては', 'から', 'ので'], accepted: ['temo'], explanation: 'とってもいいですか = May I take (a photo)?' },
  ],
  18: [
    { en: 'Because it is hot, I drink water.', prompt: 'あつい___、水を飲みます。', answer: 'から', distractors: ['けど', 'のに', 'ながら'], accepted: ['kara'], explanation: 'から (kara) gives a direct reason ("because").' },
    { en: 'Since I am busy, I will go later.', prompt: '忙しい___、あとで行きます。', answer: 'ので', distractors: ['のに', 'けど', 'ても'], accepted: ['node'], explanation: 'ので (node) expresses a softer, polite reason ("since").' },
    { en: 'Since the shop is quiet, I like it.', prompt: '店が静かな___、好きです。', answer: 'ので', distractors: ['のに', 'ながら', 'たり'], accepted: ['node'], explanation: 'な-adjectives add な before ので: 静かなので.' },
  ],
  19: [
    { en: 'I won’t drink today. (plain negative)', prompt: '今日は飲___。', answer: 'まない', distractors: ['みます', 'む', 'んだ'], accepted: ['manai'], explanation: 'Plain negative (ない-form) of 飲む is 飲まない.' },
    { en: 'I don’t eat meat. (plain negative)', prompt: '肉は食べ___。', answer: 'ない', distractors: ['ます', 'る', 'た'], accepted: ['nai'], explanation: 'ru-verb 食べる → 食べない.' },
    { en: 'I won’t do it tomorrow. (plain negative)', prompt: 'あしたは___。', answer: 'しない', distractors: ['する', 'します', 'した'], accepted: ['shinai'], explanation: 'Irregular する → しない (plain negative).' },
  ],
  20: [
    { en: 'I have been to Japan before.', prompt: '日本へ行っ___ことがあります。', answer: 'た', distractors: ['て', 'る', 'ない'], accepted: ['ta'], explanation: 'Life experience uses plain past (た-form) + ことがあります.' },
    { en: 'Have you ever eaten sushi?', prompt: 'すしを食べ___ことがありますか。', answer: 'た', distractors: ['て', 'ます', 'る'], accepted: ['ta'], explanation: '食べたことがありますか = Have you ever eaten...?' },
    { en: 'I have seen this café before.', prompt: 'このカフェを見___ことがあります。', answer: 'た', distractors: ['て', 'ない', 'よう'], accepted: ['ta'], explanation: '見る → 見たことがあります.' },
  ],
  21: [
    { en: 'I like coffee more than tea.', prompt: 'お茶___コーヒーのほうが好きです。', answer: 'より', distractors: ['から', 'まで', 'ほど'], accepted: ['yori'], explanation: 'A より B のほうが〜 means "B is more ~ than A".' },
    { en: 'Coffee is better than tea.', prompt: 'お茶よりコーヒー___いいです。', answer: 'のほうが', distractors: ['より', 'いちばん', 'だけ'], accepted: ['nohouga'], explanation: 'のほうが marks the side that is "more" in a comparison.' },
    { en: 'I like green tea the most.', prompt: '緑茶が___好きです。', answer: 'いちばん', distractors: ['より', 'のほうが', 'とても'], accepted: ['ichiban'], explanation: 'いちばん (ichiban) marks the #1 superlative ("the most").' },
  ],
  22: [
    { en: 'I think this shop is popular.', prompt: 'この店は人気だ___思います。', answer: 'と', distractors: ['が', 'を', 'に'], accepted: ['to'], explanation: 'Quoting thoughts uses plain form + と思います.' },
    { en: 'I think it is delicious.', prompt: 'おいしい___思います。', answer: 'と', distractors: ['は', 'で', 'の'], accepted: ['to'], explanation: 'Use quotation particle と before 思います.' },
    { en: 'The guest said "thank you".', prompt: 'お客さんは「ありがとう」___言いました。', answer: 'と', distractors: ['を', 'に', 'が'], accepted: ['to'], explanation: 'Quoted speech uses と before 言う (言いました).' },
  ],
  23: [
    { en: 'You should sleep early.', prompt: '早く寝___ほうがいいです。', answer: 'た', distractors: ['て', 'る', 'ます'], accepted: ['ta'], explanation: 'Positive advice uses た-form + ほうがいいです.' },
    { en: 'You should rest early.', prompt: '早く休ん___ほうがいいですよ。', answer: 'だ', distractors: ['で', 'む', 'ます'], accepted: ['da'], explanation: '休む → 休んだほうがいい (voiced だ).' },
    { en: 'You should not drink too much coffee.', prompt: 'コーヒーを飲みすぎ___ほうがいいです。', answer: 'ない', distractors: ['た', 'て', 'ます'], accepted: ['nai'], explanation: 'Negative advice uses ない-form + ほうがいいです.' },
  ],
  24: [
    { en: 'I will try eating the new cake.', prompt: '新しいケーキを食べ___みます。', answer: 'て', distractors: ['た', 'に', 'を'], accepted: ['te'], explanation: 'て-form + みる means "try doing something".' },
    { en: 'I accidentally forgot the umbrella.', prompt: 'かさ を忘れ___しまいました。', answer: 'て', distractors: ['た', 'ない', 'ます'], accepted: ['te'], explanation: 'て-form + しまう expresses completion or regret.' },
    { en: 'I finished drinking all the water.', prompt: '水を全部飲ん___しまいました。', answer: 'で', distractors: ['て', 'た', 'ます'], accepted: ['de'], explanation: '飲む → 飲んでしまいました (finished drinking).' },
  ],
  25: [
    { en: 'I read while drinking coffee.', prompt: 'コーヒーを飲み___読みます。', answer: 'ながら', distractors: ['から', 'ので', 'けど'], accepted: ['nagara'], explanation: 'Verb-stem + ながら means "while doing A, do B".' },
    { en: 'I work while listening to music.', prompt: '音楽を聞き___働きます。', answer: 'ながら', distractors: ['たり', 'たら', 'ので'], accepted: ['nagara'], explanation: '聞きながら = while listening.' },
    { en: 'We talk while eating lunch.', prompt: '昼ごはんを食べ___話します。', answer: 'ながら', distractors: ['て', 'から', 'のに'], accepted: ['nagara'], explanation: '食べながら = while eating.' },
  ],
  26: [
    { en: 'On days off I cook, walk, etc.', prompt: '休みの日は料理し___散歩したりします。', answer: 'たり', distractors: ['たら', 'ながら', 'ても'], accepted: ['tari'], explanation: 'List sample activities with 〜たり〜たりします.' },
    { en: 'At the café I read, write, etc.', prompt: 'カフェで読んだり書い___します。', answer: 'たり', distractors: ['たら', 'て', 'ながら'], accepted: ['tari'], explanation: 'Pair both verbs with た-form + り: 読んだり書いたりします.' },
    { en: 'We drank coffee, chatted, and so on.', prompt: 'コーヒーを飲んだり話し___しました。', answer: 'たり', distractors: ['て', 'ながら', 'けど'], accepted: ['tari'], explanation: 'Past tense goes on the final しました after 〜たり〜たり.' },
  ],
  27: [
    { en: 'It is a small shop, but popular.', prompt: '小さい店です___、人気です。', answer: 'が', distractors: ['から', 'ので', 'ながら'], accepted: ['ga'], explanation: 'Clause + が smoothly connects contrasting ideas ("but").' },
    { en: 'It is expensive, but delicious.', prompt: '高い___、おいしいです。', answer: 'けど', distractors: ['から', 'ので', 'たり'], accepted: ['kedo'], explanation: 'けど (kedo) expresses conversational contrast ("but / although").' },
    { en: 'It is raining, but the café is busy.', prompt: '雨が降っています___、カフェはにぎやかです。', answer: 'が', distractors: ['から', 'ながら', 'まで'], accepted: ['ga'], explanation: 'Polite contrast uses です/ます + が.' },
  ],
  28: [
    { en: 'I can speak a little Japanese.', prompt: '日本語が少し話___。', answer: 'せます', distractors: ['します', 'しました', 'さない'], accepted: ['semasu'], explanation: 'Potential form of u-verb 話す (hanasu) is 話せる / 話せます.' },
    { en: 'I can make coffee.', prompt: 'コーヒーを作___ます。', answer: 'れ', distractors: ['り', 'ら', 'ろ'], accepted: ['re'], explanation: 'Potential of 作る (tsukuru) is 作れる / 作れます.' },
    { en: 'I can reserve online. (する potential)', prompt: 'ネットで予約が___ます。', answer: 'でき', distractors: ['し', 'され', 'させ'], accepted: ['deki'], explanation: 'Potential form of する is できる (できます).' },
  ],
  29: [
    { en: 'I must submit the report today.', prompt: 'きょうレポートを出さ___なりません。', answer: 'なければ', distractors: ['ても', 'たら', 'ながら'], accepted: ['nakereba'], explanation: 'ない-stem + なければなりません expresses obligation ("must").' },
    { en: 'We have to open the shop early.', prompt: '早く店を開け___なりません。', answer: 'なければ', distractors: ['ても', 'ないで', 'たり'], accepted: ['nakereba'], explanation: '開ける → 開けなければなりません.' },
    { en: 'I must go home now.', prompt: 'もう帰ら___いけません。', answer: 'なければ', distractors: ['ても', 'たら', 'のに'], accepted: ['nakereba'], explanation: '帰らなければいけません = must go home.' },
  ],
  30: [
    { en: 'I plan to wake up early tomorrow.', prompt: 'あした早く起き___と思います。', answer: 'よう', distractors: ['る', 'た', 'ない'], accepted: ['you'], explanation: 'ru-verb volitional + と思います expresses intention: 起きようと思います.' },
    { en: 'Let’s go to the café! (casual volitional)', prompt: 'カフェへ行___！', answer: 'こう', distractors: ['く', 'った', 'かない'], accepted: ['kou'], explanation: 'u-verb 行く → 行こう (let’s go).' },
    { en: 'I plan to eat ramen tonight.', prompt: '今夜ラーメンを食べ___と思います。', answer: 'よう', distractors: ['ます', 'た', 'て'], accepted: ['you'], explanation: '食べる → 食べようと思います.' },
  ],
  31: [
    { en: 'If it rains, we’ll stay inside.', prompt: '雨が降っ___、店の中にいます。', answer: 'たら', distractors: ['たり', 'ても', 'ながら'], accepted: ['tara'], explanation: 'Conditional "if/when" uses た-form + ら: 降ったら.' },
    { en: 'If I have time, I will go.', prompt: '時間があっ___、行きます。', answer: 'たら', distractors: ['ても', 'たり', 'のに'], accepted: ['tara'], explanation: 'ある → あったら (if there is).' },
    { en: 'When you finish eating, please tell me.', prompt: '食べ終わっ___、教えてください。', answer: 'たら', distractors: ['たり', 'ながら', 'けど'], accepted: ['tara'], explanation: '食べ終わったら = when you finish eating.' },
  ],
  32: [
    { en: 'I received a gift from a friend.', prompt: '友だちにプレゼントを___ました。', answer: 'もらい', distractors: ['あげ', 'くれ', 'し'], accepted: ['morai'], explanation: 'もらう means "to receive" (from someone).' },
    { en: 'My friend gave me coffee.', prompt: '友だちがコーヒーを___ました。', answer: 'くれ', distractors: ['あげ', 'もらい', 'とり'], accepted: ['kure'], explanation: 'くれる is used when someone gives something to me/us.' },
    { en: 'I gave a menu to the guest.', prompt: 'お客さんにメニューを___ました。', answer: 'あげ', distractors: ['くれ', 'もらい', 'き'], accepted: ['age'], explanation: 'あげる is used when I/we give outward to someone else.' },
  ],
  33: [
    { en: 'This cake looks very delicious.', prompt: 'このケーキはとてもおいし___です。', answer: 'そう', distractors: ['よう', 'はず', 'みたい'], accepted: ['sou'], explanation: 'Adjective stem + そう means "looks ~" (appearance): おいしそう.' },
    { en: 'I heard that this shop is delicious.', prompt: 'この店はおいしい___です。', answer: 'そう', distractors: ['はず', 'のに', 'わけ'], accepted: ['sou'], explanation: 'Plain form (keeping い) + そうです reports hearsay ("I heard that...").' },
    { en: 'It looks like it will rain.', prompt: '雨が降り___です。', answer: 'そう', distractors: ['はず', 'ため', 'よう'], accepted: ['sou'], explanation: 'Verb-stem + そう means "looks about to happen": 降りそう.' },
  ],
  34: [
    { en: 'I take notes so I won’t forget.', prompt: '忘れない___メモします。', answer: 'ように', distractors: ['ために', 'のに', 'はず'], accepted: ['youni'], explanation: 'Use ように for non-volitional/negative goals ("so that I won’t").' },
    { en: 'I study in order to pass.', prompt: '合格する___勉強します。', answer: 'ために', distractors: ['ように', 'のに', 'ながら'], accepted: ['tameni'], explanation: 'Use ために for clear volitional goals ("in order to").' },
    { en: 'I speak slowly so guests can understand.', prompt: 'お客さんが分かる___ゆっくり話します。', answer: 'ように', distractors: ['ために', 'けど', 'から'], accepted: ['youni'], explanation: 'Potential/state goal (分かる) pairs with ように.' },
  ],
  35: [
    { en: 'It is the soup I made yesterday.', prompt: 'きのう作っ___スープです。', answer: 'た', distractors: ['て', 'ます', 'ました'], accepted: ['ta'], explanation: 'Noun-modifying clauses always use plain form directly before the noun.' },
    { en: 'This is the book I bought at the station.', prompt: '駅で買っ___本です。', answer: 'た', distractors: ['て', 'ます', 'の'], accepted: ['ta'], explanation: 'Plain past 買った modifies 本 directly (no の needed).' },
    { en: 'The café where I work is near here.', prompt: '私が働い___カフェはこの近くです。', answer: 'ている', distractors: ['ています', 'て', 'た'], accepted: ['teiru'], explanation: 'Use plain ている (not ています) before a noun.' },
  ],
  36: [
    { en: 'Even though I reserved, there is no seat.', prompt: '予約した___、席がありません。', answer: 'のに', distractors: ['ので', 'から', 'はず'], accepted: ['noni'], explanation: 'のに expresses unexpected contrast ("even though").' },
    { en: 'The train should arrive soon.', prompt: '電車はもう着く___です。', answer: 'はず', distractors: ['のに', 'そう', 'ため'], accepted: ['hazu'], explanation: 'Plain form + はず expresses logical expectation ("should").' },
    { en: 'Even though it is pricey, it is small.', prompt: '高い___、小さいです。', answer: 'のに', distractors: ['ので', 'から', 'はず'], accepted: ['noni'], explanation: 'のに highlights surprise/disappointment ("despite being...").' },
  ],
  37: [
    { en: 'This café is loved by locals.', prompt: 'このカフェは地元の人___愛されています。', answer: 'に', distractors: ['を', 'で', 'へ'], accepted: ['ni'], explanation: 'In Japanese passive sentences, the agent ("by") is marked with に.' },
    { en: 'My cake was eaten by my brother.', prompt: '弟にケーキを食べ___ました。', answer: 'られ', distractors: ['させ', 'て', 'れ'], accepted: ['rare'], explanation: 'ru-verb passive of 食べる is 食べられる (食べられました).' },
    { en: 'I was praised by the manager.', prompt: '店長にほめ___ました。', answer: 'られ', distractors: ['させ', 'ない', 'よう'], accepted: ['rare'], explanation: 'ほめる → ほめられました (was praised).' },
  ],
  38: [
    { en: 'The manager had the staff create a new menu.', prompt: '店長はスタッフに新しいメニューを作___た。', answer: 'らせ', distractors: ['られ', 'り', 'っ'], accepted: ['rase'], explanation: 'Causative of u-verb 作る is 作らせる (make/let create).' },
    { en: 'She let the guest taste the tea.', prompt: 'お客さんにお茶を飲___ました。', answer: 'ませ', distractors: ['まれ', 'み', 'んで'], accepted: ['mase'], explanation: 'Causative of 飲む is 飲ませる (飲ませました).' },
    { en: 'Please let me help.', prompt: '私に手伝___てください。', answer: 'わせ', distractors: ['われ', 'い', 'っ'], accepted: ['wase'], explanation: 'Causative て-form + ください: 手伝わせてください.' },
  ],
  39: [
    { en: 'If you have time, please come.', prompt: '時間があれ___、ぜひ来てください。', answer: 'ば', distractors: ['たら', 'なら', 'ても'], accepted: ['ba'], explanation: 'Conditional ば of ある is あれば ("if there is").' },
    { en: 'If you are going to Japan, Kyoto is recommended.', prompt: '日本に行く___、京都がおすすめです。', answer: 'なら', distractors: ['ば', 'たら', 'のに'], accepted: ['nara'], explanation: 'Use なら for contextual "if (it is the case that...)".' },
    { en: 'If it is cheap, I will buy it.', prompt: '安けれ___、買います。', answer: 'ば', distractors: ['なら', 'たら', 'ても'], accepted: ['ba'], explanation: 'い-adjective conditional replaces い with ければ: 安ければ.' },
  ],
  40: [
    { en: 'Could you please wait a moment? (keigo)', prompt: '少々お___いただけますか。', answer: '待ち', distractors: ['待って', '待つ', '待た'], accepted: ['machi'], explanation: 'Polite keigo pattern お + verb-stem + いただけますか: お待ちいただけますか.' },
    { en: 'Welcome, honored guest. (respectful)', prompt: 'ようこそ___ました。', answer: 'いらっしゃい', distractors: ['まいり', 'いただき', 'もうし'], accepted: ['irasshai'], explanation: 'いらっしゃる is respectful keigo for a guest coming/being.' },
    { en: 'I will humbly receive/eat this. (humble)', prompt: 'おいしく___ます。', answer: 'いただき', distractors: ['めしあがり', 'いらっしゃい', 'おっしゃい'], accepted: ['itadaki'], explanation: 'いただく is humble keigo for receiving/eating.' },
  ],
  41: [
    { en: 'The menu changes depending on the season.', prompt: '季節___メニューが変わります。', answer: 'によって', distractors: ['のおかげで', 'に対して', 'につれて'], accepted: ['niyotte'], explanation: 'によって means "depending on / by means of".' },
    { en: 'Thanks to everyone, the café succeeded.', prompt: 'みなさん___、カフェが成功しました。', answer: 'のおかげで', distractors: ['によって', 'のせいで', 'に関して'], accepted: ['nookagede'], explanation: 'のおかげで expresses gratitude ("thanks to").' },
    { en: 'Methods differ depending on the person.', prompt: '人___やり方がちがいます。', answer: 'によって', distractors: ['のおかげで', 'にしたがって', 'にかかわらず'], accepted: ['niyotte'], explanation: '人によって = depending on the person.' },
  ],
  42: [
    { en: 'Despite the rain, there are many guests.', prompt: '雨___、客が多いです。', answer: 'にもかかわらず', distractors: ['のおかげで', 'によって', 'につれて'], accepted: ['nimokakawarazu'], explanation: 'にもかかわらず means "despite / in spite of".' },
    { en: 'While it is busy, it is rewarding.', prompt: '忙しい___、やりがいがあります。', answer: '一方で', distractors: ['おかげで', 'せいで', 'ために'], accepted: ['ippoude'], explanation: '一方で contrasts two coexisting sides ("on the other hand / while").' },
    { en: 'Despite being late, the shop is still full.', prompt: '遅い時間___、店はまだ満席です。', answer: 'にもかかわらず', distractors: ['のおかげで', 'につれて', 'に関して'], accepted: ['nimokakawarazu'], explanation: 'Formal concession uses にもかかわらず.' },
  ],
  43: [
    { en: 'When busy, I tend to forget lunch.', prompt: '忙しいと昼ごはんを忘れ___です。', answer: 'がち', distractors: ['らしい', 'っぽい', 'はず'], accepted: ['gachi'], explanation: 'Verb-stem + がち expresses an undesirable tendency ("tend to").' },
    { en: 'Today has truly spring-like weather.', prompt: '今日は春___天気ですね。', answer: 'らしい', distractors: ['がち', 'わけ', 'ながら'], accepted: ['rashii'], explanation: 'Noun + らしい expresses typical/ideal qualities ("truly spring-like").' },
    { en: 'This coffee tastes a bit watery.', prompt: 'このコーヒーは少し水___です。', answer: 'っぽい', distractors: ['がち', 'はず', 'わけ'], accepted: ['ppoi'], explanation: 'Noun + っぽい expresses a "-ish / -y" impression.' },
  ],
  44: [
    { en: 'It is not that I dislike sweets.', prompt: '甘いものがきらいな___ではありません。', answer: 'わけ', distractors: ['はず', 'こと', 'ため'], accepted: ['wake'], explanation: 'わけではない softens a statement ("it does not mean that...").' },
    { en: 'Just because it is expensive doesn’t necessarily mean it is tasty.', prompt: '高いからといっておいしい___。', answer: 'とは限らない', distractors: ['わけではない', 'にちがいない', 'はずだ'], accepted: ['towakagiranai'], explanation: 'とは限らない means "not necessarily".' },
    { en: 'I am not saying I won’t help.', prompt: '手伝わない___ではありません。', answer: 'わけ', distractors: ['はず', 'そう', 'まま'], accepted: ['wake'], explanation: 'Partial negation uses わけではない / わけではありません.' },
  ],
  45: [
    { en: 'I want to hear opinions regarding this plan.', prompt: 'この計画___意見を聞きたいです。', answer: 'に関して', distractors: ['に対して', 'につれて', 'のおかげで'], accepted: ['nikanshite'], explanation: 'に関して means "regarding / concerning".' },
    { en: 'I have a question regarding the reservation.', prompt: '予約___質問があります。', answer: 'に関して', distractors: ['につれて', 'のせいで', 'にもかかわらず'], accepted: ['nikanshite'], explanation: '予約に関して = regarding the reservation.' },
    { en: 'Staff must be polite toward guests.', prompt: 'スタッフはお客さん___丁寧でなければなりません。', answer: 'に対して', distractors: ['に関して', 'につれて', 'によって'], accepted: ['nitaishite'], explanation: 'に対して marks the target of an attitude/action ("toward").' },
  ],
  46: [
    { en: 'It’s an important meeting, so I cannot miss it.', prompt: '大切な会議なので休む___。', answer: 'わけにはいかない', distractors: ['わけではない', 'とは限らない', 'はずがない'], accepted: ['wakeniwaikanai'], explanation: 'わけにはいかない means "cannot afford to / socially impossible to".' },
    { en: 'Since I promised, I cannot fail to go.', prompt: '約束したので、行かない___。', answer: 'わけにはいかない', distractors: ['わけではない', 'かもしれない', 'にちがいない'], accepted: ['wakeniwaikanai'], explanation: 'Double negative 行かないわけにはいかない = cannot help but go.' },
    { en: 'Given the circumstances, I have no choice but to accept.', prompt: '事情があるので、受け入れ___。', answer: 'ざるを得ない', distractors: ['わけにはいかない', 'わけではない', 'とは限らない'], accepted: ['zaruwoenai'], explanation: 'ざるを得ない means "have no choice but to".' },
  ],
  47: [
    { en: 'As experience grew, confidence built up.', prompt: '経験が増える___、自信がついた。', answer: 'につれて', distractors: ['に対して', 'に関して', 'にもかかわらず'], accepted: ['nitsurete'], explanation: 'につれて links two gradual parallel changes ("as X, Y").' },
    { en: 'As time passed, popularity spread.', prompt: '時間がたつ___、人気が広がった。', answer: 'につれて', distractors: ['のおかげで', 'に対して', 'わけではない'], accepted: ['nitsurete'], explanation: '時間がたつにつれて = as time goes by.' },
    { en: 'As autumn deepens, evenings get cooler.', prompt: '秋が深まる___、夜が涼しくなる。', answer: 'にしたがって', distractors: ['に関して', 'にもかかわらず', 'のせいで'], accepted: ['nishitagatte'], explanation: 'にしたがって also expresses proportional change ("as X progresses").' },
  ],
  48: [
    { en: 'Therefore, we will adopt the new policy.', prompt: '___、新しい方針を採用します。', answer: 'したがって', distractors: ['すなわち', '一方で', 'にもかかわらず'], accepted: ['shitagatte'], explanation: 'したがって is a formal discourse marker meaning "therefore / consequently".' },
    { en: 'In other words, quality comes first.', prompt: '___、品質が一番大切だということです。', answer: 'すなわち', distractors: ['したがって', 'しかし', 'それでも'], accepted: ['sunawachi'], explanation: 'すなわち means "namely / in other words".' },
    { en: 'Time truly flies fast. (general truth)', prompt: '時間がたつのは本当に早い___。', answer: 'ものだ', distractors: ['わけだ', 'はずだ', 'せいだ'], accepted: ['monoda'], explanation: 'ものだ expresses a heartfelt general truth or reflection.' },
  ],
};
