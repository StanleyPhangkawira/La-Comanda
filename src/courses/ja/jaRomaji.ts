/**
 * Self-contained Japanese Romaji <-> Hiragana <-> Katakana normalizer.
 * Allows players to type romaji ("mizu", "koohii", "arigatou"), hiragana ("みず"),
 * katakana ("コーヒー"), or kanji ("水") without needing an OS Japanese IME.
 */

const KATAKANA_OFFSET = 0x30a1 - 0x3041;

/** Converts Katakana characters (ァ–ヶ) to Hiragana (ぁ–ゖ) for canonical comparison. */
export function katakanaToHiragana(input: string): string {
  let out = '';
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    if (code >= 0x30a1 && code <= 0x30f6) {
      out += String.fromCharCode(code - KATAKANA_OFFSET);
    } else if (input[i] === 'ー') {
      // Normalize prolonged sound mark to matching vowel or strip during loose compare
      out += 'ー';
    } else {
      out += input[i];
    }
  }
  return out;
}

const ROMAJI_TABLE: ReadonlyArray<readonly [string, string]> = [
  // 3-char combos (yoon + extended katakana)
  ['kya', 'きゃ'], ['kyu', 'きゅ'], ['kyo', 'きょ'],
  ['sha', 'しゃ'], ['shu', 'しゅ'], ['sho', 'しょ'], ['sya', 'しゃ'], ['syu', 'しゅ'], ['syo', 'しょ'],
  ['cha', 'ちゃ'], ['chu', 'ちゅ'], ['cho', 'ちょ'], ['tya', 'ちゃ'], ['tyu', 'ちゅ'], ['tyo', 'ちょ'],
  ['nya', 'にゃ'], ['nyu', 'にゅ'], ['nyo', 'にょ'],
  ['hya', 'ひゃ'], ['hyu', 'ひゅ'], ['hyo', 'ひょ'],
  ['mya', 'みゃ'], ['myu', 'みゅ'], ['myo', 'みょ'],
  ['rya', 'りゃ'], ['ryu', 'りゅ'], ['ryo', 'りょ'],
  ['gya', 'ぎゃ'], ['gyu', 'ぎゅ'], ['gyo', 'ぎょ'],
  ['jya', 'じゃ'], ['jyu', 'じゅ'], ['jyo', 'じょ'], ['zya', 'じゃ'], ['zyu', 'じゅ'], ['zyo', 'じょ'],
  ['bya', 'びゃ'], ['byu', 'びゅ'], ['byo', 'びょ'],
  ['pya', 'ぴゃ'], ['pyu', 'ぴゅ'], ['pyo', 'ぴょ'],
  ['shi', 'し'], ['chi', 'ち'], ['tsu', 'つ'],
  // 2-char combos
  ['ja', 'じゃ'], ['ju', 'じゅ'], ['jo', 'じょ'],
  ['fa', 'ふぁ'], ['fi', 'ふぃ'], ['fe', 'ふぇ'], ['fo', 'ふぉ'],
  ['ti', 'ち'], ['tu', 'つ'], ['si', 'し'], ['zi', 'じ'], ['hu', 'ふ'],
  ['ka', 'か'], ['ki', 'き'], ['ku', 'く'], ['ke', 'け'], ['ko', 'こ'],
  ['sa', 'さ'], ['su', 'す'], ['se', 'せ'], ['so', 'そ'],
  ['ta', 'た'], ['te', 'て'], ['to', 'と'],
  ['na', 'な'], ['ni', 'に'], ['nu', 'ぬ'], ['ne', 'ね'], ['no', 'の'],
  ['ha', 'は'], ['hi', 'ひ'], ['fu', 'ふ'], ['he', 'へ'], ['ho', 'ほ'],
  ['ma', 'ま'], ['mi', 'み'], ['mu', 'む'], ['me', 'め'], ['mo', 'も'],
  ['ya', 'や'], ['yu', 'ゆ'], ['yo', 'よ'],
  ['ra', 'ら'], ['ri', 'り'], ['ru', 'る'], ['re', 'れ'], ['ro', 'ろ'],
  ['wa', 'わ'], ['wo', 'を'],
  ['ga', 'が'], ['gi', 'ぎ'], ['gu', 'ぐ'], ['ge', 'げ'], ['go', 'ご'],
  ['za', 'ざ'], ['ji', 'じ'], ['zu', 'ず'], ['ze', 'ぜ'], ['zo', 'ぞ'],
  ['da', 'だ'], ['di', 'ぢ'], ['du', 'づ'], ['de', 'で'], ['do', 'ど'],
  ['ba', 'ば'], ['bi', 'び'], ['bu', 'ぶ'], ['be', 'べ'], ['bo', 'ぼ'],
  ['pa', 'ぱ'], ['pi', 'ぴ'], ['pu', 'ぷ'], ['pe', 'ぺ'], ['po', 'ぽ'],
  ["n'", 'ん'],
  // 1-char vowels
  ['a', 'あ'], ['i', 'い'], ['u', 'う'], ['e', 'え'], ['o', 'お'],
];

const VOWELS = new Set(['a', 'i', 'u', 'e', 'o', 'y']);

/** Converts Latin romaji (including macrons ā/ī/ū/ē/ō) to Hiragana. */
export function romajiToHiragana(raw: string): string {
  const s = raw
    .toLowerCase()
    .replace(/ā/g, 'aa')
    .replace(/ī/g, 'ii')
    .replace(/ū/g, 'uu')
    .replace(/ē/g, 'ee')
    .replace(/ō/g, 'ou')
    .replace(/[\s\-'.!?、。？！「」]/g, '');

  let out = '';
  let i = 0;
  while (i < s.length) {
    // Small tsu for doubled consonants (kk, tt, pp, ss, cc, etc., excluding nn)
    if (
      i + 1 < s.length &&
      s[i] === s[i + 1] &&
      /[bcdfghjklmpqrstvwxz]/.test(s[i])
    ) {
      out += 'っ';
      i += 1;
      continue;
    }

    let matched = false;
    for (const [rom, kana] of ROMAJI_TABLE) {
      if (s.startsWith(rom, i)) {
        out += kana;
        i += rom.length;
        matched = true;
        break;
      }
    }
    if (matched) continue;

    // Standalone 'n' before consonant or end of string -> ん
    if (s[i] === 'n' && (i + 1 >= s.length || !VOWELS.has(s[i + 1]))) {
      out += 'ん';
      i += 1;
      continue;
    }

    out += s[i];
    i += 1;
  }
  return out;
}

/**
 * Normalizes any Japanese input (Kanji, Hiragana, Katakana, or Romaji) to a canonical
 * comparison key: removes spaces/punctuation, folds Katakana -> Hiragana, folds Romaji -> Hiragana,
 * and collapses prolonged vowel marks (`ー`) so "koohii", "kohi", and "コーヒー" all match cleanly.
 */
export function normalizeJapaneseForCompare(raw: string): string {
  const stripped = raw
    .trim()
    .replace(/[\s\-'.!?,、。？！「」『』（）()]/g, '');
  if (!stripped) return '';
  const hasLatin = /[a-zA-ZāīūēōĀĪŪĒŌ]/.test(stripped);
  const kanaFolded = hasLatin
    ? romajiToHiragana(stripped)
    : katakanaToHiragana(stripped);
  return kanaFolded
    .replace(/ー/g, '')
    .replace(/([あいうえお])\1+/g, '$1')
    .replace(/([おこごそぞとどのほぼぽもよろを])う/g, '$1');
}
