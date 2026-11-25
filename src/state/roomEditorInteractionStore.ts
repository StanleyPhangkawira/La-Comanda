import { useSyncExternalStore } from 'react';
import type { EditorGhostPreviewOptions } from '../components/diorama3d/editor/ghostPreview3D';
import type {
  EditorDragGuides,
  EditorHoverWhisper,
  EditorTactileFxEvent,
} from '../components/diorama2d/viewer/editor/editorToolTypes';

export interface RoomEditorInteractionState {
  liveGhost: EditorGhostPreviewOptions | null;
  dragGuides: EditorDragGuides | null;
  hoveredTargetKey: string | null;
  selectedTargetKey: string | null;
  hoverWhisper: EditorHoverWhisper | null;
  tactileFx: EditorTactileFxEvent | null;
  isTossReady: boolean;
}

export interface RoomEditorInteractionStore {
  getState: () => RoomEditorInteractionState;
  getActiveDragGuides: () => EditorDragGuides | null;
  getHoveredTargetKey: () => string | null;
  getSelectedTargetKey: () => string | null;
  getHoverWhisper: () => EditorHoverWhisper | null;
  getIsTossReady: () => boolean;
  setLiveGhost: (ghost: EditorGhostPreviewOptions | null) => void;
  setDragGuides: (guides: EditorDragGuides | null) => void;
  setHoveredTarget: (key: string | null, whisper: EditorHoverWhisper | null) => void;
  setSelectedTargetKey: (key: string | null) => void;
  setHoverWhisper: (whisper: EditorHoverWhisper | null) => void;
  pushTactileFx: (ev: EditorTactileFxEvent | null) => void;
  reset: () => void;
  subscribeFrame: (listener: () => void) => () => void;
  subscribeHoveredTargetKey: (listener: () => void) => () => void;
  subscribeHoverWhisper: (listener: () => void) => () => void;
  subscribeIsTossReady: (listener: () => void) => () => void;
}

const EMPTY_STATE: RoomEditorInteractionState = {
  liveGhost: null,
  dragGuides: null,
  hoveredTargetKey: null,
  selectedTargetKey: null,
  hoverWhisper: null,
  tactileFx: null,
  isTossReady: false,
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

/**
 * External ref-backed interaction store for the 3D Room Editor (mirroring `FloorSimStore`).
 * Keeps 60fps cursor ghost previews, drag alignment guides, hover target highlights, and
 * tactile FX events out of top-level React `useState` so hovering and dragging trigger
 * zero `PlaytestStudioView` re-renders.
 */
export function createRoomEditorInteractionStore(): RoomEditorInteractionStore {
  let state: RoomEditorInteractionState = { ...EMPTY_STATE };
  let cachedGuides: EditorDragGuides | null = null;
  let cachedGuidesDirty = true;

  const frameListeners = new Set<() => void>();
  const hoveredKeyListeners = new Set<() => void>();
  const whisperListeners = new Set<() => void>();
  const tossReadyListeners = new Set<() => void>();

  const emit = (set: Set<() => void>) => {
    set.forEach((fn) => fn());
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
      if (keyChanged) {
        cachedGuidesDirty = true;
      }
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

    pushTactileFx: (ev) => {
      if (state.tactileFx === ev) return;
      state = { ...state, tactileFx: ev };
      emit(frameListeners);
    },

    reset: () => {
      const prevKey = state.hoveredTargetKey;
      const prevWhisper = state.hoverWhisper;
      const prevToss = state.isTossReady;
      state = { ...EMPTY_STATE };
      cachedGuides = null;
      cachedGuidesDirty = false;
      emit(frameListeners);
      if (prevKey !== null) emit(hoveredKeyListeners);
      if (prevWhisper !== null) emit(whisperListeners);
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
