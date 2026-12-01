import { useSyncExternalStore } from 'react';
import type { EditorGhostPreviewOptions } from '../components/diorama3d/editor/ghostPreview3D';
import type { EditorHoverArrow3DSpec } from '../components/diorama3d/editor/editorHoverArrows3D';
import type { EditorCursor3DSpec } from '../components/diorama3d/editor/editorCursor3D';
import type {
  EditorDragGuides,
  EditorHoverWhisper,
  EditorTactileFxEvent,
} from '../components/diorama2d/viewer/editor/editorToolTypes';

export interface EditorDragBadgeState {
  visible: boolean;
  text: string;
  clientX: number;
  clientY: number;
}

export interface RoomEditorInteractionState {
  liveGhost: EditorGhostPreviewOptions | null;
  dragGuides: EditorDragGuides | null;
  hoveredTargetKey: string | null;
  selectedTargetKey: string | null;
  hoverWhisper: EditorHoverWhisper | null;
  hoverArrow3D: EditorHoverArrow3DSpec | null;
  cursor3D: EditorCursor3DSpec | null;
  dragBadge: EditorDragBadgeState | null;
  overHud: boolean;
  hideOsCursor: boolean;
  tactileFx: EditorTactileFxEvent | null;
  isTossReady: boolean;
  activeStoryElevY: number;
  storyXRayFade: boolean;
}

export interface RoomEditorInteractionStore {
  getState: () => RoomEditorInteractionState;
  getActiveDragGuides: () => EditorDragGuides | null;
  getHoveredTargetKey: () => string | null;
  getSelectedTargetKey: () => string | null;
  getHoverWhisper: () => EditorHoverWhisper | null;
  getDragBadge: () => EditorDragBadgeState | null;
  getHideOsCursor: () => boolean;
  getIsTossReady: () => boolean;
  setLiveGhost: (ghost: EditorGhostPreviewOptions | null) => void;
  setDragGuides: (guides: EditorDragGuides | null) => void;
  setHoveredTarget: (key: string | null, whisper: EditorHoverWhisper | null) => void;
  setSelectedTargetKey: (key: string | null) => void;
  setHoverWhisper: (whisper: EditorHoverWhisper | null) => void;
  setHoverArrow3D: (spec: EditorHoverArrow3DSpec | null) => void;
  setCursor3D: (spec: EditorCursor3DSpec | null) => void;
  setDragBadge: (badge: EditorDragBadgeState | null) => void;
  setOverHud: (overHud: boolean) => void;
  updateHoverArrowCursor: (clientX: number, clientY: number) => void;
  pushTactileFx: (ev: EditorTactileFxEvent | null) => void;
  setStoryViewState: (activeStoryElevY: number, storyXRayFade: boolean) => void;
  reset: () => void;
  subscribeFrame: (listener: () => void) => () => void;
  subscribeHoveredTargetKey: (listener: () => void) => () => void;
  subscribeHoverWhisper: (listener: () => void) => () => void;
  subscribeDragBadge: (listener: () => void) => () => void;
  subscribeHideOsCursor: (listener: () => void) => () => void;
  subscribeIsTossReady: (listener: () => void) => () => void;
}

const EMPTY_STATE: RoomEditorInteractionState = {
  liveGhost: null,
  dragGuides: null,
  hoveredTargetKey: null,
  selectedTargetKey: null,
  hoverWhisper: null,
  hoverArrow3D: null,
  cursor3D: null,
  dragBadge: null,
  overHud: false,
  hideOsCursor: false,
  tactileFx: null,
  isTossReady: false,
  activeStoryElevY: 0,
  storyXRayFade: false,
};

function whispersEqual(a: EditorHoverWhisper | null, b: EditorHoverWhisper | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.label === b.label &&
    a.sublabel === b.sublabel &&
    a.accentHex === b.accentHex &&
    Math.abs(a.clientX - b.clientX) < 1 &&
    Math.abs(a.clientY - b.clientY) < 1
  );
}

function badgesEqual(a: EditorDragBadgeState | null, b: EditorDragBadgeState | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.visible === b.visible &&
    a.text === b.text &&
    Math.abs(a.clientX - b.clientX) < 1 &&
    Math.abs(a.clientY - b.clientY) < 1
  );
}

function computeHideOsCursor(s: RoomEditorInteractionState): boolean {
  if (s.overHud) return false;
  if (s.cursor3D && s.cursor3D.mode !== 'none') return true;
  if (s.hoverArrow3D) return true;
  return false;
}

/**
 * External ref-backed interaction store for the 3D Room Editor (mirroring `FloorSimStore`).
 * Keeps 60fps cursor poses, active face highlights, drag guides, floating drag badges,
 * hover highlights, and tactile FX out of top-level React `useState` so hovering and dragging
 * trigger zero `PlaytestStudioView` re-renders.
 */
