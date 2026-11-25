export interface OstTrackInfo {
  id: 'bossa_town' | 'relaxing_jazz' | 'upbeat_swing' | 'menu_jazz';
  title: string;
  composer: string;
  src: string;
}

export const MENU_OST_TRACK: OstTrackInfo = {
  id: 'menu_jazz',
  title: 'Jazz Study',
  composer: 'Alex Morgan',
  src: './assets/aistudio/alex-morgan-jazz-study-music-563581_69a04082.mp3',
};

export const SHIFT_OST_TRACKS: OstTrackInfo[] = [
  {
    id: 'bossa_town',
    title: 'Bossa Town',
    composer: 'CC0 Acoustic Lounge',
    src: './audio/ost/bossa_town.mp3',
  },
  {
    id: 'relaxing_jazz',
    title: 'Relaxing Jazz',
    composer: 'AtlasAudio',
    src: './audio/ost/atlasaudio-relaxing-jazz-621593.mp3',
  },
  {
    id: 'upbeat_swing',
    title: 'Upbeat Swing',
    composer: 'AtlasAudio',
    src: './audio/ost/atlasaudio-upbeat-swing-625742.mp3',
  },
];

export const OST_TRACKS: OstTrackInfo[] = [MENU_OST_TRACK, ...SHIFT_OST_TRACKS];

export type SfxKey =
  | 'platePut1'
  | 'platePut2'
  | 'dishTake1'
  | 'dishTake2'
  | 'drinkClink1'
  | 'drinkClink2'
  | 'menuOpen'
  | 'menuClose'
  | 'guestArrive'
  | 'seatPop'
  | 'stoveIgnite'
  | 'cookSizzle'
  | 'orderBell'
  | 'seasoning'
  | 'uiClick'
  | 'uiNode'
  | 'uiBack'
  | 'shiftVictory'
  | 'victoryJazz'
  | 'defeatJazz'
  | 'errorBuzz'
  | 'angryStrike'
  | 'electricLoop'
  | 'cashierKaChing'
  | 'vintageCashDrawer'
  | 'cookFry1'
  | 'cookFry2'
  | 'cookBoil1'
  | 'cookBoil2'
  | 'cookChop1'
  | 'cookChop2'
  | 'seatMatchBling'
  | 'coinClink4'
  | 'coinClink7'
  | 'coinDrop'
  | 'stylistFinish';

export interface SfxAssetSpec {
  src: string;
  volume: number;
  loop?: boolean;
  sprite?: Record<string, [number, number]>;
}

