import React, { useState } from 'react';
import {
  Box,
  Camera,
  Contrast,
  Eraser,
  FastForward,
  Flame,
  Heart,
  ImagePlus,
  MoreHorizontal,
  Pause,
  PhoneCall,
  Play,
  RotateCcw,
  Sparkles,
  UserPlus,
  Users,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import { soundFX } from '../../../utils/sound';
import { StudioRenderer } from './dioramaViewerFixtures';

interface PlaytestStudioBottomDockProps {
  renderer: StudioRenderer;
  isPaused: boolean;
  onTogglePause: () => void;
  simSpeed: 1 | 2;
  onToggleSimSpeed: () => void;
  infPatience: boolean;
  onToggleInfPatience: () => void;
  autoFillOrders: boolean;
  onToggleAutoFillOrders: () => void;
  hasActivePhoneCall: boolean;
  electricityOutage: boolean;
  onSpawnGuest: (count: number) => void;
  onPopulateDemoGuests: () => void;
  onFastCook: () => void;
  onTriggerPhone: () => void;
  onToggleOutage: () => void;
  onBusAll: () => void;
  onResetPlaytest: () => void;
  // Scene toggles
  showAllStations: boolean;
  onToggleShowAllStations: () => void;
  peopleMode: '2D' | '3D';
  onTogglePeopleMode: () => void;
  forceStylizedTables: boolean;
  onToggleForceStylizedTables: () => void;
  // 2D Diorama extras
  blackoutBg: boolean;
  onToggleBlackoutBg: () => void;
  customBgUrl: string | null;
  onClickUploadBg: () => void;
  onClearCustomBg: () => void;
  onEnterAiScreenshot: () => void;
}

export const PlaytestStudioBottomDock: React.FC<PlaytestStudioBottomDockProps> = ({
  renderer,
  isPaused,
  onTogglePause,
  simSpeed,
  onToggleSimSpeed,
  infPatience,
  onToggleInfPatience,
  autoFillOrders,
  onToggleAutoFillOrders,
  hasActivePhoneCall,
  electricityOutage,
  onSpawnGuest,
  onPopulateDemoGuests,
  onFastCook,
  onTriggerPhone,
  onToggleOutage,
  onBusAll,
  onResetPlaytest,
  showAllStations,
  onToggleShowAllStations,
  peopleMode,
  onTogglePeopleMode,
  forceStylizedTables,
  onToggleForceStylizedTables,
  blackoutBg,
  onToggleBlackoutBg,
  customBgUrl,
  onClickUploadBg,
  onClearCustomBg,
  onEnterAiScreenshot,
}) => {
  const [moreOpen, setMoreOpen] = useState(false);
  const is3D = renderer === 'THREE_D';
  const is2DDiorama = renderer === 'DIORAMA_2D';

  return (
    <footer className="fixed bottom-2.5 left-2.5 right-2.5 z-30 flex flex-col items-center gap-1.5 pointer-events-none">
      {/* Secondary Compact Overflow Popover */}
      {moreOpen && (
        <div className="pointer-events-auto px-2.5 py-2 rounded-xl bg-[#1E1118]/96 border border-[#5E3E4D] shadow-2xl flex flex-wrap items-center justify-center gap-1.5 text-[#FFFDF7] max-w-[92vw]">
          <button
            type="button"
            disabled={hasActivePhoneCall}
            onClick={() => {
              soundFX.playUiClick();
              onTriggerPhone();
            }}
            className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[#311B29] hover:bg-[#422638] disabled:opacity-40 text-[#FDE68A] font-display font-bold text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <PhoneCall className="w-3.5 h-3.5" />
            <span>Phone Call</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              onBusAll();
            }}
            className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[#311B29] hover:bg-[#422638] text-[#FDE68A] font-display font-bold text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Eraser className="w-3.5 h-3.5" />
            <span>Bus Dirty</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              onPopulateDemoGuests();
            }}
            className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[#163644] hover:bg-[#1E495C] text-[#BAE6FD] font-display font-bold text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Fill Tables</span>
          </button>

          {is3D && (
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onToggleForceStylizedTables();
              }}
              className={`min-h-[32px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                forceStylizedTables
                  ? 'bg-[#D946EF] text-white'
                  : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Stylist Candles</span>
            </button>
          )}

          {is2DDiorama && (
            <>
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onToggleBlackoutBg();
                }}
                className={`min-h-[32px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  blackoutBg
                    ? 'bg-[#FFFDF7] text-[#1E1118]'
                    : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                }`}
              >
                <Contrast className="w-3.5 h-3.5" />
                <span>Black BG</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onClickUploadBg();
                }}
                className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[#311B29] hover:bg-[#422638] text-[#FDE68A] font-display font-bold text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>BG Image</span>
              </button>
              {customBgUrl && (
                <button
                  type="button"
                  onClick={onClearCustomBg}
                  className="min-h-[32px] px-2 py-1 rounded-lg bg-[#4E1E2A] text-[#FDA4AF] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  <span>Clear</span>
                </button>
              )}
              <button
                type="button"
                onClick={onEnterAiScreenshot}
                className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[#0E2A33] hover:bg-[#133A46] text-[#22D3EE] font-display font-bold text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>AI Capture</span>
              </button>
            </>
          )}
        </div>
      )}

      {/* Primary Single-Row Compact Sandbox Dock */}
      <div className="pointer-events-auto max-w-[96vw] px-2.5 py-1.5 rounded-2xl bg-[#1E1118]/94 border border-[#5E3E4D] shadow-2xl flex items-center gap-1.5 overflow-x-auto bistro-scroll-none text-[#FFFDF7]">
        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            onTogglePause();
          }}
          className={`min-h-[34px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
            isPaused
              ? 'bg-[#2E856E] text-white'
              : 'bg-[#311B29] text-[#FDE68A] hover:bg-[#422638]'
          }`}
        >
          {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          <span>{isPaused ? 'Resume' : 'Pause'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            onToggleSimSpeed();
          }}
          className={`min-h-[34px] px-2.5 py-1 rounded-lg font-mono font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
            simSpeed === 2
              ? 'bg-[#F59E0B] text-[#1E1118]'
              : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
          }`}
        >
          <FastForward className="w-3.5 h-3.5" />
          <span>{simSpeed}x</span>
        </button>

        <button
          type="button"
          onClick={() => onSpawnGuest(1)}
          className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#2E856E] hover:bg-[#369B80] text-white font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>+Guest</span>
        </button>

        <button
          type="button"
          onClick={onFastCook}
          className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#311B29] hover:bg-[#422638] text-[#FDE68A] font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap"
        >
          <Flame className="w-3.5 h-3.5 text-[#FB923C]" />
          <span>Cook</span>
        </button>

        <button
          type="button"
          onClick={onToggleOutage}
          className={`min-h-[34px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
            electricityOutage
              ? 'bg-[#DC2626] text-white'
              : 'bg-[#311B29] hover:bg-[#422638] text-[#D7C4AB]'
          }`}
        >
          <Zap className="w-3.5 h-3.5 text-[#FACC15]" />
          <span>Outage</span>
        </button>

        <div className="w-px h-5 bg-[#5E3E4D] mx-0.5 shrink-0" />

        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            onToggleInfPatience();
          }}
          className={`min-h-[34px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
            infPatience
              ? 'bg-[#2E856E] text-white'
              : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
          }`}
        >
          <Heart className="w-3.5 h-3.5" />
          <span>Inf Hearts</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            onToggleAutoFillOrders();
          }}
          className={`min-h-[34px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
            autoFillOrders
              ? 'bg-[#38BDF8] text-[#0F172A]'
              : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
          }`}
        >
          <Wand2 className="w-3.5 h-3.5" />
          <span>Auto-Order</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            onToggleShowAllStations();
          }}
          className={`min-h-[34px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
            showAllStations
              ? 'bg-[#A855F7] text-white'
              : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>All Stations</span>
        </button>

        {is3D && (
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              onTogglePeopleMode();
            }}
            className={`min-h-[34px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
              peopleMode === '3D'
                ? 'bg-[#22D3EE] text-[#0F172A]'
                : 'bg-[#311B29] text-[#FDE68A] hover:bg-[#422638]'
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            <span>Sprites: {peopleMode}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            onResetPlaytest();
          }}
          className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#311B29] hover:bg-[#422638] text-[#FDE68A] font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            setMoreOpen((v) => !v);
          }}
          className={`min-h-[34px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
            moreOpen
              ? 'bg-[#F7BA55] text-[#2A1824]'
              : 'bg-[#311B29] hover:bg-[#422638] text-[#D7C4AB]'
          }`}
        >
          <MoreHorizontal className="w-3.5 h-3.5" />
          <span>More</span>
        </button>
      </div>
    </footer>
  );
};
