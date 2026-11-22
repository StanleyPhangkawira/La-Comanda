import * as THREE from 'three';
import { TableSlot } from '../../types/game';
import { Diorama2DThemeSpec } from '../diorama2d/diorama2dThemes';
import { TABLE_3D_SKIRT_BOTTOM_Y, TABLE_3D_TOP_Y } from './world1CameraMath';
import {
  createBorderRimGeo,
  createOctagonBlockGeo,
  createRoundedBlockGeo,
  World1UnlitMaterialPool,
} from './world1LightingAndMats';
import { WorldTableShapeSpec } from './world1FurnitureStyles';
import type { TableDropHighlightInfo } from './world1TablesBuilder';
import {
  COUNTER_BAR_SEAT_COUNT,
  getBarSpanCenterOffsetX,
  getBarSpanOutlineWidth,
  getCounterBarRunStartingAt,
  isCounterBarCompanion,
  isCounterBarSlot,
} from '../../engine/counterBarLogic';

export interface TableBodySharedGeos {
  tableLegGeo: THREE.CylinderGeometry;
  vaseBaseGeo: THREE.CylinderGeometry;
  vaseBudGeo: THREE.SphereGeometry;
  plateGeo: THREE.CylinderGeometry;
  plateWellGeo: THREE.CylinderGeometry;
  smearGeo: THREE.CylinderGeometry;
  cutleryGeo: THREE.BoxGeometry;
  napkinGeo: THREE.BufferGeometry;
  mugGeo: THREE.CylinderGeometry;
  coffeeRingGeo: THREE.TorusGeometry;
}