export function createRoomEditorInteractionStore(): RoomEditorInteractionStore {
  let state: RoomEditorInteractionState = { ...EMPTY_STATE };
  let cachedGuides: EditorDragGuides | null = null;
  let cachedGuidesDirty = true;
  let lastCursorX: number | undefined;
  let lastCursorY: number | undefined;

  const frameListeners = new Set<() => void>();
  const hoveredKeyListeners = new Set<() => void>();
  const whisperListeners = new Set<() => void>();
  const badgeListeners = new Set<() => void>();
  const hideCursorListeners = new Set<() => void>();
  const tossReadyListeners = new Set<() => void>();

  const emit = (set: Set<() => void>) => {
    set.forEach((fn) => fn());
  };

  const syncHideOsCursor = () => {
    const nextHide = computeHideOsCursor(state);
    if (nextHide !== state.hideOsCursor) {
      state = { ...state, hideOsCursor: nextHide };
      emit(hideCursorListeners);
    }
  };

  const getActiveDragGuides = (): EditorDragGuides | null => {
    if (!cachedGuidesDirty) return cachedGuides;
    cachedGuidesDirty = false;
    const { dragGuides, hoveredTargetKey, selectedTargetKey } = state;
    if (!dragGuides && !hoveredTargetKey && !selectedTargetKey) {
      cachedGuides = null;
    } else if (
      dragGuides &&
      dragGuides.hoveredTargetKey === hoveredTargetKey &&
      dragGuides.selectedTargetKey === selectedTargetKey
    ) {
      cachedGuides = dragGuides;
    } else {
      cachedGuides = { ...(dragGuides ?? {}), hoveredTargetKey, selectedTargetKey };
    }
    return cachedGuides;
  };

  return {
    getState: () => state,
    getActiveDragGuides,
    getHoveredTargetKey: () => state.hoveredTargetKey,
    getSelectedTargetKey: () => state.selectedTargetKey,
    getHoverWhisper: () => state.hoverWhisper,
    getDragBadge: () => state.dragBadge,
    getHideOsCursor: () => state.hideOsCursor,
    getIsTossReady: () => state.isTossReady,

    setLiveGhost: (ghost) => {
      if (state.liveGhost === null && ghost === null) return;
      state = { ...state, liveGhost: ghost };
      emit(frameListeners);
    },

    setDragGuides: (guides) => {
      const nextToss = Boolean(guides?.isTossReady);
      const tossChanged = state.isTossReady !== nextToss;
      if (state.dragGuides === null && guides === null && !tossChanged) return;
      state = { ...state, dragGuides: guides, isTossReady: nextToss };
      cachedGuidesDirty = true;
      emit(frameListeners);
      if (tossChanged) emit(tossReadyListeners);
    },

    setHoveredTarget: (key, whisper) => {
      const keyChanged = state.hoveredTargetKey !== key;
      const whisperChanged = !whispersEqual(state.hoverWhisper, whisper);
      if (!keyChanged && !whisperChanged) return;
      state = { ...state, hoveredTargetKey: key, hoverWhisper: whisper };
      if (keyChanged) cachedGuidesDirty = true;
      emit(frameListeners);
      if (keyChanged) emit(hoveredKeyListeners);
      if (whisperChanged) emit(whisperListeners);
    },

    setSelectedTargetKey: (key) => {
      if (state.selectedTargetKey === key) return;
      state = { ...state, selectedTargetKey: key };
      cachedGuidesDirty = true;
      emit(frameListeners);
    },

    setHoverWhisper: (whisper) => {
      if (whispersEqual(state.hoverWhisper, whisper)) return;
      state = { ...state, hoverWhisper: whisper };
      emit(whisperListeners);
    },

    setHoverArrow3D: (spec) => {
      if (state.hoverArrow3D === null && spec === null) return;
      const next =
        spec && spec.clientX === undefined && lastCursorX !== undefined
          ? { ...spec, clientX: lastCursorX, clientY: lastCursorY }
          : spec;
      state = { ...state, hoverArrow3D: next };
      syncHideOsCursor();
      emit(frameListeners);
    },

    setCursor3D: (spec) => {
      if (state.cursor3D === null && spec === null) return;
      state = { ...state, cursor3D: spec };
      syncHideOsCursor();
      emit(frameListeners);
    },

    setDragBadge: (badge) => {
      if (badgesEqual(state.dragBadge, badge)) return;
      state = { ...state, dragBadge: badge };
      emit(badgeListeners);
    },

    setOverHud: (overHud) => {
      if (state.overHud === overHud) return;
      state = { ...state, overHud };
      syncHideOsCursor();
      emit(frameListeners);
    },

    updateHoverArrowCursor: (clientX, clientY) => {
      lastCursorX = clientX;
      lastCursorY = clientY;
      if (!state.hoverArrow3D) return;
      state.hoverArrow3D = { ...state.hoverArrow3D, clientX, clientY };
    },

    pushTactileFx: (ev) => {
      if (state.tactileFx === ev) return;
      state = { ...state, tactileFx: ev };
      emit(frameListeners);
    },

    setStoryViewState: (activeStoryElevY, storyXRayFade) => {
      if (state.activeStoryElevY === activeStoryElevY && state.storyXRayFade === storyXRayFade) {
        return;
      }
      state = { ...state, activeStoryElevY, storyXRayFade };
      emit(frameListeners);
    },

    reset: () => {
      const prevKey = state.hoveredTargetKey;
      const prevWhisper = state.hoverWhisper;
      const prevBadge = state.dragBadge;
      const prevHide = state.hideOsCursor;
      const prevToss = state.isTossReady;
      state = { ...EMPTY_STATE };
      cachedGuides = null;
      cachedGuidesDirty = false;
      emit(frameListeners);
      if (prevKey !== null) emit(hoveredKeyListeners);
      if (prevWhisper !== null) emit(whisperListeners);
      if (prevBadge !== null) emit(badgeListeners);
      if (prevHide !== false) emit(hideCursorListeners);
      if (prevToss !== false) emit(tossReadyListeners);
    },

    subscribeFrame: (listener) => {
      frameListeners.add(listener);
      return () => {
        frameListeners.delete(listener);
      };
    },
    subscribeHoveredTargetKey: (listener) => {
      hoveredKeyListeners.add(listener);
      return () => {
        hoveredKeyListeners.delete(listener);
      };
    },
    subscribeHoverWhisper: (listener) => {
      whisperListeners.add(listener);
      return () => {
        whisperListeners.delete(listener);
      };
    },
    subscribeDragBadge: (listener) => {
      badgeListeners.add(listener);
      return () => {
        badgeListeners.delete(listener);
      };
    },
    subscribeHideOsCursor: (listener) => {
      hideCursorListeners.add(listener);
      return () => {
        hideCursorListeners.delete(listener);
      };
    },
    subscribeIsTossReady: (listener) => {
      tossReadyListeners.add(listener);
      return () => {
        tossReadyListeners.delete(listener);
      };
    },
  };
}

