import React from 'react';
import {
  RoomEditorInteractionStore,
  useEditorHoverWhisper,
  useEditorIsTossReady,
} from '../../../state/roomEditorInteractionStore';
import { EditorRadialPetalMenu } from './EditorRadialPetalMenu';

type BaseMenuProps = React.ComponentProps<typeof EditorRadialPetalMenu>;

export interface EditorRadialMenuBridgeProps
  extends Omit<BaseMenuProps, 'hoverWhisper' | 'isTossReady'> {
  interactionStore: RoomEditorInteractionStore;
}

/**
 * Leaf subscriber isolating high-frequency hover whisper and toss-ready flips
 * from `PlaytestStudioEditorAndDock` and `PlaytestStudioView`.
 */
export const EditorRadialMenuBridge: React.FC<EditorRadialMenuBridgeProps> = ({
  interactionStore,
  ...rest
}) => {
  const hoverWhisper = useEditorHoverWhisper(interactionStore);
  const isTossReady = useEditorIsTossReady(interactionStore);
  return (
    <EditorRadialPetalMenu
      {...rest}
      hoverWhisper={hoverWhisper}
      isTossReady={isTossReady}
    />
  );
};