export function buildTableBaseAndCloth3D(params: {
  root: THREE.Group;
  tw: number;
  th: number;
  theme: Diorama2DThemeSpec;
  shapeSpec: WorldTableShapeSpec;
  isFurnitureUpgraded: boolean;
  mats: World1UnlitMaterialPool;
  sharedGeos: TableBodySharedGeos;
  trackLocal: <T extends THREE.BufferGeometry>(g: T) => T;
}): { centerpieceGroup: THREE.Group } {
  const { root, tw, th, theme, shapeSpec, isFurnitureUpgraded, mats, sharedGeos, trackLocal } =
    params;
  const { worldTheme } = theme;
  const isAquatic = theme.id === 'underwater';

  const tableSideMat = mats.getSolid(worldTheme.tableSide);
  const tableTopMat = mats.getSolid(worldTheme.tableTop);
  const clothShadowMat = mats.getSolid(worldTheme.clothShadow);
  const clothTopMat = mats.getSolid(worldTheme.clothTop);
  const clothInnerMat = mats.getSolid(worldTheme.clothInner);
  const runnerMat = mats.getSolid(worldTheme.runnerColor);
  const chairLegMat = mats.getSolid(worldTheme.chairLeg);
  const potDarkMat = mats.getSolid(worldTheme.potDark);
  const potRimMat = mats.getSolid(worldTheme.potRim);
  const berryAMat = mats.getSolid(worldTheme.berryA);
  const berryBMat = mats.getSolid(worldTheme.berryB);
  const creamMat = mats.getSolid('#FFFDF7');
  const goldMat = mats.getSolid('#F7BA55');

  const makeTableBlock = (width: number, height: number, depth: number, radius: number) =>
    trackLocal(
      shapeSpec.isOctagon
        ? createOctagonBlockGeo(width, height, depth, radius)
        : createRoundedBlockGeo(width, height, depth, radius)
    );

  // Legs
  const legOffX = tw * 0.5 - (shapeSpec.isOctagon ? 24 : 20);
  const legOffZ = th * 0.5 - (shapeSpec.isOctagon ? 12 : 8.5);
  const legCoords: Array<[number, number]> = [
    [-legOffX, -legOffZ],
    [legOffX, -legOffZ],
    [-legOffX, legOffZ],
    [legOffX, legOffZ],
  ];

  if (shapeSpec.legStyle === 'STEEL_SLED') {
    const steelMat = mats.getSolid('#94A3B8');
    const steelLightMat = mats.getSolid('#E2E8F0');
    const sledBarGeo = trackLocal(new THREE.CylinderGeometry(3.4, 3.4, th - 18, 10));
    const postGeo = trackLocal(new THREE.CylinderGeometry(3.6, 3.6, 32, 10));
    ([-legOffX, legOffX] as const).forEach((lx) => {
      const bar = new THREE.Mesh(sledBarGeo, steelLightMat);
      bar.rotation.x = Math.PI / 2;
      bar.position.set(lx, 3.6, 0);
      root.add(bar);
      ([-legOffZ, legOffZ] as const).forEach((lz) => {
        const post = new THREE.Mesh(postGeo, steelMat);
        post.position.set(lx, 17, lz);
        root.add(post);
      });
    });
  } else if (shapeSpec.legStyle === 'SPLAYED_BRASS') {
    const splayedGeo = trackLocal(new THREE.CylinderGeometry(4.4, 2.8, 34, 10));
    const cuffGeo = trackLocal(new THREE.CylinderGeometry(3.2, 2.7, 9, 10));
    const brassMat = mats.getSolid('#FACC15');
    legCoords.forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(splayedGeo, chairLegMat);
      leg.position.set(lx, 16, lz);
      leg.rotation.z = lx < 0 ? -0.14 : 0.14;
      leg.rotation.x = lz < 0 ? 0.14 : -0.14;
      root.add(leg);
      const cuff = new THREE.Mesh(cuffGeo, brassMat);
      cuff.position.set(lx * 1.04, 4.5, lz * 1.08);
      cuff.rotation.z = leg.rotation.z;
      cuff.rotation.x = leg.rotation.x;
      root.add(cuff);
    });
  } else {
    const hasCuff = shapeSpec.legStyle === 'GOLD_CUFF' || shapeSpec.legStyle === 'BRASS_TURNED';
    const cuffGeo = hasCuff ? trackLocal(new THREE.CylinderGeometry(5.2, 4.5, 9, 12)) : null;
    const cuffMat =
      shapeSpec.legStyle === 'BRASS_TURNED' ? mats.getSolid('#D4A34A') : mats.getSolid('#FACC15');
    legCoords.forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(sharedGeos.tableLegGeo, chairLegMat);
      leg.position.set(lx, 16, lz);
      root.add(leg);
      if (cuffGeo) {
        const cuff = new THREE.Mesh(cuffGeo, cuffMat);
        cuff.position.set(lx, 4.5, lz);
        root.add(cuff);
      }
    });
  }

  // Apron skirt & tabletop slab
  const skirtLip = new THREE.Mesh(
    makeTableBlock(tw - 2, 8.0, th - 2, Math.max(8, shapeSpec.tableRx - 1)),
    chairLegMat
  );
  skirtLip.position.y = TABLE_3D_SKIRT_BOTTOM_Y;
  root.add(skirtLip);

  const skirt = new THREE.Mesh(
    makeTableBlock(tw, 43.0, th, shapeSpec.tableRx),
    isAquatic ? mats.getSolid('#133C8A') : tableSideMat
  );
  skirt.position.y = 24.0;
  root.add(skirt);

  const topSlab = new THREE.Mesh(
    makeTableBlock(tw, 10.4, th, shapeSpec.tableRx),
    isAquatic ? mats.getSolid('#1D54B5') : tableTopMat
  );
  topSlab.position.y = 65.0;
  root.add(topSlab);

  // Inset tablecloth
  const clothW = isAquatic ? tw - 4 : tw - 16;
  const clothH = isAquatic ? th - 4 : th - 14;
  const clothShadow = new THREE.Mesh(
    makeTableBlock(clothW, 5.2, clothH, shapeSpec.clothRx),
    isAquatic ? mats.getSolid('#174296') : clothShadowMat
  );
  clothShadow.position.y = 72.4;
  root.add(clothShadow);

  const clothTop = new THREE.Mesh(
    makeTableBlock(clothW - 4, 4.0, clothH - 4, Math.max(5, shapeSpec.clothRx - 1)),
    isAquatic ? mats.getSolid('#215AC2') : clothTopMat
  );
  clothTop.position.y = 75.6;
  root.add(clothTop);

  const clothInner = new THREE.Mesh(
    makeTableBlock(clothW - 14, 2.0, clothH - 14, Math.max(4, shapeSpec.clothRx - 4)),
    isAquatic ? mats.getSolid('#2B68D6') : clothInnerMat
  );
  clothInner.position.y = 78.4;
  root.add(clothInner);

  if (isAquatic) {
    const aqGoldMat = mats.getSolid('#F7BA55');
    const aqWhiteMat = mats.getSolid('#F8FAFC');
    const aqRunner = new THREE.Mesh(trackLocal(createRoundedBlockGeo(28, 1.5, th + 2, 3)), aqWhiteMat);
    aqRunner.position.y = 79.4;
    root.add(aqRunner);
    const aqRunnerFront = new THREE.Mesh(trackLocal(new THREE.BoxGeometry(28, 42, 2.5)), aqWhiteMat);
    aqRunnerFront.position.set(0, 56, th * 0.5 + 0.8);
    root.add(aqRunnerFront);
    const aqBeadGeo = trackLocal(new THREE.SphereGeometry(3.4, 8, 6));
    const beadCount = Math.max(5, Math.round(tw / 22));
    for (let i = 0; i < beadCount; i++) {
      const bx = -(tw - 22) * 0.5 + (i / (beadCount - 1)) * (tw - 22);
      const bead = new THREE.Mesh(aqBeadGeo, aqGoldMat);
      bead.position.set(bx, 24.5, th * 0.5 + 1.2);
      root.add(bead);
    }
  }

  if (isFurnitureUpgraded) {
    const borderMat = mats.getSolid(shapeSpec.borderHex);
    const trimRim = new THREE.Mesh(
      trackLocal(
        createBorderRimGeo(clothW + 2, 2.4, clothH + 2, shapeSpec.clothRx + 1, 3.6, shapeSpec.isOctagon)
      ),
      borderMat
    );
    trimRim.position.y = 78.4;
    root.add(trimRim);
  }

  // Empty table runner & bud vase centerpiece
  const centerpieceGroup = new THREE.Group();
  centerpieceGroup.position.y = TABLE_3D_TOP_Y + 0.5;
  if (!isAquatic) {
    const runner = new THREE.Mesh(
      trackLocal(createRoundedBlockGeo(22, 1.2, Math.max(24, th - 26), 4)),
      runnerMat
    );
    centerpieceGroup.add(runner);
  }
  const vaseBase = new THREE.Mesh(sharedGeos.vaseBaseGeo, isAquatic ? goldMat : potDarkMat);
  vaseBase.position.y = 3.5;
  centerpieceGroup.add(vaseBase);
  const vaseRim = new THREE.Mesh(sharedGeos.vaseBaseGeo, isAquatic ? creamMat : potRimMat);
  vaseRim.scale.set(1.06, 0.35, 1.06);
  vaseRim.position.y = 7.2;
  centerpieceGroup.add(vaseRim);
  const budA = new THREE.Mesh(sharedGeos.vaseBudGeo, berryAMat);
  budA.position.set(-3, 9.6, -2);
  centerpieceGroup.add(budA);
  const budB = new THREE.Mesh(sharedGeos.vaseBudGeo, berryBMat);
  budB.position.set(3, 9.2, 1);
  centerpieceGroup.add(budB);
  root.add(centerpieceGroup);

  return { centerpieceGroup };
}

