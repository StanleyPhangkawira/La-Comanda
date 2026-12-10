import React from 'react';
import { soundFX } from '../utils/sound';

interface PlaytestShiftToolbarProps {
  playtestBarOpen: boolean;
  onToggleBarOpen: () => void;
  playtestInfPatience: boolean;
  onToggleInfPatience: () => void;
  playtestAutoFill: boolean;
  onToggleAutoFill: () => void;
  playtestSpeed: 1 | 2;
  onToggleSpeed: () => void;
  playtestAllUpgrades?: boolean;
  onToggleAllUpgrades?: () => void;
  electricityOutage: boolean;
  onSpawnGuest: () => void;
  onFastCook: () => void;
  onBusAll: () => void;
  onToggleOutage: () => void;
  onWinShift: () => void;
}

export const PlaytestShiftToolbar: React.FC<PlaytestShiftToolbarProps> = ({
  playtestBarOpen,
  onToggleBarOpen,
  playtestInfPatience,
  onToggleInfPatience,
  playtestAutoFill,
  onToggleAutoFill,
  playtestSpeed,
  onToggleSpeed,
  playtestAllUpgrades = false,
  onToggleAllUpgrades,
  electricityOutage,
  onSpawnGuest,
  onFastCook,
  onBusAll,
  onToggleOutage,
  onWinShift,
}) => {
  return (
    <div className="fixed bottom-2.5 left-2.5 z-40 flex items-center gap-1.5 max-w-[calc(100vw-20px)]">
      <button
        type="button"
        onClick={() => {
          soundFX.playUiClick();
          onToggleBarOpen();
        }}
        className="min-h-[36px] px-2.5 rounded-xl bg-[#1E1118]/95 text-[#FDE68A] border border-[#5E3E4D] font-mono font-bold text-[11px] shadow-lg cursor-pointer whitespace-nowrap"
      >
        {playtestBarOpen ? 'Playtest ▾' : 'Playtest ▸'}
      </button>

      {playtestBarOpen && (
        <div className="flex items-center gap-1 overflow-x-auto bistro-scroll-none px-2 py-1 rounded-xl bg-[#1E1118]/95 border border-[#5E3E4D] shadow-xl">
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              onToggleInfPatience();
            }}
            className={`min-h-[30px] px-2 rounded-lg font-mono font-bold text-[11px] whitespace-nowrap cursor-pointer ${
              playtestInfPatience ? 'bg-[#2E856E] text-white' : 'bg-[#311B29] text-[#D7C4AB]'
            }`}
          >
            ∞ Patience
          </button>
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              onToggleAutoFill();
            }}
            className={`min-h-[30px] px-2 rounded-lg font-mono font-bold text-[11px] whitespace-nowrap cursor-pointer ${
              playtestAutoFill ? 'bg-[#2E856E] text-white' : 'bg-[#311B29] text-[#D7C4AB]'
            }`}
          >
            Auto-Fill
          </button>
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              onToggleSpeed();
            }}
            className={`min-h-[30px] px-2 rounded-lg font-mono font-bold text-[11px] whitespace-nowrap cursor-pointer ${
              playtestSpeed === 2 ? 'bg-[#F59E0B] text-[#2A1824]' : 'bg-[#311B29] text-[#D7C4AB]'
            }`}
          >
            {playtestSpeed}x
          </button>
          {onToggleAllUpgrades && (
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onToggleAllUpgrades();
              }}
              className={`min-h-[30px] px-2 rounded-lg font-mono font-bold text-[11px] whitespace-nowrap cursor-pointer ${
                playtestAllUpgrades ? 'bg-[#2E856E] text-white' : 'bg-[#311B29] text-[#D7C4AB]'
              }`}
            >
              Upgrades
            </button>
          )}
          <button
            type="button"
            onClick={onSpawnGuest}
            className="min-h-[30px] px-2 rounded-lg bg-[#38BDF8] text-[#0F172A] font-display font-bold text-[11px] whitespace-nowrap cursor-pointer"
          >
            +Guest
          </button>
          <button
            type="button"
            onClick={onFastCook}
            className="min-h-[30px] px-2 rounded-lg bg-[#311B29] hover:bg-[#422638] text-[#FDE68A] font-display font-bold text-[11px] whitespace-nowrap cursor-pointer"
          >
            Fast Cook
          </button>
          <button
            type="button"
            onClick={onBusAll}
            className="min-h-[30px] px-2 rounded-lg bg-[#311B29] hover:bg-[#422638] text-[#BCECE3] font-display font-bold text-[11px] whitespace-nowrap cursor-pointer"
          >
            Bus All
          </button>
          <button
            type="button"
            onClick={onToggleOutage}
            className="min-h-[30px] px-2 rounded-lg bg-[#311B29] hover:bg-[#422638] text-[#FDBA74] font-display font-bold text-[11px] whitespace-nowrap cursor-pointer"
          >
            {electricityOutage ? 'Fix Power' : 'Outage'}
          </button>
          <button
            type="button"
            onClick={onWinShift}
            className="min-h-[30px] px-2 rounded-lg bg-[#F7BA55] text-[#2A1824] font-display font-bold text-[11px] whitespace-nowrap cursor-pointer"
          >
            Win Shift
          </button>
        </div>
      )}
    </div>
  );
};
