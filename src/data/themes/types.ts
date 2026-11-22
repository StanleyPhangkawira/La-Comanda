export type WorldWindowStyle =
  | 'café'
  | 'arched'
  | 'clockwork'
  | 'stained'
  | 'porthole'
  | 'loft'
  | 'greenhouse'
  | 'starry';

export type WorldPlantStyle =
  | 'bush'
  | 'olive'
  | 'topiary'
  | 'citrus'
  | 'palm'
  | 'monstera'
  | 'hibiscus'
  | 'bonsai';

export interface WorldThemePalette {
  worldNumber: number;
  name: string;
  // Room & Walls
  stageBg: string;
  wallOuterRim: string;
  wallBg: string;
  wainscoting: string;
  // Windows
  windowStyle: WorldWindowStyle;
  shutterDark: string;
  shutterLight: string;
  windowFrame: string;
  skyTop: string;
  skyBottom: string;
  flowerBoxDark: string;
  flowerBoxLight: string;
  // Dining Floor
  floorBase: string;
  floorTileA: string;
  floorTileB: string;
  pebbleColor: string;
  // Host Carpet
  carpetBorder: string;
  carpetOuter: string;
  carpetInner: string;
  carpetFringe: string;
  doorWood: string;
  doorGlass: string;
  // Tables & Empty Chairs
  tableSide: string;
  tableTop: string;
  tableDirtyTop: string;
  clothShadow: string;
  clothTop: string;
  clothInner: string;
  runnerColor: string;
  chairLeg: string;
  chairWood: string;
  emptyChairTop: string;
  emptyChairFront: string;
  emptyChairShadow: string;
  emptyChairHighlight: string;
  // Corner Plants
  plantStyle: WorldPlantStyle;
  potDark: string;
  potRim: string;
  leafDark: string;
  leafMid: string;
  leafLight: string;
  berryA: string;
  berryB: string;
  // Chef & Kitchen Area
  kitchenBorder: string;
  kitchenBg: string;
  kitchenTileA: string;
  kitchenTileB: string;
  alcoveOuter: string;
  alcoveInner: string;
  awningA: string;
  awningB: string;
  passShadow: string;
  passOuter: string;
  passInner: string;
  passAccent: string;
}
