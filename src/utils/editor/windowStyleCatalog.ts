import type { WorldWindowStyle } from '../../data/themes/types';

export interface WindowStyleSwatchSpec {
  id: WorldWindowStyle;
  label: string;
  primaryHex: string;
  secondaryHex: string;
  hasShuttersByDefault: boolean;
}

/**
 * All 8 World Window Styles unified across BOTH Scenic Windows (exterior sky & flower-box
 * windows) and carved Wall Windows (see-through openings on any wall).
 */
export const WORLD_WINDOW_STYLE_CATALOG: readonly WindowStyleSwatchSpec[] = [
  {
    id: 'café',
    label: 'Café Bistro',
    primaryHex: '#5A3122',
    secondaryHex: '#A6E3FA',
    hasShuttersByDefault: true,
  },
  {
    id: 'arched',
    label: 'Arched Terrace',
    primaryHex: '#7A462B',
    secondaryHex: '#FDE68A',
    hasShuttersByDefault: true,
  },
  {
    id: 'clockwork',
    label: 'Clockwork Brass',
    primaryHex: '#D4A548',
    secondaryHex: '#2C2232',
    hasShuttersByDefault: false,
  },
  {
    id: 'stained',
    label: 'Stained Glass',
    primaryHex: '#BE185D',
    secondaryHex: '#38BDF8',
    hasShuttersByDefault: true,
  },
  {
    id: 'porthole',
    label: 'Nautical Porthole',
    primaryHex: '#C59B43',
    secondaryHex: '#60A5FA',
    hasShuttersByDefault: false,
  },
  {
    id: 'loft',
    label: 'Industrial Loft',
    primaryHex: '#2F333C',
    secondaryHex: '#CBD5E1',
    hasShuttersByDefault: false,
  },
  {
    id: 'greenhouse',
    label: 'Greenhouse',
    primaryHex: '#2F6F4E',
    secondaryHex: '#BBF7D0',
    hasShuttersByDefault: false,
  },
  {
    id: 'starry',
    label: 'Starry Night',
    primaryHex: '#312E81',
    secondaryHex: '#FDE047',
    hasShuttersByDefault: true,
  },
];

export const WINDOW_FRAME_AND_SHUTTER_SWATCHES: ReadonlyArray<{
  id: string;
  label: string;
  hex: string;
}> = [
  { id: 'win_frame_espresso', label: 'Espresso Frame', hex: '#3B2331' },
  { id: 'win_frame_terracotta', label: 'Terracotta Frame', hex: '#B4532A' },
  { id: 'win_frame_cream', label: 'Cream Frame', hex: '#FFF7E6' },
  { id: 'win_frame_sage', label: 'Sage Frame', hex: '#3F7254' },
  { id: 'win_frame_brass', label: 'Brass Frame', hex: '#D4A548' },
  { id: 'win_frame_cobalt', label: 'Cobalt Frame', hex: '#2563EB' },
  { id: 'win_frame_rose', label: 'Bistro Rose', hex: '#BE3F5C' },
];
