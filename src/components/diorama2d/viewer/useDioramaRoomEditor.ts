import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ObstacleRect, resolveWalkableFloorPoint } from '../../../engine/tableProgression';
import { FloorSimState } from '../../../engine/floorSimHelpers';
import { BistroColor, TableCapacity, TableSlot } from '../../../types/game';
import { getFloorRoomLayoutCoords, getRoomExtraObstacles } from '../../floor/floorCoords';
import { DioramaRoomSize } from '../dioramaPerspective';
import { soundFX } from '../../../utils/sound';
import {
  TableEditorPresetId,
  autoArrangeTables,
  buildTableEditorPreset,
  clampTablePosition,
  createBlankTableSlot,
  findOpenSpotForNewTable,
  reindexTableSlots,
  resizeTableSlot,
  validateTableLayout,
} from '../../../utils/tableEditorLayout';
import {
  CustomRoomLayout,
  KitchenPassSide,
  RoomEditorTarget,
  RoomTemplateId,
  buildRoomTemplate,
  clampKitchenZonePosition,
  clampStationPosition,
  clampWaitingZonePosition,
  createDefaultCustomRoomLayout,
  parseCustomLevelJson,
  resizeCustomRoomLayout,
  setActiveCustomRoomLayout,
} from '../../../utils/customRoomLayout';
import { ViewerMode, getPlaytestCapacities } from './dioramaViewerFixtures';

