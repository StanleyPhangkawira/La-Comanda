import type { CustomRoomShape } from '../../utils/roomCustomizationTypes';
import type { ObstacleRect } from '../floorPathfinding';
import type { ExperimentalWorldId, FloorTierZone } from './topologyTypesAndMeta';

/**
 * Grounded, playable multi-level Hotel Dash-style architecture specs for the
 * 5 Experimental 3D Worlds. Returns exact tiers, stair portals, and interior
 * solid obstacles in canonical floor coordinates so pathfinding & 3D geometry match 1:1.
 */
export function getExperimentalWorldTopology(
  expId: ExperimentalWorldId,
  leftX: number,
  rightX: number,
  topY: number,
  botY: number
): { tiers: FloorTierZone[]; obstacles: ObstacleRect[]; defaultShape: CustomRoomShape } {
  const w = rightX - leftX;
  const h = botY - topY;

  switch (expId) {
    case 'underwater': {
      const deckW = Math.min(460, w * 0.34);
      const deckD = Math.min(250, h * 0.34);
      const deckX = leftX + 200 + deckW * 0.5;
      const deckY = topY + 34 + deckD * 0.5;

      const sunkenW = Math.min(340, w * 0.25);
      const sunkenD = Math.min(190, h * 0.26);
      const sunkenX = rightX - 240 - sunkenW * 0.5;
      const sunkenY = botY - 40 - sunkenD * 0.5;

      return {
        defaultShape: 'RECT',
        tiers: [
          {
            id: 'exp-aquatic-deck',
            x: deckX,
            y: deckY,
            w: deckW,
            d: deckD,
            elevation: 36,
            hasRailing: true,
            hasSteps: true,
            stairPortals: [
              {
                id: 'exp-aquatic-deck-stairs',
                x: deckX + 24,
                y: deckY + deckD * 0.5,
                side: 'front',
                width: 110,
                runLength: 52,
                targetElevation: 36,
              },
            ],
          },
          {
            id: 'exp-aquatic-sunken',
            x: sunkenX,
            y: sunkenY,
            w: sunkenW,
            d: sunkenD,
            elevation: -18,
            hasRailing: true,
            hasSteps: true,
            stairPortals: [
              {
                id: 'exp-aquatic-sunken-stairs',
                x: sunkenX - sunkenW * 0.5,
                y: sunkenY,
                side: 'left',
                width: 96,
                runLength: 42,
                targetElevation: -18,
              },
            ],
          },
        ],
        obstacles: [],
      };
    }

    case 'streetside': {
      const deckW = Math.min(540, w * 0.39);
      const deckD = Math.min(270, h * 0.37);
      const deckX = leftX + 160 + deckW * 0.5;
      const deckY = topY + 26 + deckD * 0.5;

      const barCx = rightX - 245;
      const barCy = topY + h * 0.52;

      return {
        defaultShape: 'TERRACE',
        tiers: [
          {
            id: 'exp-streetside-parlor',
            x: deckX,
            y: deckY,
            w: deckW,
            d: deckD,
            elevation: 24,
            hasRailing: true,
            hasSteps: true,
            stairPortals: [
              {
                id: 'exp-streetside-stairs',
                x: deckX + 32,
                y: deckY + deckD * 0.5,
                side: 'front',
                width: 116,
                runLength: 46,
                targetElevation: 24,
              },
            ],
          },
        ],
        obstacles: [
          {
            left: barCx - 76,
            right: barCx + 48,
            top: barCy - 134,
            bottom: barCy + 134,
          },
        ],
      };
    }

    case 'rooftop': {
      const vipW = Math.min(480, w * 0.35);
      const vipD = Math.min(240, h * 0.34);
      const vipX = leftX + 175 + vipW * 0.5;
      const vipY = topY + 26 + vipD * 0.5;

      const barCx = rightX - 240;
      const barCy = topY + h * 0.56;

      return {
        defaultShape: 'TERRACE',
        tiers: [
          {
            id: 'exp-rooftop-vip',
            x: vipX,
            y: vipY,
            w: vipW,
            d: vipD,
            elevation: 34,
            hasRailing: true,
            hasSteps: true,
            stairPortals: [
              {
                id: 'exp-rooftop-vip-stairs',
                x: vipX + 40,
                y: vipY + vipD * 0.5,
                side: 'front',
                width: 118,
                runLength: 48,
                targetElevation: 34,
              },
            ],
          },
        ],
        obstacles: [
          {
            left: vipX - vipW * 0.5 + 14,
            right: vipX - vipW * 0.5 + 136,
            top: vipY - vipD * 0.5 + 14,
            bottom: vipY - vipD * 0.5 + 122,
          },
          {
            left: barCx - 78,
            right: barCx + 48,
            top: barCy - 144,
            bottom: barCy + 144,
          },
        ],
      };
    }

    case 'neon': {
      const mezzW = Math.min(540, w * 0.39);
      const mezzD = Math.min(235, h * 0.33);
      const mezzX = leftX + 165 + mezzW * 0.5;
      const mezzY = topY + 26 + mezzD * 0.5;

      const barCx = rightX - 242;
      const barCy = topY + h * 0.54;

      return {
        defaultShape: 'RECT',
        tiers: [
          {
            id: 'exp-neon-mezz',
            x: mezzX,
            y: mezzY,
            w: mezzW,
            d: mezzD,
            elevation: 40,
            hasRailing: true,
            hasSteps: true,
            stairPortals: [
              {
                id: 'exp-neon-mezz-stairs',
                x: mezzX + 36,
                y: mezzY + mezzD * 0.5,
                side: 'front',
                width: 112,
                runLength: 54,
                targetElevation: 40,
              },
            ],
          },
        ],
        obstacles: [
          {
            left: barCx - 78,
            right: barCx + 48,
            top: barCy - 156,
            bottom: barCy + 156,
          },
        ],
      };
    }

    case 'futuristic': {
      const mezzW = Math.min(620, w * 0.45);
      const mezzD = Math.min(220, h * 0.31);
      const mezzX = leftX + 200 + mezzW * 0.5;
      const mezzY = topY + 28 + mezzD * 0.5;

      const treeX = mezzX + mezzW * 0.5 - 64;
      const treeY = mezzY - mezzD * 0.5 + 56;

      return {
        defaultShape: 'COURTYARD',
        tiers: [
          {
            id: 'exp-futuristic-mezz',
            x: mezzX,
            y: mezzY,
            w: mezzW,
            d: mezzD,
            elevation: 38,
            hasRailing: true,
            hasSteps: true,
            stairPortals: [
              {
                id: 'exp-futuristic-ramp-left',
                x: mezzX - mezzW * 0.24,
                y: mezzY + mezzD * 0.5,
                side: 'front',
                width: 110,
                runLength: 56,
                targetElevation: 38,
              },
              {
                id: 'exp-futuristic-ramp-right',
                x: mezzX + mezzW * 0.2,
                y: mezzY + mezzD * 0.5,
                side: 'front',
                width: 100,
                runLength: 56,
                targetElevation: 38,
              },
            ],
          },
        ],
        obstacles: [
          {
            left: treeX - 52,
            right: treeX + 52,
            top: treeY - 48,
            bottom: treeY + 48,
          },
        ],
      };
    }
  }
}