export function buildDirtyTableClutter3D(
  mats: World1UnlitMaterialPool,
  sharedGeos: TableBodySharedGeos
): THREE.Group {
  const dirtyGroup = new THREE.Group();
  dirtyGroup.position.y = TABLE_3D_TOP_Y + 0.6;

  const dirtyPlateRimMat = mats.getSolid('#CBD5E1');
  const dirtyPlateWellMat = mats.getSolid('#F1F5F9');
  const sauceBrownMat = mats.getSolid('#92400E');
  const sauceRedMat = mats.getSolid('#B91C1C');
  const napkinMat = mats.getSolid('#EFE4D2');
  const coffeeRingMat = mats.getSolid('#78350F');
  const mugMat = mats.getSolid('#FEF3C7');
  const cutleryMat = mats.getSolid('#94A3B8');

  const addDirtyPlate = (px: number, py: number, pz: number, tiltZ: number, sauceMat: THREE.Material) => {
    const pGrp = new THREE.Group();
    pGrp.position.set(px, py, pz);
    pGrp.rotation.z = tiltZ;
    pGrp.add(new THREE.Mesh(sharedGeos.plateGeo, dirtyPlateRimMat));
    const well = new THREE.Mesh(sharedGeos.plateWellGeo, dirtyPlateWellMat);
    well.position.y = 1.3;
    pGrp.add(well);
    const smear1 = new THREE.Mesh(sharedGeos.smearGeo, sauceMat);
    smear1.scale.set(1.3, 1, 0.85);
    smear1.position.set(-2.2, 2.0, 1.1);
    pGrp.add(smear1);
    const smear2 = new THREE.Mesh(sharedGeos.smearGeo, sauceBrownMat);
    smear2.scale.set(0.7, 1, 0.7);
    smear2.position.set(3.2, 2.0, -1.8);
    pGrp.add(smear2);
    dirtyGroup.add(pGrp);
  };

  addDirtyPlate(-24, 1.4, -7, 0, sauceRedMat);
  addDirtyPlate(-21, 4.1, -5, 0.08, sauceBrownMat);
  addDirtyPlate(22, 1.4, 7, 0, sauceBrownMat);

  const fork = new THREE.Mesh(sharedGeos.cutleryGeo, cutleryMat);
  fork.position.set(20, 4.1, 6);
  fork.rotation.y = 0.52;
  dirtyGroup.add(fork);
  const knife = new THREE.Mesh(sharedGeos.cutleryGeo, cutleryMat);
  knife.position.set(24, 4.4, 8);
  knife.rotation.y = -0.78;
  dirtyGroup.add(knife);

  const napkin = new THREE.Mesh(sharedGeos.napkinGeo, napkinMat);
  napkin.position.set(-5, 0.4, 13);
  napkin.rotation.y = 0.34;
  dirtyGroup.add(napkin);

  const ring = new THREE.Mesh(sharedGeos.coffeeRingGeo, coffeeRingMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(8, 0.6, -12);
  dirtyGroup.add(ring);
  const mug = new THREE.Mesh(sharedGeos.mugGeo, mugMat);
  mug.position.set(14, 4.2, -13);
  dirtyGroup.add(mug);
  const coffeeTop = new THREE.Mesh(sharedGeos.smearGeo, coffeeRingMat);
  coffeeTop.scale.set(1.05, 1, 1.05);
  coffeeTop.position.set(14, 8.1, -13);
  dirtyGroup.add(coffeeTop);

  dirtyGroup.visible = false;
  return dirtyGroup;
}

export interface FloorOutlineLayoutOverride {
  width: number;
  height: number;
  offsetX: number;
  offsetZ: number;
  radius?: number;
}

export interface TableDropHighlightVisual {
  active: boolean;
  solid: boolean;
  fillHex: string;
  strokeHex: string;
  fillOpacity: number;
  strokeWidth: number;
  layoutOverride?: FloorOutlineLayoutOverride;
}

function isBarStoolFree(s: TableSlot): boolean {
  return (
    s.state === 'EMPTY' &&
    s.barLeadSlotIndex == null &&
    !(s.decorSetupTimerSec && s.decorSetupTimerSec > 0) &&
    !(s.decorFinishTimerSec && s.decorFinishTimerSec > 0)
  );
}

export function computeTableDropHighlightVisual(params: {
  slot: TableSlot;
  allSlots: TableSlot[];
  isHovered: boolean;
  hoveredSlotIndex: number | null;
  isSelected: boolean;
  dropHighlight?: TableDropHighlightInfo;
}): TableDropHighlightVisual {
  const { slot, allSlots, isHovered, hoveredSlotIndex, isSelected, dropHighlight: dh } = params;
  const isEditor = Boolean(dh?.tableEditorMode);
  const isStarting = Boolean(dh?.isStartingPeriod);
  const isBar = isCounterBarSlot(slot);

  if (isEditor) {
    return {
      active: false,
      solid: false,
      fillHex: '#34D399',
      strokeHex: '#34D399',
      fillOpacity: 0.2,
      strokeWidth: 5.4,
    };
  }

  // Shift-start intro diff outlines rendered natively in 3D (depth-tested beneath furniture)
  if (isStarting) {
    const intro = dh?.introDiff;
    if (!intro || intro.isOldStartingPhase) {
      return {
        active: false,
        solid: false,
        fillHex: '#34D399',
        strokeHex: '#34D399',
        fillOpacity: 0.2,
        strokeWidth: 5.4,
      };
    }
    const diffStatus = intro.entriesBySlot[slot.slotIndex];
    if (isBar) {
      // Highlight the entire unified 6-stool Counter Bar ONCE via stool 0 on Lv 82 intro
      if ((slot.barSeatIndex ?? 0) === 0 && diffStatus === 'ADDED') {
        return {
          active: true,
          solid: true,
          fillHex: '#34D399',
          strokeHex: '#34D399',
          fillOpacity: 0.22,
          strokeWidth: 5.8,
          layoutOverride: {
            width: getBarSpanOutlineWidth(COUNTER_BAR_SEAT_COUNT) + 32,
            height: 108,
            offsetX: getBarSpanCenterOffsetX(COUNTER_BAR_SEAT_COUNT),
            offsetZ: -2,
            radius: 22,
          },
        };
      }
      return {
        active: false,
        solid: false,
        fillHex: '#34D399',
        strokeHex: '#34D399',
        fillOpacity: 0.2,
        strokeWidth: 5.4,
      };
    }

    if (diffStatus === 'ADDED') {
      return {
        active: true,
        solid: true,
        fillHex: '#34D399',
        strokeHex: '#34D399',
        fillOpacity: 0.24,
        strokeWidth: 5.8,
      };
    }
    if (diffStatus === 'UPGRADED' || (intro.didFurnitureUpgrade && diffStatus !== 'RESIZED')) {
      return {
        active: true,
        solid: true,
        fillHex: '#FBBF24',
        strokeHex: '#FDE68A',
        fillOpacity: 0.22,
        strokeWidth: 5.6,
      };
    }
    if (diffStatus === 'RESIZED') {
      return {
        active: true,
        solid: true,
        fillHex: '#38BDF8',
        strokeHex: '#7DD3FC',
        fillOpacity: 0.22,
        strokeWidth: 5.6,
      };
    }
    return {
      active: false,
      solid: false,
      fillHex: '#34D399',
      strokeHex: '#34D399',
      fillOpacity: 0.2,
      strokeWidth: 5.4,
    };
  }

  // World 9 Unified Counter Bar dynamic multi-stool highlights
  if (isBar) {
    // Companion stools never render duplicate outlines; their owning lead stool wraps the full span.
    if (isCounterBarCompanion(slot)) {
      return {
        active: false,
        solid: false,
        fillHex: '#34D399',
        strokeHex: '#34D399',
        fillOpacity: 0.2,
        strokeWidth: 5.4,
      };
    }

    if (dh?.activeDragType === 'PARTY') {
      const k = Math.max(1, dh.dragPartySize);
      const hoveredSlot = hoveredSlotIndex !== null ? allSlots[hoveredSlotIndex] : null;
      const hoveringBar = isCounterBarSlot(hoveredSlot);

      if (hoveringBar) {
        if (!isHovered) {
          return {
            active: false,
            solid: false,
            fillHex: '#34D399',
            strokeHex: '#34D399',
            fillOpacity: 0.2,
            strokeWidth: 5.4,
          };
        }
        const validRun = getCounterBarRunStartingAt(allSlots, slot.slotIndex, k);
        if (validRun) {
          return {
            active: true,
            solid: true,
            fillHex: '#34D399',
            strokeHex: '#34D399',
            fillOpacity: 0.34,
            strokeWidth: 7.2,
            layoutOverride: {
              width: getBarSpanOutlineWidth(k),
              height: 106,
              offsetX: getBarSpanCenterOffsetX(k),
              offsetZ: -2,
              radius: 20,
            },
          };
        }
        const span = Math.max(1, slot.barSpan ?? slot.party?.size ?? 1);
        return {
          active: true,
          solid: true,
          fillHex: '#F43F5E',
          strokeHex: '#F43F5E',
          fillOpacity: 0.34,
          strokeWidth: 7.2,
          layoutOverride: {
            width: getBarSpanOutlineWidth(span),
            height: 106,
            offsetX: getBarSpanCenterOffsetX(span),
            offsetZ: -2,
            radius: 20,
          },
        };
      }

      // Not hovering the bar yet: softly highlight each maximal contiguous empty stretch >= k
      const barSlots = allSlots
        .filter(isCounterBarSlot)
        .sort((a, b) => (a.barSeatIndex ?? 0) - (b.barSeatIndex ?? 0));
      const idx = barSlots.findIndex((s) => s.slotIndex === slot.slotIndex);
      if (idx >= 0 && isBarStoolFree(barSlots[idx]) && (idx === 0 || !isBarStoolFree(barSlots[idx - 1]))) {
        let stretchLen = 0;
        while (idx + stretchLen < barSlots.length && isBarStoolFree(barSlots[idx + stretchLen])) {
          stretchLen += 1;
        }
        if (stretchLen >= k) {
          return {
            active: true,
            solid: false,
            fillHex: '#34D399',
            strokeHex: '#34D399',
            fillOpacity: 0.18,
            strokeWidth: 5.2,
            layoutOverride: {
              width: getBarSpanOutlineWidth(stretchLen),
              height: 106,
              offsetX: getBarSpanCenterOffsetX(stretchLen),
              offsetZ: -2,
              radius: 20,
            },
          };
        }
      }

      return {
        active: false,
        solid: false,
        fillHex: '#34D399',
        strokeHex: '#34D399',
        fillOpacity: 0.2,
        strokeWidth: 5.4,
      };
    }

    // Non-PARTY interactions on Counter Bar (Stylist is blocked; Drink/Dessert/Tapas/Tray/Selected wrap party span)
    const party = slot.party;
    const span = Math.max(1, slot.barSpan ?? party?.size ?? 1);
    const barLayout: FloorOutlineLayoutOverride = {
      width: getBarSpanOutlineWidth(span),
      height: 106,
      offsetX: getBarSpanCenterOffsetX(span),
      offsetZ: -2,
      radius: 20,
    };

    if (dh?.activeDragType === 'STYLIST' && isHovered) {
      return {
        active: true,
        solid: true,
        fillHex: '#F43F5E',
        strokeHex: '#F43F5E',
        fillOpacity: 0.34,
        strokeWidth: 7.0,
        layoutOverride: barLayout,
      };
    }

    const isValidDrinkTarget =
      Boolean(dh && (dh.activeDragType === 'DRINK' || dh.isDrinkArmed)) &&
      slot.state === 'OCCUPIED' &&
      party !== null &&
      party.phase !== 'CELEBRATING_PAYMENT';

    const isValidDessertTarget =
      Boolean(dh && (dh.activeDragType === 'DESSERT' || dh.isDessertArmed || dh.serverCarryingDessert)) &&
      slot.state === 'OCCUPIED' &&
      party?.phase === 'WAITING_DESSERT';

    const needsPreMealTapas = Boolean(
      party &&
        party.wantsTapas &&
        !party.tapasServed &&
        (party.phase === 'READING_MENU' || party.phase === 'READY_TO_ORDER') &&
        party.orderStatus !== 'SERVED'
    );
    const isValidTapasTarget =
      Boolean(dh && (dh.activeDragType === 'TAPAS' || dh.isTapasArmed || dh.serverCarryingTapas)) &&
      slot.state === 'OCCUPIED' &&
      needsPreMealTapas;

    const isValidTrayDrop = Boolean(
      dh &&
        (dh.heldTraySlotIndices.includes(slot.slotIndex) ||
          (dh.activeDragType === 'TRAY' &&
            !dh.isTrayForPackaging &&
            dh.dragTraySlotIndex === slot.slotIndex) ||
          dh.selectedTraySlotIndex === slot.slotIndex)
    );

    const active =
      isValidDrinkTarget ||
      isValidDessertTarget ||
      isValidTapasTarget ||
      isValidTrayDrop ||
      isSelected;

    const fillHex = isValidDessertTarget
      ? '#F472B6'
      : isValidTapasTarget
      ? '#FB923C'
      : isValidDrinkTarget
      ? '#38BDF8'
      : '#F7BA55';
    const strokeHex = isValidDessertTarget
      ? '#F9A8D4'
      : isValidTapasTarget
      ? '#FDBA74'
      : isValidDrinkTarget
      ? '#7AD0E3'
      : '#FDE68A';

    return {
      active,
      solid: isHovered || isSelected,
      fillHex,
      strokeHex,
      fillOpacity: isHovered || isSelected ? 0.34 : 0.2,
      strokeWidth: isHovered ? 7.2 : 5.4,
      layoutOverride: barLayout,
    };
  }

  // Standard, Scenic, and Plush Booth tables
  const party = slot.party;
  const isEmpty = slot.state === 'EMPTY';
  const isSettingUpDecor = Boolean(slot.decorSetupTimerSec && slot.decorSetupTimerSec > 0);
  const isFinishingDecor = Boolean(slot.decorFinishTimerSec && slot.decorFinishTimerSec > 0);

  const isValidPartyDrop =
    dh?.activeDragType === 'PARTY' &&
    dh.dragPartySize <= slot.capacity &&
    isEmpty &&
    !isSettingUpDecor &&
    !isFinishingDecor;

  const isValidStylistDrop =
    (dh?.activeDragType === 'STYLIST' || dh?.isStylistArmed) &&
    isEmpty &&
    !slot.isDecorated &&
    !isSettingUpDecor &&
    !isFinishingDecor;

  const isInvalidHoverDrop =
    (dh?.activeDragType === 'PARTY' &&
      isHovered &&
      (!isEmpty || isSettingUpDecor || slot.capacity < dh.dragPartySize)) ||
    (dh?.activeDragType === 'STYLIST' &&
      isHovered &&
      (!isEmpty || slot.isDecorated || isSettingUpDecor));

  const isValidDrinkTarget =
    Boolean(dh && (dh.activeDragType === 'DRINK' || dh.isDrinkArmed)) &&
    slot.state === 'OCCUPIED' &&
    party !== null &&
    party.phase !== 'CELEBRATING_PAYMENT';

  const isValidDessertTarget =
    Boolean(dh && (dh.activeDragType === 'DESSERT' || dh.isDessertArmed || dh.serverCarryingDessert)) &&
    slot.state === 'OCCUPIED' &&
    party?.phase === 'WAITING_DESSERT';

  const needsPreMealTapas = Boolean(
    party &&
      party.wantsTapas &&
      !party.tapasServed &&
      (party.phase === 'READING_MENU' || party.phase === 'READY_TO_ORDER') &&
      party.orderStatus !== 'SERVED'
  );
  const isValidTapasTarget =
    Boolean(dh && (dh.activeDragType === 'TAPAS' || dh.isTapasArmed || dh.serverCarryingTapas)) &&
    slot.state === 'OCCUPIED' &&
    needsPreMealTapas;

  const isValidTrayDrop = Boolean(
    dh &&
      (dh.heldTraySlotIndices.includes(slot.slotIndex) ||
        (dh.activeDragType === 'TRAY' &&
          !dh.isTrayForPackaging &&
          dh.dragTraySlotIndex === slot.slotIndex) ||
        dh.selectedTraySlotIndex === slot.slotIndex)
  );

  const active =
    isValidPartyDrop ||
    isValidStylistDrop ||
    isInvalidHoverDrop ||
    isValidDrinkTarget ||
    isValidDessertTarget ||
    isValidTapasTarget ||
    isValidTrayDrop ||
    isSelected;

  const fillHex = isInvalidHoverDrop
    ? '#F43F5E'
    : isValidDessertTarget
    ? '#F472B6'
    : isValidTapasTarget
    ? '#FB923C'
    : isValidStylistDrop
    ? '#FBBF24'
    : isValidDrinkTarget
    ? '#38BDF8'
    : isValidTrayDrop || isSelected
    ? '#F7BA55'
    : '#34D399';
  const strokeHex = isInvalidHoverDrop
    ? '#F43F5E'
    : isValidDessertTarget
    ? '#F9A8D4'
    : isValidTapasTarget
    ? '#FDBA74'
    : isValidStylistDrop
    ? '#FDE68A'
    : isValidDrinkTarget
    ? '#7AD0E3'
    : isValidTrayDrop || isSelected
    ? '#FDE68A'
    : '#34D399';

  return {
    active,
    solid: isHovered || isSelected,
    fillHex,
    strokeHex,
    fillOpacity: isHovered || isSelected ? 0.34 : 0.2,
    strokeWidth: isHovered ? 7.2 : 5.4,
  };
}