interface UseDioramaRoomEditorParams {
  viewerMode: ViewerMode;
  roomSize: DioramaRoomSize;
  stageInWorld: number;
  worldNumber: number;
  isExperimental: boolean;
  levelNumber: number;
  aiScreenshotMode: boolean;
  setAiScreenshotMode: React.Dispatch<React.SetStateAction<boolean>>;
  isMobileViewportRef: React.MutableRefObject<boolean>;
  floorStateSlots: TableSlot[];
  floorStateRef: React.MutableRefObject<FloorSimState>;
  commitFloorState: (next: FloorSimState) => void;
  setSelectedSlotIndex: React.Dispatch<React.SetStateAction<number | null>>;
  setIsPhoneMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

export function useDioramaRoomEditor({
  viewerMode,
  roomSize,
  stageInWorld,
  worldNumber,
  isExperimental,
  levelNumber,
  aiScreenshotMode,
  setAiScreenshotMode,
  isMobileViewportRef,
  floorStateSlots,
  floorStateRef,
  commitFloorState,
  setSelectedSlotIndex,
  setIsPhoneMenuOpen,
}: UseDioramaRoomEditorParams) {
  const viewerModeRef = useRef<ViewerMode>(viewerMode);
  viewerModeRef.current = viewerMode;

  const [tableEditorMode, setTableEditorMode] = useState<boolean>(false);
  const [editorSelection, setEditorSelection] = useState<RoomEditorTarget | null>(null);
  const [editorSnapGrid, setEditorSnapGrid] = useState<boolean>(true);
  const [customRoomLayout, setCustomRoomLayout] = useState<CustomRoomLayout>(() =>
    createDefaultCustomRoomLayout('STANDARD')
  );
  const customRoomLayoutRef = useRef<CustomRoomLayout>(customRoomLayout);
  customRoomLayoutRef.current = customRoomLayout;
  const [roomLayoutRev, setRoomLayoutRev] = useState<number>(0);

  // Keep the global Playtest room override active ONLY while in Playtest mode;
  // Inspect mode & Campaign/Shift mode always see null (100% original geometry).
  setActiveCustomRoomLayout(viewerMode === 'PLAYTEST' ? customRoomLayout : null);
  useEffect(() => {
    return () => {
      setActiveCustomRoomLayout(null);
    };
  }, []);

  // Auto-exit Room Editor mode when switching away from Playtest
  useEffect(() => {
    if (viewerMode !== 'PLAYTEST') {
      setActiveCustomRoomLayout(null);
      if (tableEditorMode) {
        setTableEditorMode(false);
        setEditorSelection(null);
      }
    } else {
      setActiveCustomRoomLayout(customRoomLayoutRef.current);
    }
  }, [viewerMode, tableEditorMode]);

  const isTableEditorActive = viewerMode === 'PLAYTEST' && tableEditorMode && !aiScreenshotMode;

  const editorValidation = useMemo(
    () =>
      isTableEditorActive
        ? validateTableLayout(floorStateSlots, roomSize, true)
        : null,
    [isTableEditorActive, floorStateSlots, roomSize, roomLayoutRev]
  );

  const resetRoomLayoutToDefault = useCallback((targetRoomSize: DioramaRoomSize) => {
    const freshLayout = createDefaultCustomRoomLayout(targetRoomSize);
    customRoomLayoutRef.current = freshLayout;
    setCustomRoomLayout(freshLayout);
    setActiveCustomRoomLayout(viewerModeRef.current === 'PLAYTEST' ? freshLayout : null);
    setRoomLayoutRev((r) => r + 1);
    setEditorSelection(null);
  }, []);

  const commitEditedSlots = useCallback(
    (nextSlotsRaw: TableSlot[], resetServerTasks = true) => {
      const prev = floorStateRef.current;
      const nextSlots = reindexTableSlots(nextSlotsRaw);
      const validSlotSet = new Set(nextSlots.map((s) => s.slotIndex));
      const roomCoords = getFloorRoomLayoutCoords(roomSize, isMobileViewportRef.current);
      const extraObstacles: ObstacleRect[] = getRoomExtraObstacles(roomCoords, true);

      let nextServer = prev.server;
      if (resetServerTasks) {
        const safePos = resolveWalkableFloorPoint(
          prev.server.x,
          prev.server.y,
          nextSlots,
          extraObstacles,
          roomSize
        ) ?? { x: roomCoords.serverSpawnX, y: roomCoords.serverSpawnY };
        nextServer = {
          ...prev.server,
          x: safePos.x,
          y: safePos.y,
          waypoints: [],
          activeTask: null,
          taskQueue: [],
          taskWaitSec: 0,
          heldTrays: prev.server.heldTrays.filter(
            (t) => t.targetType === 'PACKAGING' || validSlotSet.has(t.slotIndex)
          ),
        };
      }

      const nextPassSlots = prev.passSlots.map((t) =>
        t && t.targetType !== 'PACKAGING' && !validSlotSet.has(t.slotIndex) ? null : t
      );

      const validActiveOrder =
        prev.chef.activeOrder &&
        prev.chef.activeOrder.targetType !== 'PACKAGING' &&
        !validSlotSet.has(prev.chef.activeOrder.slotIndex)
          ? null
          : prev.chef.activeOrder;
      const validCarryingOrder =
        prev.chef.carryingOrder &&
        prev.chef.carryingOrder.targetType !== 'PACKAGING' &&
        !validSlotSet.has(prev.chef.carryingOrder.slotIndex)
          ? null
          : prev.chef.carryingOrder;
      const validOrderQueue = prev.chef.orderQueue.filter(
        (t) => t.targetType === 'PACKAGING' || validSlotSet.has(t.slotIndex)
      );

      let nextChef = {
        ...prev.chef,
        activeOrder: validActiveOrder,
        carryingOrder: validCarryingOrder,
        orderQueue: validOrderQueue,
      };
      if (resetServerTasks) {
        const preservedQueue = validCarryingOrder
          ? [{ ...validCarryingOrder, remainingCookSec: 0.05 }, ...validOrderQueue]
          : validOrderQueue;
        nextChef = {
          ...nextChef,
          x: roomCoords.chefStoveX,
          y: roomCoords.chefStoveY,
          direction: 'up',
          state: validActiveOrder ? 'COOKING' : 'IDLE',
          carryingOrder: null,
          targetPassSlot: null,
          orderQueue: preservedQueue,
        };
      }

      setSelectedSlotIndex(null);
      commitFloorState({
        ...prev,
        slots: nextSlots,
        stylistMaxPerShift: nextSlots.length,
        server: nextServer,
        chef: nextChef,
        passSlots: nextPassSlots,
      });
    },
    [floorStateRef, roomSize, isMobileViewportRef, setSelectedSlotIndex, commitFloorState]
  );

  const applyCustomRoomLayout = useCallback(
    (nextLayout: CustomRoomLayout, clampExistingTables = false) => {
      customRoomLayoutRef.current = nextLayout;
      setActiveCustomRoomLayout(viewerModeRef.current === 'PLAYTEST' ? nextLayout : null);
      setCustomRoomLayout(nextLayout);
      setRoomLayoutRev((r) => r + 1);

      if (clampExistingTables) {
        const prev = floorStateRef.current;
        let changed = false;
        const clampedSlots = prev.slots.map((slot) => {
          const clamped = clampTablePosition(slot.x, slot.y, slot.capacity, roomSize, 0);
          if (clamped.x !== slot.x || clamped.y !== slot.y) {
            changed = true;
            return { ...slot, x: clamped.x, y: clamped.y };
          }
          return slot;
        });
        if (changed) {
          commitFloorState({
            ...prev,
            slots: clampedSlots,
          });
        }
      }
    },
    [floorStateRef, roomSize, commitFloorState]
  );

  const handleOpenTableEditor = useCallback(() => {
    soundFX.playUiClick();
    setAiScreenshotMode(false);
    setSelectedSlotIndex(null);
    setIsPhoneMenuOpen(false);
    setEditorSelection(null);
    setTableEditorMode(true);
  }, [setAiScreenshotMode, setSelectedSlotIndex, setIsPhoneMenuOpen]);

  const handleCloseTableEditor = useCallback(() => {
    soundFX.playUiClick();
    commitEditedSlots(floorStateRef.current.slots, true);
    setTableEditorMode(false);
    setEditorSelection(null);
  }, [commitEditedSlots, floorStateRef]);

  const handleEditorMoveTarget = useCallback(
    (target: RoomEditorTarget, rawX: number, rawY: number, overrideSnapStep?: number) => {
      const snapStep = overrideSnapStep ?? (editorSnapGrid ? 16 : 0);

      if (target.kind === 'TABLE') {
        const prev = floorStateRef.current;
        const current = prev.slots[target.slotIndex];
        if (!current) return;
        const clamped = clampTablePosition(rawX, rawY, current.capacity, roomSize, snapStep);
        if (current.x === clamped.x && current.y === clamped.y) return;
        const nextSlots = prev.slots.map((s) =>
          s.slotIndex === target.slotIndex ? { ...s, x: clamped.x, y: clamped.y } : s
        );
        commitFloorState({
          ...prev,
          slots: nextSlots,
        });
        return;
      }

      const cur = customRoomLayoutRef.current;
      if (target.kind === 'WAITING_LINE') {
        const clamped = clampWaitingZonePosition(cur, rawX, rawY, snapStep);
        if (clamped.x === cur.waitingZone.x && clamped.topY === cur.waitingZone.topY) return;
        applyCustomRoomLayout({
          ...cur,
          waitingZone: {
            ...cur.waitingZone,
            x: clamped.x,
            topY: clamped.topY,
          },
        });
        return;
      }

      if (target.kind === 'KITCHEN') {
        const clamped = clampKitchenZonePosition(
          cur,
          rawX,
          rawY,
          cur.kitchenZone.passSide,
          snapStep
        );
        if (clamped.x === cur.kitchenZone.x && clamped.y === cur.kitchenZone.y) return;
        applyCustomRoomLayout({
          ...cur,
          kitchenZone: {
            ...cur.kitchenZone,
            x: clamped.x,
            y: clamped.y,
          },
        });
        return;
      }

      if (target.kind === 'STATION') {
        const clamped = clampStationPosition(cur, target.stationId, rawX, rawY, snapStep);
        const existing = cur.stations[target.stationId];
        if (existing.x === clamped.x && existing.y === clamped.y) return;
        applyCustomRoomLayout({
          ...cur,
          stations: {
            ...cur.stations,
            [target.stationId]: clamped,
          },
        });
      }
    },
    [editorSnapGrid, floorStateRef, roomSize, commitFloorState, applyCustomRoomLayout]
  );

  const handleEditorResizeRoom = useCallback(
    (nextWidth: number, nextHeight: number) => {
      soundFX.playUiClick();
      const resized = resizeCustomRoomLayout(
        customRoomLayoutRef.current,
        nextWidth,
        nextHeight
      );
      applyCustomRoomLayout(resized, true);
    },
    [applyCustomRoomLayout]
  );

  const handleEditorFlipKitchenPassSide = useCallback(
    (passSide: KitchenPassSide) => {
      soundFX.playUiClick();
      const cur = customRoomLayoutRef.current;
      const clamped = clampKitchenZonePosition(
        cur,
        cur.kitchenZone.x,
        cur.kitchenZone.y,
        passSide,
        0
      );
      applyCustomRoomLayout({
        ...cur,
        kitchenZone: {
          x: clamped.x,
          y: clamped.y,
          passSide,
        },
      });
    },
    [applyCustomRoomLayout]
  );

  const handleEditorSetWaitingSpacing = useCallback(
    (spacingY: number) => {
      soundFX.playUiClick();
      const cur = customRoomLayoutRef.current;
      const draft: CustomRoomLayout = {
        ...cur,
        waitingZone: {
          ...cur.waitingZone,
          spacingY,
        },
      };
      const clamped = clampWaitingZonePosition(
        draft,
        draft.waitingZone.x,
        draft.waitingZone.topY,
        0
      );
      applyCustomRoomLayout({
        ...draft,
        waitingZone: {
          ...draft.waitingZone,
          x: clamped.x,
          topY: clamped.topY,
        },
      });
    },
    [applyCustomRoomLayout]
  );

  const handleEditorResetTargetPosition = useCallback(
    (target: RoomEditorTarget) => {
      soundFX.playUiClick();
      const cur = customRoomLayoutRef.current;
      const def = createDefaultCustomRoomLayout(roomSize);
      if (target.kind === 'WAITING_LINE') {
        const clamped = clampWaitingZonePosition(
          { ...cur, waitingZone: { ...cur.waitingZone, spacingY: def.waitingZone.spacingY } },
          def.waitingZone.x,
          def.waitingZone.topY,
          0
        );
        applyCustomRoomLayout({
          ...cur,
          waitingZone: {
            x: clamped.x,
            topY: clamped.topY,
            spacingY: def.waitingZone.spacingY,
          },
        });
      } else if (target.kind === 'KITCHEN') {
        const clamped = clampKitchenZonePosition(
          cur,
          def.kitchenZone.x,
          def.kitchenZone.y,
          def.kitchenZone.passSide,
          0
        );
        applyCustomRoomLayout({
          ...cur,
          kitchenZone: {
            x: clamped.x,
            y: clamped.y,
            passSide: def.kitchenZone.passSide,
          },
        });
      } else if (target.kind === 'STATION') {
        const defPt = def.stations[target.stationId];
        const clamped = clampStationPosition(cur, target.stationId, defPt.x, defPt.y, 0);
        applyCustomRoomLayout({
          ...cur,
          stations: {
            ...cur.stations,
            [target.stationId]: clamped,
          },
        });
      }
    },
    [roomSize, applyCustomRoomLayout]
  );

  const handleEditorApplyRoomTemplate = useCallback(
    (templateId: RoomTemplateId) => {
      soundFX.playUiClick();
      const tpl = buildRoomTemplate(templateId, roomSize);
      applyCustomRoomLayout(tpl.layout, false);
      if (tpl.tables) {
        const nextSlots = tpl.tables.map((t, idx) => {
          const clamped = clampTablePosition(t.x, t.y, t.capacity, roomSize, 0);
          return createBlankTableSlot(idx, t.capacity, clamped.x, clamped.y, {
            isDecorated: Boolean(t.isDecorated),
            seatColors: t.seatColors,
          });
        });
        commitEditedSlots(nextSlots, true);
      } else {
        const defaultCaps = getPlaytestCapacities(
          roomSize,
          stageInWorld,
          worldNumber,
          isExperimental
        );
        const defaultSlots = buildTableEditorPreset(
          'DEFAULT',
          roomSize,
          defaultCaps,
          levelNumber
        );
        commitEditedSlots(defaultSlots, true);
      }
      setEditorSelection(null);
    },
    [
      roomSize,
      stageInWorld,
      worldNumber,
      isExperimental,
      levelNumber,
      applyCustomRoomLayout,
      commitEditedSlots,
    ]
  );

  const handleEditorImportJson = useCallback(
    (rawJson: string): { ok: boolean; error?: string } => {
      const parsed = parseCustomLevelJson(rawJson);
      if (!parsed.ok) {
        return { ok: false, error: parsed.error };
      }
      soundFX.playUiClick();
      applyCustomRoomLayout(parsed.data.room, false);
      const importedSlots = parsed.data.tables.map((t, idx) => {
        const clamped = clampTablePosition(t.x, t.y, t.capacity, roomSize, 0);
        return createBlankTableSlot(idx, t.capacity, clamped.x, clamped.y, {
          isDecorated: Boolean(t.isDecorated),
          seatColors: t.seatColors,
        });
      });
      commitEditedSlots(importedSlots, true);
      setEditorSelection(null);
      return { ok: true };
    },
    [roomSize, applyCustomRoomLayout, commitEditedSlots]
  );

  const handleEditorAddTable = useCallback(
    (capacity: TableCapacity) => {
      soundFX.playUiClick();
      const prevSlots = floorStateRef.current.slots;
      const spot = findOpenSpotForNewTable(prevSlots, capacity, roomSize, true);
      const newSlot = createBlankTableSlot(prevSlots.length, capacity, spot.x, spot.y);
      const nextSlots = [...prevSlots, newSlot];
      commitEditedSlots(nextSlots, true);
      setEditorSelection({ kind: 'TABLE', slotIndex: nextSlots.length - 1 });
    },
    [floorStateRef, roomSize, commitEditedSlots]
  );

  const handleEditorUpdateCapacity = useCallback(
    (slotIndex: number, capacity: TableCapacity) => {
      soundFX.playUiClick();
      const prevSlots = floorStateRef.current.slots;
      const nextSlots = prevSlots.map((s) =>
        s.slotIndex === slotIndex ? resizeTableSlot(s, capacity, roomSize) : s
      );
      commitEditedSlots(nextSlots, true);
    },
    [floorStateRef, roomSize, commitEditedSlots]
  );

  const handleEditorToggleDecorated = useCallback(
    (slotIndex: number) => {
      soundFX.playUiClick();
      const prevSlots = floorStateRef.current.slots;
      const nextSlots = prevSlots.map((s) =>
        s.slotIndex === slotIndex
          ? {
              ...s,
              isDecorated: !s.isDecorated,
              decorSetupTimerSec: 0,
              decorFinishTimerSec: 0,
            }
          : s
      );
      commitEditedSlots(nextSlots, false);
    },
    [floorStateRef, commitEditedSlots]
  );

  const handleEditorSetSeatColor = useCallback(
    (slotIndex: number, color: BistroColor | null) => {
      soundFX.playUiClick();
      const prevSlots = floorStateRef.current.slots;
      const nextSlots = prevSlots.map((s) =>
        s.slotIndex === slotIndex
          ? {
              ...s,
              seatColors: Array.from({ length: s.capacity }, () => color),
            }
          : s
      );
      commitEditedSlots(nextSlots, false);
    },
    [floorStateRef, commitEditedSlots]
  );

  const handleEditorDuplicateTable = useCallback(
    (slotIndex: number) => {
      soundFX.playUiClick();
      const prevSlots = floorStateRef.current.slots;
      const source = prevSlots[slotIndex];
      if (!source) return;
      const spot = findOpenSpotForNewTable(prevSlots, source.capacity, roomSize, true);
      const copy = createBlankTableSlot(prevSlots.length, source.capacity, spot.x, spot.y, {
        isDecorated: Boolean(source.isDecorated),
        seatColors: [...source.seatColors],
      });
      const nextSlots = [...prevSlots, copy];
      commitEditedSlots(nextSlots, true);
      setEditorSelection({ kind: 'TABLE', slotIndex: nextSlots.length - 1 });
    },
    [floorStateRef, roomSize, commitEditedSlots]
  );

  const handleEditorDeleteTable = useCallback(
    (slotIndex: number) => {
      const prevSlots = floorStateRef.current.slots;
      if (prevSlots.length <= 1) return;
      soundFX.playUiClick();
      const filtered = prevSlots.filter((s) => s.slotIndex !== slotIndex);
      commitEditedSlots(filtered, true);
      setEditorSelection((prevSel) => {
        if (!prevSel || prevSel.kind !== 'TABLE') return prevSel;
        if (filtered.length === 0) return null;
        return { kind: 'TABLE', slotIndex: Math.min(prevSel.slotIndex, filtered.length - 1) };
      });
    },
    [floorStateRef, commitEditedSlots]
  );

  const handleEditorAutoArrange = useCallback(() => {
    soundFX.playUiClick();
    const arranged = autoArrangeTables(floorStateRef.current.slots, roomSize, true);
    commitEditedSlots(arranged, true);
  }, [floorStateRef, roomSize, commitEditedSlots]);

  const handleEditorApplyPreset = useCallback(
    (preset: TableEditorPresetId) => {
      soundFX.playUiClick();
      const defaultCaps = getPlaytestCapacities(
        roomSize,
        stageInWorld,
        worldNumber,
        isExperimental
      );
      const presetSlots = buildTableEditorPreset(preset, roomSize, defaultCaps, levelNumber);
      commitEditedSlots(presetSlots, true);
      setEditorSelection(null);
    },
    [roomSize, stageInWorld, worldNumber, isExperimental, levelNumber, commitEditedSlots]
  );

  // Keyboard shortcuts while Room Editor is active (Esc, Delete/Backspace, D, Arrow nudge any entity)
  useEffect(() => {
    if (!isTableEditorActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        if (editorSelection !== null) {
          soundFX.playUiClick();
          setEditorSelection(null);
        } else {
          handleCloseTableEditor();
        }
        return;
      }

      if (editorSelection === null) return;

      if (
        editorSelection.kind === 'TABLE' &&
        (e.key === 'Delete' || e.key === 'Backspace')
      ) {
        e.preventDefault();
        handleEditorDeleteTable(editorSelection.slotIndex);
        return;
      }

      if (editorSelection.kind === 'TABLE' && (e.key === 'd' || e.key === 'D')) {
        e.preventDefault();
        handleEditorDuplicateTable(editorSelection.slotIndex);
        return;
      }

      if (
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight' ||
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown'
      ) {
        e.preventDefault();
        const step = e.shiftKey ? 4 : 16;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        const curLayout = customRoomLayoutRef.current;

        if (editorSelection.kind === 'TABLE') {
          const selected = floorStateRef.current.slots[editorSelection.slotIndex];
          if (!selected) return;
          handleEditorMoveTarget(editorSelection, selected.x + dx, selected.y + dy, 0);
        } else if (editorSelection.kind === 'WAITING_LINE') {
          handleEditorMoveTarget(
            editorSelection,
            curLayout.waitingZone.x + dx,
            curLayout.waitingZone.topY + dy,
            0
          );
        } else if (editorSelection.kind === 'KITCHEN') {
          handleEditorMoveTarget(
            editorSelection,
            curLayout.kitchenZone.x + dx,
            curLayout.kitchenZone.y + dy,
            0
          );
        } else if (editorSelection.kind === 'STATION') {
          const pt = curLayout.stations[editorSelection.stationId];
          handleEditorMoveTarget(editorSelection, pt.x + dx, pt.y + dy, 0);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isTableEditorActive,
    editorSelection,
    floorStateRef,
    handleCloseTableEditor,
    handleEditorDeleteTable,
    handleEditorDuplicateTable,
    handleEditorMoveTarget,
  ]);

  return {
    tableEditorMode,
    setTableEditorMode,
    isTableEditorActive,
    editorSelection,
    setEditorSelection,
    editorSnapGrid,
    setEditorSnapGrid,
    customRoomLayout,
    roomLayoutRev,
    editorValidation,
    resetRoomLayoutToDefault,
    handleOpenTableEditor,
    handleCloseTableEditor,
    handleEditorMoveTarget,
    handleEditorResizeRoom,
    handleEditorFlipKitchenPassSide,
    handleEditorSetWaitingSpacing,
    handleEditorResetTargetPosition,
    handleEditorApplyRoomTemplate,
    handleEditorImportJson,
    handleEditorAddTable,
    handleEditorUpdateCapacity,
    handleEditorToggleDecorated,
    handleEditorSetSeatColor,
    handleEditorDuplicateTable,
    handleEditorDeleteTable,
    handleEditorAutoArrange,
    handleEditorApplyPreset,
  };
}
