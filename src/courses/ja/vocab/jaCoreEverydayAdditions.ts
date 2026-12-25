import { JaVocabTuple } from './helpers';

/**
 * High-frequency everyday Japanese essentials that were missing from the catalog.
 * Uses brand-new IDs so existing player saves remain 100% compatible.
 */
export const JA_CORE_EVERYDAY_TUPLES: ReadonlyArray<JaVocabTuple> = [
  ['ja_v_suru', 'irr_verb', 'する', 'する', 'suru', 'do', 'grammar_words', 1, 5, '毎日勉強します。', 'I study every day.'],
  ['ja_v_aru', 'u_verb', 'ある', 'ある', 'aru', 'exist / have (things)', 'grammar_words', 1, 7, 'テーブルに水があります。', 'There is water on the table.'],
  ['ja_v_iru', 'ru_verb', 'いる', 'いる', 'iru', 'exist / be (living)', 'grammar_words', 2, 1, 'ここに友だちがいます。', 'A friend is here.'],
  ['ja_n_hi', 'noun', '日', 'ひ', 'hi', 'day', 'numbers_time', 2, 4, '今日はいい日です。', 'Today is a good day.'],
  ['ja_a_ii', 'i_adj', 'いい', 'いい', 'ii', 'good', 'food_drink', 1, 4, 'このコーヒーはいいですね。', 'This coffee is good, isn’t it?'],
  ['ja_a_warui', 'i_adj', '悪い', 'わるい', 'warui', 'bad', 'food_drink', 1, 10, '天気が悪いです。', 'The weather is bad.'],
  ['ja_p_watashi', 'phrase', '私', 'わたし', 'watashi', 'I / me', 'grammar_words', 1, 2, '私は学生です。', 'I am a student.'],
  ['ja_p_anata', 'phrase', 'あなた', 'あなた', 'anata', 'you', 'grammar_words', 1, 2, 'あなたは先生ですか。', 'Are you a teacher?'],
  ['ja_p_kore', 'phrase', 'これ', 'これ', 'kore', 'this (near me)', 'grammar_words', 1, 4, 'これをください。', 'Please give me this.'],
  ['ja_p_sore', 'phrase', 'それ', 'それ', 'sore', 'that (near you)', 'grammar_words', 1, 4, 'それはお茶です。', 'That is tea.'],
  ['ja_p_koko', 'phrase', 'ここ', 'ここ', 'koko', 'here', 'home', 1, 7, 'ここは静かです。', 'Here is quiet.'],
  ['ja_p_totemo', 'phrase', 'とても', 'とても', 'totemo', 'very', 'grammar_words', 1, 9, 'このパンはとてもおいしいです。', 'This bread is very delicious.'],
  ['ja_p_demo', 'phrase', 'でも', 'でも', 'demo', 'but / however', 'connectors', 1, 9, '高いですが、でもおいしいです。', 'It is pricey, but delicious.'],
  ['ja_p_kara', 'phrase', 'から', 'から', 'kara', 'because / from', 'connectors', 1, 13, '熱いから気をつけてください。', 'Please be careful because it is hot.'],
  ['ja_p_takusan', 'phrase', 'たくさん', 'たくさん', 'takusan', 'a lot / many', 'grammar_words', 1, 13, 'メニューがたくさんあります。', 'There are many items on the menu.'],
  ['ja_p_sukoshi', 'phrase', '少し', 'すこし', 'sukoshi', 'a little / a few', 'grammar_words', 1, 14, '少し待ってください。', 'Please wait a little.'],
];
