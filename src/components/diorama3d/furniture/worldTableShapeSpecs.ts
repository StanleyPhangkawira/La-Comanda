import * as THREE from 'three';
import { Diorama2DThemeSpec } from '../../diorama2d/diorama2dThemes';
import { WorldStylistPalette } from '../../decor/props/TableCandleCenterpieces';
import { World1UnlitMaterialPool } from '../world1LightingAndMats';

export type WorldLegStyle =
  | 'CLASSIC'
  | 'SPLAYED_BRASS'
  | 'STEEL_SLED'
  | 'GOLD_CUFF'
  | 'BRASS_TURNED';

export interface WorldTableShapeSpec {
  isOctagon: boolean;
  tableRx: number;
  clothRx: number;
  borderHex: string;
  legStyle: WorldLegStyle;
}

export const AQUATIC_STYLIST_PALETTE: WorldStylistPalette = {
  skirtSide: '#123A82',
  skirtMain: '#1849A3',
  pleatHex: '#2563EB',
  scallopFill: '#FDE68A',
  topMain: '#1D54B5',
  topInner: '#2864CC',
  trimGold: '#FDE047',
  trimAccent: '#67E8F9',
  runnerShadow: '#CBD5E1',
  runnerMain: '#F8FAFC',
  runnerStripe: '#38BDF8',
  tasselFill: '#FACC15',
};

export function getWorldTableShapeSpec(
  theme: Diorama2DThemeSpec,
  isFurnitureUpgraded: boolean,
  th: number
): WorldTableShapeSpec {
  const isAquatic = theme.id === 'underwater';
  const w = theme.worldNumber ?? 1;

  if (isAquatic) {
    return {
      isOctagon: false,
      tableRx: 14,
      clothRx: 11,
      borderHex: isFurnitureUpgraded ? '#FDE047' : '#67E8F9',
      legStyle: 'BRASS_TURNED',
    };
  }

  if (!isFurnitureUpgraded) {
    return {
      isOctagon: false,
      tableRx: 18,
      clothRx: 13,
      borderHex: theme.worldTheme.passAccent,
      legStyle: 'CLASSIC',
    };
  }

  const isOctagon = w === 2 || w === 3 || w === 9;
  const isPill = w === 6 || w === 11;
  const tableRx = isOctagon
    ? 14
    : isPill
      ? Math.round(th * 0.46)
      : w === 10
        ? 9
        : w === 8 || w === 12
          ? 12
          : 18;
  const clothRx = isOctagon
    ? 11
    : isPill
      ? Math.round((th - 14) * 0.45)
      : Math.max(6, tableRx - 5);

  const borderMap: Record<number, string> = {
    1: theme.worldTheme.passAccent,
    2: '#38BDF8',
    3: '#F59E0B',
    4: '#F472B6',
    5: '#38BDF8',
    6: '#FACC15',
    7: '#4ADE80',
    8: '#FDE047',
    9: '#FBBF24',
    10: '#D97706',
    11: '#E2E8F0',
    12: '#FDE047',
  };

  const legStyle: WorldLegStyle =
    w === 6
      ? 'SPLAYED_BRASS'
      : w === 11
        ? 'STEEL_SLED'
        : w === 8 || w === 12
          ? 'GOLD_CUFF'
          : w === 3
            ? 'BRASS_TURNED'
            : 'CLASSIC';

  return {
    isOctagon,
    tableRx,
    clothRx,
    borderHex: borderMap[w] ?? theme.worldTheme.passAccent,
    legStyle,
  };
}

export interface WorldChairBuildResult {
  group: THREE.Group;
  cushionTopMesh: THREE.Mesh;
  cushionFrontMesh: THREE.Mesh;
  backRestMesh: THREE.Mesh;
  backTopMesh: THREE.Mesh;
  armMeshes: THREE.Mesh[];
  streakMesh: THREE.Mesh;
  suitTopMesh: THREE.Mesh;
  suitSideMesh: THREE.Mesh;
}

export interface WorldChairSharedGeos {
  chairFootGeo: THREE.BufferGeometry;
  chairBaseGeo: THREE.BufferGeometry;
  chairSeatTopGeo: THREE.BufferGeometry;
  chairPillBaseGeo: THREE.BufferGeometry;
  chairPillSeatTopGeo: THREE.BufferGeometry;
  chairBackBodyGeo: THREE.BufferGeometry;
  chairBackTopGeo: THREE.BufferGeometry;
  chairArmGeo: THREE.BufferGeometry;
  chairShadowGeo: THREE.BufferGeometry;
  streakDecalGeo: THREE.BufferGeometry;
  suitTopDecalGeo: THREE.BufferGeometry;
  suitSideDecalGeo: THREE.BufferGeometry;
}

export interface WorldStylistMakeoverResult {
  group: THREE.Group;
  flameMeshes: THREE.Mesh[];
}

export interface WorldChairBuildParams {
  dir: -1 | 1;
  theme: Diorama2DThemeSpec;
  isFurnitureUpgraded: boolean;
  mats: World1UnlitMaterialPool;
  shadowMat: THREE.Material;
  cMats: {
    top: THREE.Material;
    front: THREE.Material;
    shadow: THREE.Material;
    highlight: THREE.Material;
  };
  shared: WorldChairSharedGeos;
  trackLocal: <T extends THREE.BufferGeometry>(g: T) => T;
}
