import { getLevelInWorld, getWorldForLevel } from '../data/curriculum/worldScale';
import {
  createDefaultRoomCustomizationExtra,
  RoomCustomizationExtra,
  RoomElevationZone,
  RoomWallPanel,
} from '../utils/roomCustomizationTypes';

// Kept inline to avoid statically pulling the Room Editor chunk into the entry bundle.
const DEFAULT_WALL_THICKNESS = 24;
const DEFAULT_WALL_HEIGHT = 1120;

/**
 * World 2 (Patio Andaluz Courtyard) architectural upgrade:
 * Starting at Shift 2-18 through 2-32 (Tour 2 World 2), the courtyard gains
 * whitewashed perimeter walls, a wrap-around elevated corner gallery floor (`elevationY = 108`),
 * dark-timber railings, lush corner planters, and dual Andalusian staircases connecting the
 * ground courtyard to the upper gallery.
 */
export function hasWorld2CourtyardLoftForLevel(
  levelNumber: number,
  isCustomSession = false
): boolean {
  if (isCustomSession) return false;
  return getWorldForLevel(levelNumber) === 2 && getLevelInWorld(levelNumber) >= 18;
}

export const WORLD2_LOFT_ELEVATION_Y = 108;

/** Clockwise U-shaped upper gallery wrapping the back and both courtyard corners. */
const WORLD2_LOFT_CONTOUR: Array<[number, number]> = [
  [204, 74],
  [1096, 74],
  [1096, 390],
  [990, 390],
  [990, 274],
  [310, 274],
  [310, 390],
  [204, 390],
];

const WORLD2_COURTYARD_WALLS: RoomWallPanel[] = [
  {
    id: 'w2_courtyard_wall_back',
    x: 720,
    y: 74 - DEFAULT_WALL_THICKNESS * 0.5,
    length: 1416 + DEFAULT_WALL_THICKNESS * 2,
    bottomY: 0,
    height: 320,
    thickness: DEFAULT_WALL_THICKNESS,
    rotationY: 0,
    wallMaterialId: 'w2-wall',
    openings: [
      {
        id: 'w2_win_back_1',
        kind: 'WINDOW',
        offsetAlong: -374,
        width: 84,
        sillY: 122,
        height: 104,
        windowStyle: 'arched',
        frameColor: '#2A221E',
        shutterColor: '#1E4E9C',
      },
      {
        id: 'w2_win_back_2',
        kind: 'WINDOW',
        offsetAlong: -64,
        width: 84,
        sillY: 122,
        height: 104,
        windowStyle: 'arched',
        frameColor: '#2A221E',
        shutterColor: '#1E4E9C',
      },
      {
        id: 'w2_win_back_3',
        kind: 'WINDOW',
        offsetAlong: 246,
        width: 84,
        sillY: 122,
        height: 104,
        windowStyle: 'arched',
        frameColor: '#2A221E',
        shutterColor: '#1E4E9C',
      },
    ],
  },
  {
    id: 'w2_courtyard_wall_left',
    x: 12 - DEFAULT_WALL_THICKNESS * 0.5,
    y: 436,
    length: 724,
    bottomY: 0,
    height: 320,
    thickness: DEFAULT_WALL_THICKNESS,
    rotationY: Math.PI * 0.5,
    wallMaterialId: 'w2-wall',
    openings: [
      {
        id: 'w2_win_left_1',
        kind: 'WINDOW',
        offsetAlong: -140,
        width: 80,
        sillY: 122,
        height: 100,
        windowStyle: 'arched',
        frameColor: '#2A221E',
        shutterColor: '#1E4E9C',
      },
      {
        id: 'w2_win_left_2',
        kind: 'WINDOW',
        offsetAlong: 110,
        width: 80,
        sillY: 122,
        height: 100,
        windowStyle: 'arched',
        frameColor: '#2A221E',
        shutterColor: '#1E4E9C',
      },
    ],
  },
  {
    id: 'w2_courtyard_wall_right',
    x: 1428 + DEFAULT_WALL_THICKNESS * 0.5,
    y: 436,
    length: 724,
    bottomY: 0,
    height: 320,
    thickness: DEFAULT_WALL_THICKNESS,
    rotationY: -Math.PI * 0.5,
    wallMaterialId: 'w2-wall',
    openings: [
      {
        id: 'w2_win_right_1',
        kind: 'WINDOW',
        offsetAlong: -140,
        width: 80,
        sillY: 122,
        height: 100,
        windowStyle: 'arched',
        frameColor: '#2A221E',
        shutterColor: '#1E4E9C',
      },
      {
        id: 'w2_win_right_2',
        kind: 'WINDOW',
        offsetAlong: 110,
        width: 80,
        sillY: 122,
        height: 100,
        windowStyle: 'arched',
        frameColor: '#2A221E',
        shutterColor: '#1E4E9C',
      },
    ],
  },
];

