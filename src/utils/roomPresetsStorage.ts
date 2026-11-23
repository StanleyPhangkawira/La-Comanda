import {
  cloneRoomCustomizationExtra,
  createDefaultRoomCustomizationExtra,
  NamedRoomPreset,
  RoomCustomizationExtra,
  TableSeatingStyle,
} from './roomCustomizationTypes';
import { CustomRoomLayout, SerializedCustomLevelTable } from './customRoomLayout';
import { DioramaRoomSize } from '../components/diorama2d/dioramaPerspective';

const NAMED_PRESETS_STORAGE_KEY = 'la_comanda_room_presets_v1';

// ============================================================================
// ACTIVE PLAYTEST CUSTOMIZATION OVERRIDE REGISTRY
// ============================================================================
// Kept strictly null outside Playtest Studio so campaign shifts & inspect mode
// preserve 100% original geometry, lighting, and table styles.
let activeRoomCustomizationExtra: RoomCustomizationExtra | null = null;

export function setActiveRoomCustomizationExtra(extra: RoomCustomizationExtra | null): void {
  activeRoomCustomizationExtra = extra ? cloneRoomCustomizationExtra(extra) : null;
}

export function getActiveRoomCustomizationExtra(): RoomCustomizationExtra | null {
  return activeRoomCustomizationExtra;
}

export function getActiveTableSeatingStyle(slotIndex: number): TableSeatingStyle {
  return activeRoomCustomizationExtra?.tableStylesBySlot[slotIndex] ?? 'STANDARD';
}

// ============================================================================
// LOCAL STORAGE NAMED PRESETS CRUD
// ============================================================================

export function loadNamedRoomPresets(): NamedRoomPreset[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(NAMED_PRESETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is NamedRoomPreset =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.name === 'string' &&
          Boolean(item.room) &&
          Array.isArray(item.tables)
      )
      .map((item) => ({
        ...item,
        roomSize: item.roomSize === 'EXPANDED' ? 'EXPANDED' : 'STANDARD',
        extra: item.extra
          ? {
              ...createDefaultRoomCustomizationExtra(),
              ...item.extra,
              lighting: {
                ...createDefaultRoomCustomizationExtra().lighting,
                ...(item.extra.lighting ?? {}),
              },
              elevationZones: Array.isArray(item.extra.elevationZones)
                ? item.extra.elevationZones
                : [],
              customProps: Array.isArray(item.extra.customProps) ? item.extra.customProps : [],
              tableStylesBySlot:
                item.extra.tableStylesBySlot && typeof item.extra.tableStylesBySlot === 'object'
                  ? item.extra.tableStylesBySlot
                  : {},
              wallPanels: Array.isArray(item.extra.wallPanels)
                ? item.extra.wallPanels
                : undefined,
            }
          : createDefaultRoomCustomizationExtra(),
      }));
  } catch {
    return [];
  }
}

function persistNamedRoomPresets(presets: NamedRoomPreset[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(NAMED_PRESETS_STORAGE_KEY, JSON.stringify(presets));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function saveNamedRoomPreset(params: {
  id?: string | null;
  name: string;
  roomSize: DioramaRoomSize;
  room: CustomRoomLayout;
  tables: SerializedCustomLevelTable[];
  extra: RoomCustomizationExtra;
}): { presets: NamedRoomPreset[]; saved: NamedRoomPreset } {
  const existing = loadNamedRoomPresets();
  const cleanName = params.name.trim() || `Room ${existing.length + 1}`;
  const now = Date.now();
  const targetId = params.id || `preset_${now}_${Math.random().toString(36).slice(2, 6)}`;

  const saved: NamedRoomPreset = {
    id: targetId,
    name: cleanName,
    updatedAt: now,
    roomSize: params.roomSize,
    room: JSON.parse(JSON.stringify(params.room)) as CustomRoomLayout,
    tables: JSON.parse(JSON.stringify(params.tables)) as SerializedCustomLevelTable[],
    extra: cloneRoomCustomizationExtra(params.extra),
  };

  const idx = existing.findIndex((p) => p.id === targetId);
  const next =
    idx >= 0
      ? existing.map((p, i) => (i === idx ? saved : p))
      : [saved, ...existing].slice(0, 24);

  persistNamedRoomPresets(next);
  return { presets: next, saved };
}

export function renameNamedRoomPreset(id: string, nextName: string): NamedRoomPreset[] {
  const cleanName = nextName.trim();
  if (!cleanName) return loadNamedRoomPresets();
  const next = loadNamedRoomPresets().map((p) =>
    p.id === id ? { ...p, name: cleanName, updatedAt: Date.now() } : p
  );
  persistNamedRoomPresets(next);
  return next;
}

export function duplicateNamedRoomPreset(id: string): {
  presets: NamedRoomPreset[];
  duplicated: NamedRoomPreset | null;
} {
  const existing = loadNamedRoomPresets();
  const src = existing.find((p) => p.id === id);
  if (!src) return { presets: existing, duplicated: null };
  const now = Date.now();
  const copy: NamedRoomPreset = {
    ...JSON.parse(JSON.stringify(src)),
    id: `preset_${now}_${Math.random().toString(36).slice(2, 6)}`,
    name: `${src.name} Copy`,
    updatedAt: now,
  };
  const next = [copy, ...existing].slice(0, 24);
  persistNamedRoomPresets(next);
  return { presets: next, duplicated: copy };
}

export function deleteNamedRoomPreset(id: string): NamedRoomPreset[] {
  const next = loadNamedRoomPresets().filter((p) => p.id !== id);
  persistNamedRoomPresets(next);
  return next;
}