const NOOP_SUBSCRIBE = () => () => {};
const RETURN_NULL = () => null;
const RETURN_FALSE = () => false;

export function useEditorHoveredTargetKey(
  store?: RoomEditorInteractionStore | null,
  fallback: string | null = null
): string | null {
  const val = useSyncExternalStore(
    store ? store.subscribeHoveredTargetKey : NOOP_SUBSCRIBE,
    store ? store.getHoveredTargetKey : RETURN_NULL,
    store ? store.getHoveredTargetKey : RETURN_NULL
  );
  return store ? val : fallback;
}

export function useEditorHoverWhisper(
  store?: RoomEditorInteractionStore | null,
  fallback: EditorHoverWhisper | null = null
): EditorHoverWhisper | null {
  const val = useSyncExternalStore(
    store ? store.subscribeHoverWhisper : NOOP_SUBSCRIBE,
    store ? store.getHoverWhisper : RETURN_NULL,
    store ? store.getHoverWhisper : RETURN_NULL
  );
  return store ? val : fallback;
}

export function useEditorDragBadge(
  store?: RoomEditorInteractionStore | null
): EditorDragBadgeState | null {
  return useSyncExternalStore(
    store ? store.subscribeDragBadge : NOOP_SUBSCRIBE,
    store ? store.getDragBadge : RETURN_NULL,
    store ? store.getDragBadge : RETURN_NULL
  );
}

export function useEditorHideOsCursor(
  store?: RoomEditorInteractionStore | null
): boolean {
  return useSyncExternalStore(
    store ? store.subscribeHideOsCursor : NOOP_SUBSCRIBE,
    store ? store.getHideOsCursor : RETURN_FALSE,
    store ? store.getHideOsCursor : RETURN_FALSE
  );
}

export function useEditorIsTossReady(
  store?: RoomEditorInteractionStore | null,
  fallback = false
): boolean {
  const val = useSyncExternalStore(
    store ? store.subscribeIsTossReady : NOOP_SUBSCRIBE,
    store ? store.getIsTossReady : RETURN_FALSE,
    store ? store.getIsTossReady : RETURN_FALSE
  );
  return store ? val : fallback;
}
