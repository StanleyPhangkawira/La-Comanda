import React from 'react';
import { LevelConfig } from '../../types/game';
import { soundFX } from '../../utils/sound';
import {
  Box,
  ChevronRight,
  Eye,
  Layers,
  Lock,
  Play,
  Sparkles,
  Unlock,
  Wrench,
  X,
} from 'lucide-react';

interface MainMenuPlaytestModalProps {
  playableLevel: LevelConfig;
  playtestMode: boolean;
  unlockAllLevels: boolean;
  onTogglePlaytestMode: () => void;
  onLaunchPlaytestShift: () => void;
  onToggleUnlockAll: () => void;
  onOpenDiorama3DSandbox: () => void;
  onOpenDioramaViewer: () => void;
  onOpenWorldViewer: () => void;
  onClose: () => void;
}

export const MainMenuPlaytestModal: React.FC<MainMenuPlaytestModalProps> = ({
  playableLevel,
  playtestMode,
  unlockAllLevels,
  onTogglePlaytestMode,
  onLaunchPlaytestShift,
  onToggleUnlockAll,
  onOpenDiorama3DSandbox,
  onOpenDioramaViewer,
  onOpenWorldViewer,
  onClose,
}) => (
  <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 z-50">
    <div className="max-w-[400px] w-full cozy-slab-plum rounded-[24px] p-2">
      <div className="cozy-slab-cream rounded-[18px] p-4 text-[#2A1824] space-y-3">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-dashed border-[#DFCEB2]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#2A1824] text-[#FDE68A] flex items-center justify-center">
              <Wrench className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base leading-none">
                Playtest &amp; Viewers
              </h2>
              <div className="text-[11px] font-mono font-bold text-[#694656] mt-0.5">
                Debug tools &amp; visual inspectors
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              onClose();
            }}
            aria-label="Close playtest modal"
            className="w-8 h-8 rounded-lg bg-gradient-to-b from-[#F7EFE2] to-[#E5D4B7] text-[#3D2432] shadow-[0_2px_0_#BEA986] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Setting 1: Playtest Shift Mode (Infinite Patience + Auto-Fill Orders) */}
        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            onTogglePlaytestMode();
          }}
          className={`w-full p-3 rounded-xl flex items-center justify-between gap-3 transition-all cursor-pointer ${
            playtestMode
              ? 'bg-gradient-to-b from-[#E7F8F3] to-[#C8ECE3] text-[#143D33] shadow-[0_3px_0_#469A90]'
              : 'bg-[#F4EBD9] text-[#2A1824] shadow-[0_3px_0_#D1BFA0]'
          }`}
        >
          <div className="flex items-center gap-2.5 text-left">
            <Sparkles
              className={`w-4 h-4 shrink-0 ${
                playtestMode ? 'text-[#2E856E]' : 'text-[#8C5B38]'
              }`}
            />
            <div>
              <div className="font-display font-bold text-sm leading-tight">
                Playtest Shift Mode
              </div>
              <div className="text-[11px] font-semibold opacity-80">
                Infinite patience, auto-fill orders &amp; debug bar
              </div>
            </div>
          </div>
          <span
            className={`px-2.5 py-1 rounded-lg font-mono font-bold text-xs shrink-0 ${
              playtestMode ? 'bg-[#2E856E] text-white' : 'bg-[#DFCEB2] text-[#5E3E4D]'
            }`}
          >
            {playtestMode ? 'ON' : 'OFF'}
          </span>
        </button>

        {/* Quick Launch Playtest Shift */}
        <button
          type="button"
          onClick={() => {
            soundFX.playUiNode();
            onClose();
            onLaunchPlaytestShift();
          }}
          className="w-full p-3 rounded-xl bg-gradient-to-b from-[#39A086] to-[#246E5A] hover:brightness-105 text-white shadow-[0_3px_0_#17473B] active:translate-y-[2px] transition-all flex items-center justify-between gap-2 cursor-pointer"
        >
          <div className="flex items-center gap-2.5 text-left">
            <Play className="w-4 h-4 text-[#FDE68A] fill-current shrink-0" />
            <div>
              <div className="font-display font-bold text-sm leading-tight">
                Playtest Shift {playableLevel.levelNumber} Now
              </div>
              <div className="text-[11px] text-[#E7F8F3]/90">
                Instant launch · no questions · infinite patience
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-white shrink-0" />
        </button>

        {/* Setting 2: Unlock All Shifts & Worlds */}
        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            onToggleUnlockAll();
          }}
          className={`w-full p-3 rounded-xl flex items-center justify-between gap-3 transition-all cursor-pointer ${
            unlockAllLevels
              ? 'bg-gradient-to-b from-[#E7F8F3] to-[#C8ECE3] text-[#143D33] shadow-[0_3px_0_#469A90]'
              : 'bg-[#F4EBD9] text-[#2A1824] shadow-[0_3px_0_#D1BFA0]'
          }`}
        >
          <div className="flex items-center gap-2.5 text-left">
            {unlockAllLevels ? (
              <Unlock className="w-4 h-4 text-[#2E856E] shrink-0" />
            ) : (
              <Lock className="w-4 h-4 text-[#8C5B38] shrink-0" />
            )}
            <div>
              <div className="font-display font-bold text-sm leading-tight">
                Unlock All Shifts &amp; Worlds
              </div>
              <div className="text-[11px] font-semibold opacity-80">
                Bypass star locks on Service Map (W1–W12)
              </div>
            </div>
          </div>
          <span
            className={`px-2.5 py-1 rounded-lg font-mono font-bold text-xs shrink-0 ${
              unlockAllLevels ? 'bg-[#2E856E] text-white' : 'bg-[#DFCEB2] text-[#5E3E4D]'
            }`}
          >
            {unlockAllLevels ? 'ON' : 'OFF'}
          </span>
        </button>

        {/* Viewer 0: World 1 Three.js 3D Diorama Playtest Sandbox */}
        <button
          type="button"
          onClick={() => {
            soundFX.playUiNode();
            onClose();
            onOpenDiorama3DSandbox();
          }}
          className="w-full p-3 rounded-xl bg-gradient-to-b from-[#6b2d4a] to-[#4b1d34] hover:brightness-110 text-white shadow-[0_3px_0_#2a1223] active:translate-y-[2px] transition-all flex items-center justify-between gap-2 cursor-pointer"
        >
          <div className="flex items-center gap-2.5 text-left">
            <Box className="w-4 h-4 text-[#FDE68A] shrink-0" />
            <div>
              <div className="font-display font-bold text-sm leading-tight">
                3D Diorama Playtest Sandbox
              </div>
              <div className="text-[11px] text-[#f5e6d8]/90">
                World 1 Three.js prototype · SVG / 3D toggle
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-white shrink-0" />
        </button>

        {/* Viewer 1: Playable 2D Diorama Sandbox */}
        <button
          type="button"
          onClick={() => {
            soundFX.playUiNode();
            onClose();
            onOpenDioramaViewer();
          }}
          className="w-full p-3 rounded-xl bg-gradient-to-b from-[#4F46E5] to-[#3730A3] hover:brightness-105 text-white shadow-[0_3px_0_#1E1B4B] active:translate-y-[2px] transition-all flex items-center justify-between gap-2 cursor-pointer"
        >
          <div className="flex items-center gap-2.5 text-left">
            <Layers className="w-4 h-4 text-[#FDE68A] shrink-0" />
            <div>
              <div className="font-display font-bold text-sm leading-tight">
                2D Diorama Playtest Sandbox
              </div>
              <div className="text-[11px] text-[#E0E7FF]/90">
                Playable infinite-patience floor · W1–W12 &amp; 5 bonus themes
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-white shrink-0" />
        </button>

        {/* Viewer 2: Current 2D Worlds Inspector */}
        <button
          type="button"
          onClick={() => {
            soundFX.playUiNode();
            onClose();
            onOpenWorldViewer();
          }}
          className="w-full p-3 rounded-xl bg-gradient-to-b from-[#FEF6D8] to-[#FCE59E] hover:brightness-[1.03] text-[#4A2B0A] shadow-[0_3px_0_#C9832B] active:translate-y-[2px] transition-all flex items-center justify-between gap-2 cursor-pointer"
        >
          <div className="flex items-center gap-2.5 text-left">
            <Eye className="w-4 h-4 text-[#B45309] shrink-0" />
            <div>
              <div className="font-display font-bold text-sm leading-tight">
                2D World Viewer (W1–W12)
              </div>
              <div className="text-[11px] font-semibold text-[#8D4B28]">
                Inspect furniture, carpets, Stylist &amp; stations
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#8D4B28] shrink-0" />
        </button>
      </div>
    </div>
  </div>
);