export const SFX_PATHS: Record<SfxKey, SfxAssetSpec> = {
  platePut1: { src: './audio/sfx/plate_put_1.ogg', volume: 0.55 },
  platePut2: { src: './audio/sfx/plate_put_2.ogg', volume: 0.55 },
  dishTake1: { src: './audio/sfx/dish_take_1.ogg', volume: 0.6 },
  dishTake2: { src: './audio/sfx/dish_take_2.ogg', volume: 0.6 },
  drinkClink1: { src: './audio/sfx/drink_clink_1.ogg', volume: 0.55 },
  drinkClink2: { src: './audio/sfx/drink_clink_2.ogg', volume: 0.55 },
  menuOpen: { src: './audio/sfx/menu_open.ogg', volume: 0.5 },
  menuClose: { src: './audio/sfx/menu_close.ogg', volume: 0.45 },
  guestArrive: {
    src: './assets/aistudio/universfield-bell-ring-123742_9417bd15.mp3',
    volume: 0.24,
  },
  seatPop: { src: './audio/sfx/seat_pop.ogg', volume: 0.5 },
  stoveIgnite: { src: './audio/sfx/stove_ignite.ogg', volume: 0.45 },
  cookSizzle: { src: './audio/sfx/cook_sizzle.ogg', volume: 0.22 },
  cookFry1: { src: './audio/sfx/cook_fry_1.mp3', volume: 0.18 },
  cookFry2: { src: './audio/sfx/cook_fry_2.mp3', volume: 0.19 },
  cookBoil1: { src: './audio/sfx/cook_boil_1.mp3', volume: 0.22 },
  cookBoil2: { src: './audio/sfx/cook_boil_2.mp3', volume: 0.2 },
  cookChop1: { src: './audio/sfx/cook_chop_1.mp3', volume: 0.24 },
  cookChop2: { src: './audio/sfx/cook_chop_2.mp3', volume: 0.24 },
  orderBell: { src: './audio/sfx/order_bell.ogg', volume: 0.48 },
  seasoning: { src: './audio/sfx/seasoning_shake.ogg', volume: 0.35 },
  uiClick: { src: './audio/sfx/ui_click.ogg', volume: 0.38 },
  uiNode: { src: './audio/sfx/ui_node.ogg', volume: 0.45 },
  uiBack: { src: './audio/sfx/ui_back.ogg', volume: 0.38 },
  shiftVictory: { src: './audio/sfx/shift_victory.ogg', volume: 0.65 },
  victoryJazz: {
    src: './assets/aistudio/hitslab-jazz-restaurant-cafe-626446_8a4ba936.mp3',
    volume: 0.72,
    sprite: { win: [21000, 8180] },
  },
  defeatJazz: {
    src: './assets/aistudio/freesound_community-short-jazz-solo-79737_8d75e997.mp3',
    volume: 0.72,
  },
  electricLoop: {
    src: './assets/aistudio/freesound_community-electricity-101990_45d476be.mp3',
    volume: 0.34,
    loop: true,
  },
  cashierKaChing: {
    src: './assets/aistudio/u_byub5wd934-cashier-quotka-chingquot-sound-effect-129698_ae6702f6.mp3',
    volume: 0.26,
  },
  vintageCashDrawer: {
    src: './assets/aistudio/vadim_makes_sound-vintage-cash-drawer-open-1-547824_d3adec6c.mp3',
    volume: 0.26,
  },
  seatMatchBling: {
    src: './assets/aistudio/u_o8xh7gwsrj-correct_answer_toy_bi-bling-476370_0de91cf7.mp3',
    volume: 0.72,
  },
  coinClink4: {
    src: './assets/aistudio/alexzavesa-clinking-coins-4-468430_1d656123.mp3',
    volume: 0.24,
  },
  coinClink7: {
    src: './assets/aistudio/alexzavesa-clinking-coins-7-468427_c79564dc.mp3',
    volume: 0.28,
  },
  coinDrop: {
    src: './assets/aistudio/universfield-coin-drop-229314_af8a9ec4.mp3',
    volume: 0.34,
  },
  errorBuzz: { src: './audio/sfx/error_buzz.ogg', volume: 0.48 },
  angryStrike: { src: './audio/sfx/angry_strike.ogg', volume: 0.55 },
  stylistFinish: { src: './audio/sfx/stylist_finish.ogg', volume: 0.46 },
};

export const COOKING_VARIATION_KEYS: SfxKey[] = [
  'cookFry1',
  'cookFry2',
  'cookBoil1',
  'cookBoil2',
  'cookChop1',
  'cookChop2',
];

export const PRELOAD_CORE_SFX_KEYS: SfxKey[] = [
  'uiClick',
  'uiNode',
  'uiBack',
  'seatPop',
  'platePut1',
  'platePut2',
  'dishTake1',
  'dishTake2',
  'orderBell',
  'guestArrive',
  'cookFry1',
  'cookFry2',
  'cookBoil1',
  'cookBoil2',
  'cookChop1',
  'cookChop2',
  'cashierKaChing',
  'vintageCashDrawer',
  'seatMatchBling',
  'coinClink4',
  'coinClink7',
  'coinDrop',
  'electricLoop',
  'menuOpen',
  'menuClose',
  'drinkClink1',
  'drinkClink2',
  'seasoning',
  'stylistFinish',
  'victoryJazz',
  'defeatJazz',
];

export const AUDIO_PREFS_KEY = 'la_comanda_audio_prefs_v1';

export interface AudioPrefs {
  isMuted: boolean;
  isMusicMuted: boolean;
  isSfxMuted: boolean;
  musicVolume: number;
  sfxVolume: number;
}

export function clampVolume(value: unknown, fallback: number = 1): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(1, Math.max(0, value));
}
