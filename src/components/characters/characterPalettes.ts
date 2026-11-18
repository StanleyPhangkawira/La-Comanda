export interface CharacterStyle {
  skinTop: string;
  skinFront: string;
  skinShadow: string;
  hairTop: string;
  hairFront: string;
  hairHighlight: string;
  shirtTop: string;
  shirtFront: string;
  shirtShadow: string;
  shirtAccent: string;
  cheek: string;
  hairStyle: 'spiky' | 'buns' | 'bob' | 'beret' | 'afro' | 'cap' | 'glasses' | 'beanie';
  hasFreckles?: boolean;
}

export const SHADOW_INK = '#24121D';
export const EYE_INK = '#2A1824';

/** 5 remaining regular customer sprite indices (excluding beret Artist, glasses Nerd, beanie Writer) */
export const REGULAR_STYLE_INDICES = [0, 1, 2, 5, 6] as const;
export const ARTIST_STYLE_INDEX = 3;
export const NERD_STYLE_INDEX = 4;
export const WRITER_STYLE_INDEX = 7;

export const CHARACTER_STYLES: CharacterStyle[] = [
  {
    skinTop: '#FFE2CC',
    skinFront: '#F3C19D',
    skinShadow: '#DC9F77',
    hairTop: '#563330',
    hairFront: '#381F1D',
    hairHighlight: '#7D4E49',
    shirtTop: '#E56B6F',
    shirtFront: '#B84A4E',
    shirtShadow: '#872F33',
    shirtAccent: '#FFE2DE',
    cheek: '#F28482',
    hairStyle: 'spiky',
    hasFreckles: true,
  },
  {
    skinTop: '#F9D1B4',
    skinFront: '#E2AC88',
    skinShadow: '#C78A65',
    hairTop: '#36305C',
    hairFront: '#211D3B',
    hairHighlight: '#5A528D',
    shirtTop: '#56A3A6',
    shirtFront: '#3B7B7E',
    shirtShadow: '#265658',
    shirtAccent: '#D8F5F3',
    cheek: '#EE968B',
    hairStyle: 'buns',
  },
  {
    skinTop: '#DEA378',
    skinFront: '#BC8058',
    skinShadow: '#9B633F',
    hairTop: '#332118',
    hairFront: '#1F120C',
    hairHighlight: '#593B2C',
    shirtTop: '#F5B53B',
    shirtFront: '#C8891B',
    shirtShadow: '#966109',
    shirtAccent: '#FFF4CE',
    cheek: '#D87467',
    hairStyle: 'afro',
  },
  {
    skinTop: '#FFE7D8',
    skinFront: '#F0C5AC',
    skinShadow: '#D7A183',
    hairTop: '#B55347',
    hairFront: '#84342B',
    hairHighlight: '#DA7467',
    shirtTop: '#6A994E',
    shirtFront: '#4B7235',
    shirtShadow: '#325121',
    shirtAccent: '#E3F2D0',
    cheek: '#F28F8B',
    hairStyle: 'beret',
    hasFreckles: true,
  },
  {
    skinTop: '#F3C6A0',
    skinFront: '#D8A278',
    skinShadow: '#BA8056',
    hairTop: '#674535',
    hairFront: '#442B1F',
    hairHighlight: '#8F6450',
    shirtTop: '#6C7A9C',
    shirtFront: '#4C5877',
    shirtShadow: '#333C54',
    shirtAccent: '#DCE4F4',
    cheek: '#E48A7E',
    hairStyle: 'glasses',
  },
  {
    skinTop: '#BD8359',
    skinFront: '#98633E',
    skinShadow: '#764829',
    hairTop: '#2E2236',
    hairFront: '#1B1321',
    hairHighlight: '#503C5D',
    shirtTop: '#E07A5F',
    shirtFront: '#B3553D',
    shirtShadow: '#873A26',
    shirtAccent: '#FFE4DA',
    cheek: '#C96A5C',
    hairStyle: 'bob',
  },
  {
    skinTop: '#FFE3CE',
    skinFront: '#EDC0A0',
    skinShadow: '#D29B78',
    hairTop: '#855240',
    hairFront: '#5D3528',
    hairHighlight: '#AD725C',
    shirtTop: '#9570B0',
    shirtFront: '#6A4C80',
    shirtShadow: '#4A325C',
    shirtAccent: '#EFE2F8',
    cheek: '#EF8D8A',
    hairStyle: 'cap',
  },
  {
    skinTop: '#EAC09A',
    skinFront: '#CE976D',
    skinShadow: '#AE764C',
    hairTop: '#4A2F2A',
    hairFront: '#2E1B18',
    hairHighlight: '#734C44',
    shirtTop: '#4EA889',
    shirtFront: '#367E65',
    shirtShadow: '#235A46',
    shirtAccent: '#D3F4E8',
    cheek: '#DF8075',
    hairStyle: 'beanie',
  },
];
