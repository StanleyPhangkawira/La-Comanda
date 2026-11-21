import * as THREE from 'three';
import { TableSlot } from '../../types/game';
import { TableSeatingStyle } from '../../utils/roomCustomizationTypes';
import { FloorTopologyContext, getFloorElevationAt } from '../../engine/floorTopology';
import { canonToWorld3D, TABLE_3D_TOP_Y } from './world1CameraMath';
import { createExperimentalPbrFactory } from './experimental/experimentalPbrMaterials';

export interface World1SeatingStyleOverlayHandle {
  group: THREE.Group;
  sync: (
    slots: readonly TableSlot[],
    tableStylesBySlot: Record<number, TableSeatingStyle> | undefined,
    usePbr: boolean,
    topology?: FloorTopologyContext,
    topologyRev?: number
  ) => void;
  dispose: () => void;
}

/**
 * Renders 3D architectural conversions for tables configured as BARISTA_COUNTER
 * (timber & brass counter bar + swivel stools + espresso kettle accent) or
 * LOUNGE_BOOTH (plush U-shaped cushioned banquette booths flanking the table).
 * Keeps standard campaign tables 100% untouched when tableStylesBySlot is empty.
 */
export function createWorld1SeatingStyleOverlay(): World1SeatingStyleOverlayHandle {
  const group = new THREE.Group();
  group.name = 'room_editor_seating_styles_3d';

  let lastSig = '';
  let cleanup: (() => void) | null = null;

  const rebuild = (
    slots: readonly TableSlot[],
    styles: Record<number, TableSeatingStyle>,
    usePbr: boolean,
    topology?: FloorTopologyContext
  ) => {
    cleanup?.();
    cleanup = null;
    group.clear();

    const activeEntries = slots
      .map((slot, idx) => ({ slot, idx, style: styles[idx] ?? 'STANDARD' }))
      .filter((e) => e.style !== 'STANDARD');

    if (activeEntries.length === 0) return;

    const f = createExperimentalPbrFactory();
    const mat = (hex: string, roughness = 0.58, metalness = 0.14) =>
      usePbr
        ? f.std(hex, { roughness, metalness })
        : f.trackMat(new THREE.MeshBasicMaterial({ color: new THREE.Color(hex) }));

    const woodDark = mat('#4E2E1D', 0.54, 0.08);
    const marbleTop = mat('#F3ECE1', 0.36, 0.08);
    const brass = mat('#D4A34A', 0.26, 0.82);
    const chrome = mat('#CBD5E1', 0.18, 0.9);
    const stoolSeat = mat('#B84A39', 0.68, 0.08);
    const boothVelvet = mat('#1E5E6F', 0.82, 0.04);
    const boothTrim = mat('#D4A34A', 0.34, 0.72);
    const cushionAccent = mat('#E0B566', 0.8, 0.04);

    for (const { slot, style } of activeEntries) {
      const elevY = topology ? getFloorElevationAt(slot.x, slot.y, topology) : 0;
      const [wx, , wz] = canonToWorld3D(slot.x, slot.y, 0);
      const isQuad = slot.capacity === 4;
      const g = new THREE.Group();
      g.position.set(wx, elevY, wz);

      if (style === 'BARISTA_COUNTER') {
        const barW = isQuad ? 124 : 92;
        const barD = isQuad ? 96 : 64;
        // Elevated barista counter plinth wrapping table footprint
        g.add(f.box(barW, TABLE_3D_TOP_Y + 6, barD, woodDark, 0, (TABLE_3D_TOP_Y + 6) * 0.5, 0));
        g.add(f.box(barW + 14, 8, barD + 12, marbleTop, 0, TABLE_3D_TOP_Y + 8, 0));
        // Brass footrest bar along left/right sides
        g.add(f.cyl(3, 3, barD + 22, 8, brass, -barW * 0.5 - 16, 12, 0, { rotX: Math.PI * 0.5 }));
        g.add(f.cyl(3, 3, barD + 22, 8, brass, barW * 0.5 + 16, 12, 0, { rotX: Math.PI * 0.5 }));
        // Compact chrome pour-over / espresso accent on back rim
        g.add(f.box(28, 22, 18, chrome, 0, TABLE_3D_TOP_Y + 23, -barD * 0.5 + 10));
        g.add(f.cyl(5, 5, 10, 10, brass, -8, TABLE_3D_TOP_Y + 28, -barD * 0.5 + 16));
        // Swivel barista stools on left & right
        const stoolZs = isQuad ? [-26, 26] : [0];
        for (const sz of stoolZs) {
          for (const side of [-1, 1] as const) {
            const sx = side * (barW * 0.5 + 34);
            g.add(f.cyl(4, 11, 34, 10, brass, sx, 17, sz));
            g.add(f.cyl(15, 14, 8, 14, stoolSeat, sx, 36, sz));
          }
        }
      } else if (style === 'LOUNGE_BOOTH') {
        const spanD = isQuad ? 116 : 74;
        const sideOffset = isQuad ? 84 : 72;
        // Twin plush banquette booths flanking left & right of the table
        for (const side of [-1, 1] as const) {
          const bx = side * sideOffset;
          // Seat bench
          g.add(f.box(38, 22, spanD, boothVelvet, bx, 11, 0));
          // High tufted backrest
          g.add(f.box(16, 56, spanD + 8, boothVelvet, bx + side * 16, 28, 0));
          // Brass cap rail
          g.add(f.box(20, 5, spanD + 12, boothTrim, bx + side * 16, 58, 0));
          // Plush throw pillows
          const pillowZs = isQuad ? [-30, 30] : [0];
          for (const pz of pillowZs) {
            g.add(f.box(10, 16, 20, cushionAccent, bx + side * 5, 32, pz));
          }
        }
        // Subtle brass table surround rim
        g.add(f.box(isQuad ? 102 : 76, 4, spanD - 18, boothTrim, 0, TABLE_3D_TOP_Y + 1, 0, { cast: false }));
      }

      group.add(g);
    }

    cleanup = () => f.dispose();
  };

  const sync: World1SeatingStyleOverlayHandle['sync'] = (
    slots,
    styles,
    usePbr,
    topology,
    topologyRev = 0
  ) => {
    const safeStyles = styles ?? {};
    let sig = `${usePbr ? 1 : 0}|${topologyRev}`;
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i];
      sig += `|${s.x.toFixed(0)},${s.y.toFixed(0)},${s.capacity},${safeStyles[i] ?? 'S'}`;
    }
    if (sig === lastSig) return;
    lastSig = sig;
    rebuild(slots, safeStyles, usePbr, topology);
  };

  const dispose = () => {
    cleanup?.();
    cleanup = null;
    group.clear();
  };

  return { group, sync, dispose };
}