const WORLD2_LOFT_ELEVATION_ZONE: RoomElevationZone = {
  id: 'w2_courtyard_loft',
  label: 'Courtyard Gallery',
  x: 650,
  y: 232,
  w: 892,
  d: 316,
  elevation: WORLD2_LOFT_ELEVATION_Y,
  hasSteps: false,
  hasRailing: true,
  materialStyle: 'WOOD_DECK',
  supportStyle: 'SUPPORTS',
  floorMaterialId: 'w2-floor',
  contour: WORLD2_LOFT_CONTOUR.map(([px, py]) => [px, py] as [number, number]),
};

const WORLD2_COURTYARD_LOFT_EXTRA: RoomCustomizationExtra = {
  ...createDefaultRoomCustomizationExtra(),
  roomShape: null,
  elevationZones: [WORLD2_LOFT_ELEVATION_ZONE],
  floorSlabs: [
    {
      id: 'ground_main',
      label: 'Courtyard Floor',
      story: '1F',
      kind: 'GROUND',
      elevationY: 0,
      contour: [
        [12, 74],
        [1428, 74],
        [1428, 798],
        [12, 798],
      ],
      supportStyle: 'SOLID',
      railingMode: 'NONE',
    },
    {
      id: 'w2_courtyard_loft',
      label: 'Courtyard Gallery',
      story: '2F',
      kind: 'UPPER',
      elevationY: WORLD2_LOFT_ELEVATION_Y,
      contour: WORLD2_LOFT_CONTOUR.map(([px, py]) => [px, py] as [number, number]),
      supportStyle: 'SUPPORTS',
      railingMode: 'AUTO',
      railingStyleId: 'fence_wrought_iron',
      hasSteps: false,
      materialStyle: 'STONE_TERRACE',
      floorMaterialId: 'w2-floor',
      fasciaHex: '#F3E9D8',
      trimHex: '#C85A2B',
    },
  ],
  wallPanels: WORLD2_COURTYARD_WALLS,
  staircases: [
    {
      id: 'w2_courtyard_stair_left',
      styleId: 'stair_w2',
      x: 500,
      y: 320,
      width: 78,
      run: 96,
      bottomY: 0,
      topY: WORLD2_LOFT_ELEVATION_Y,
      rotationY: 0,
      tintHex: '#C85A2B',
    },
    {
      id: 'w2_courtyard_stair_right',
      styleId: 'stair_w2',
      x: 812,
      y: 320,
      width: 78,
      run: 96,
      bottomY: 0,
      topY: WORLD2_LOFT_ELEVATION_Y,
      rotationY: 0,
      tintHex: '#C85A2B',
    },
  ],
  customProps: [
    {
      id: 'w2_loft_planter_l',
      kind: 'PLANTER',
      x: 256,
      y: 356,
      rotation: 0,
      scale: 0.9,
      variantId: 'prop_w2_planter',
      surfaceElevationY: WORLD2_LOFT_ELEVATION_Y,
    },
    {
      id: 'w2_loft_planter_r',
      kind: 'PLANTER',
      x: 1044,
      y: 356,
      rotation: 0,
      scale: 0.9,
      variantId: 'prop_w2_planter',
      surfaceElevationY: WORLD2_LOFT_ELEVATION_Y,
    },
  ],
  activeMaterials: {
    wall: 'w2-wall',
    trim: 'w2-trim',
  },
};

/**
 * Returns the campaign `RoomCustomizationExtra` for World 2 Shifts 2-18..2-32,
 * or `null` for all other shifts.
 */
export function buildWorld2CourtyardLoftExtra(
  levelNumber: number,
  isCustomSession = false
): RoomCustomizationExtra | null {
  if (!hasWorld2CourtyardLoftForLevel(levelNumber, isCustomSession)) return null;
  return WORLD2_COURTYARD_LOFT_EXTRA;
}
