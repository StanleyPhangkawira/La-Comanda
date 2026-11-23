import React from 'react';
import {
  Armchair,
  Copy,
  Eraser,
  Flower2,
  Hammer,
  MousePointer2,
  Paintbrush,
} from 'lucide-react';
import { RoomEditorToolMode } from '../../diorama2d/viewer/editor/editorToolTypes';

interface EditorBottomToolDockProps {
  toolMode: RoomEditorToolMode;
  onSelectTool: (mode: RoomEditorToolMode) => void;
  paintSwatchHex: string;
  isOrbiting: boolean;
}

/**
 * Single centered 6-tool Tiny Glade-inspired bottom dock.
 * Auto-dims cleanly while orbiting the 3D diorama so the bistro stays unobstructed.
 */
export const EditorBottomToolDock: React.FC<EditorBottomToolDockProps> = ({
  toolMode,
  onSelectTool,
  paintSwatchHex,
  isOrbiting,
}) => {
  const isCloneOrErase = toolMode === 'CLONE' || toolMode === 'ERASE';

  const tools: Array<{
    id: RoomEditorToolMode;
    label: string;
    shortcut: string;
    active: boolean;
    icon: React.ReactNode;
    accentDot?: string;
    onClick: () => void;
  }> = [
    {
      id: 'MOVE',
      label: 'Move',
      shortcut: '1',
      active: toolMode === 'MOVE',
      icon: <MousePointer2 className="h-4 w-4" />,
      onClick: () => onSelectTool('MOVE'),
    },
    {
      id: 'BUILD',
      label: 'Build',
      shortcut: '2',
      active: toolMode === 'BUILD',
      icon: <Hammer className="h-4 w-4" />,
      onClick: () => onSelectTool('BUILD'),
    },
    {
      id: 'TABLES',
      label: 'Tables',
      shortcut: '3',
      active: toolMode === 'TABLES',
      icon: <Armchair className="h-4 w-4" />,
      onClick: () => onSelectTool('TABLES'),
    },
    {
      id: 'PROPS',
      label: 'Props',
      shortcut: '4',
      active: toolMode === 'PROPS',
      icon: <Flower2 className="h-4 w-4" />,
      onClick: () => onSelectTool('PROPS'),
    },
    {
      id: 'PAINT',
      label: 'Paint',
      shortcut: '5',
      active: toolMode === 'PAINT',
      icon: <Paintbrush className="h-4 w-4" />,
      accentDot: paintSwatchHex,
      onClick: () => onSelectTool('PAINT'),
    },
    {
      id: toolMode === 'ERASE' ? 'ERASE' : 'CLONE',
      label: toolMode === 'ERASE' ? 'Erase' : 'Clone',
      shortcut: '6',
      active: isCloneOrErase,
      icon:
        toolMode === 'ERASE' ? (
          <Eraser className="h-4 w-4" />
        ) : (
          <Copy className="h-4 w-4" />
        ),
      onClick: () => onSelectTool(toolMode === 'CLONE' ? 'ERASE' : 'CLONE'),
    },
  ];

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-3.5 z-40 flex justify-center px-3 transition-opacity duration-200 ${
        isOrbiting ? 'opacity-35' : 'opacity-100'
      }`}
    >
      <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-[#F5E8D0]/22 bg-[#18111C]/96 p-1.5 shadow-[0_12px_32px_rgba(8,4,12,0.58)]">
        {tools.map((t) => (
          <button
            key={t.label}
            type="button"
            onClick={t.onClick}
            title={`${t.label} (${t.shortcut})`}
            className={`relative flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[11px] font-bold transition-all ${
              t.active
                ? t.id === 'ERASE'
                  ? 'bg-rose-500/25 text-rose-100 ring-1 ring-rose-400/70'
                  : 'bg-amber-400 text-[#1E130A] shadow-sm'
                : 'text-[#FFF8E7]/78 hover:bg-white/10 hover:text-[#FFF8E7]'
            }`}
          >
            <span className="relative flex items-center justify-center">
              {t.icon}
              {t.accentDot && (
                <span
                  className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border border-[#18111C]"
                  style={{ backgroundColor: t.accentDot }}
                />
              )}
            </span>
            <span className="hidden sm:inline">{t.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};
