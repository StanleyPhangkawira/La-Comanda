import * as THREE from 'three';
import { canonToWorld3D } from '../world1CameraMath';
import {
  createEditorCursor3D,
  EditorCursor3DHandle,
  EditorCursor3DSpec,
} from './editorCursor3D';

export type {
  EditorActiveFaceHighlightSpec,
  EditorAxisGuideSpec,
  EditorCursor3DHandle,
  EditorCursor3DSpec,
  EditorCursorMode,
} from './editorCursor3D';

export interface EditorHoverArrow3DSpec {
  kind: 'move' | 'arrow';
  canonX: number;
  canonY: number;
  elevY: number;
  /** World-space unit direction for 'arrow' (e.g. [1,0,0], [-1,0,0], [0,1,0], [0,0,1]) */
  dirX?: number;
  dirY?: number;
  dirZ?: number;
  /** Live viewport cursor coordinates (retained for backward compatibility) */
  clientX?: number;
  clientY?: number;
}

export interface EditorHoverArrows3DHandle {
  group: THREE.Group;
  sync: (
    spec: EditorCursor3DSpec | EditorHoverArrow3DSpec | null,
    elapsedSec: number,
    camera?: THREE.Camera | null,
    domElement?: HTMLElement | null,
    dt?: number
  ) => void;
  dispose: () => void;
}

function isCursor3DSpec(
  spec: EditorCursor3DSpec | EditorHoverArrow3DSpec
): spec is EditorCursor3DSpec {
  return 'mode' in spec;
}

/**
 * Compatibility adapter delegating `createEditorHoverArrows3D()` to the unified
 * spring-smoothed `createEditorCursor3D()` controller.
 */
export function createEditorHoverArrows3D(): EditorHoverArrows3DHandle {
  const cursor3D: EditorCursor3DHandle = createEditorCursor3D();
  let lastElapsedSec = 0;

  return {
    group: cursor3D.group,
    sync: (spec, elapsedSec, camera, _domElement, dt) => {
      const safeDt =
        typeof dt === 'number' && Number.isFinite(dt)
          ? dt
          : Math.min(0.05, Math.max(0.001, elapsedSec - lastElapsedSec || 1 / 60));
      lastElapsedSec = elapsedSec;

      if (!spec) {
        cursor3D.sync(null, safeDt, elapsedSec, camera);
        return;
      }

      if (isCursor3DSpec(spec)) {
        cursor3D.sync(spec, safeDt, elapsedSec, camera);
        return;
      }

      const [wx, wy, wz] = canonToWorld3D(spec.canonX, spec.canonY, spec.elevY);
      const converted: EditorCursor3DSpec =
        spec.kind === 'move'
          ? {
              mode: 'move',
              worldPos: [wx, wy + 2, wz],
              normal: [0, 1, 0],
            }
          : {
              mode: 'arrow',
              worldPos: [wx, wy, wz],
              normal: [spec.dirX ?? 1, spec.dirY ?? 0, spec.dirZ ?? 0],
            };
      cursor3D.sync(converted, safeDt, elapsedSec, camera);
    },
    dispose: () => cursor3D.dispose(),
  };
}
