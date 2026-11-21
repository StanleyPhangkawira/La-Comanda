import React from 'react';
import {
  Box,
  Camera,
  ChevronLeft,
  ChevronRight,
  Compass,
  Contrast,
  Eraser,
  Expand,
  FastForward,
  Flame,
  Frame,
  Heart,
  ImagePlus,
  LayoutGrid,
  Monitor,
  Navigation,
  PhoneCall,
  Play,
  RotateCcw,
  Smartphone,
  Sparkles,
  UserPlus,
  Users,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import { WORLDS } from '../../../data/curriculum';
import { EXPERIMENTAL_2D_THEMES } from '../diorama2dThemes';
import { DioramaRoomSize } from '../dioramaPerspective';
import { soundFX } from '../../../utils/sound';
import {
  ALL_DIORAMA_THEMES,
  CameraMode,
  FrameGuideMode,
  UPGRADE_STAGES,
  ViewerMode,
} from './dioramaViewerFixtures';

interface DioramaViewerBottomDockProps {
  viewerMode: ViewerMode;
  themeIdx: number;
  onSelectThemeIdx: (updater: number | ((idx: number) => number)) => void;
  stageInWorld: number;
  onSelectStageInWorld: (stage: number) => void;
  roomSize: DioramaRoomSize;
  onToggleRoomSize: () => void;
  tablePerspective: boolean;
  onToggleTablePerspective: () => void;
  blackoutBg: boolean;
  onToggleBlackoutBg: () => void;
  customBgUrl: string | null;
  onClickUploadBg: () => void;
  onClearCustomBg: () => void;
  // Playtest controls
  infPatience: boolean;
  onToggleInfPatience: () => void;
  autoFillOrders: boolean;
  onToggleAutoFillOrders: () => void;
  simSpeed: 1 | 2;
  onToggleSimSpeed: () => void;
  hasActivePhoneCall: boolean;
  electricityOutage: boolean;
  onSpawnGuest: (count: number) => void;
  onFastCook: () => void;
  onTriggerPhone: () => void;
  onToggleOutage: () => void;
  onBusAll: () => void;
  onResetPlaytest: () => void;
  onOpenTableEditor: () => void;
  onEnterAiScreenshot: () => void;
  // Inspect controls
  cameraMode: CameraMode;
  onToggleCameraMode: () => void;
  autoPatrol: boolean;
  onToggleAutoPatrol: () => void;
  exteriorBorder: boolean;
  onToggleExteriorBorder: () => void;
  stylistDecorated: boolean;
  onToggleStylistDecorated: () => void;
  showDemoGuests: boolean;
  onToggleShowDemoGuests: () => void;
  showAllStations: boolean;
  onToggleShowAllStations: () => void;
  animateMotion: boolean;
  onToggleAnimateMotion: () => void;
  frameGuide: FrameGuideMode;
  onToggleFrameGuide: (target: 'DESKTOP' | 'MOBILE') => void;
}

export const DioramaViewerBottomDock: React.FC<DioramaViewerBottomDockProps> = ({
  viewerMode,
  themeIdx,
  onSelectThemeIdx,
  stageInWorld,
  onSelectStageInWorld,
  roomSize,
  onToggleRoomSize,
  tablePerspective,
  onToggleTablePerspective,
  blackoutBg,
  onToggleBlackoutBg,
  customBgUrl,
  onClickUploadBg,
  onClearCustomBg,
  infPatience,
  onToggleInfPatience,
  autoFillOrders,
  onToggleAutoFillOrders,
  simSpeed,
  onToggleSimSpeed,
  hasActivePhoneCall,
  electricityOutage,
  onSpawnGuest,
  onFastCook,
  onTriggerPhone,
  onToggleOutage,
  onBusAll,
  onResetPlaytest,
  onOpenTableEditor,
  onEnterAiScreenshot,
  cameraMode,
  onToggleCameraMode,
  autoPatrol,
  onToggleAutoPatrol,
  exteriorBorder,
  onToggleExteriorBorder,
  stylistDecorated,
  onToggleStylistDecorated,
  showDemoGuests,
  onToggleShowDemoGuests,
  showAllStations,
  onToggleShowAllStations,
  animateMotion,
  onToggleAnimateMotion,
  frameGuide,
  onToggleFrameGuide,
}) => {
  return (
    <footer className="fixed bottom-2.5 left-2.5 right-2.5 z-30 flex justify-center pointer-events-none">
      <div className="pointer-events-auto max-w-[1140px] w-full rounded-2xl bg-[#1E1118]/88 backdrop-blur-md border border-[#5E3E4D] shadow-2xl p-2 sm:p-2.5 space-y-1.5 text-[#FFFDF7]">
        {/* World W1-W12 + 5 Bonus Theme Picker */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              onSelectThemeIdx((idx) =>
                idx <= 0 ? ALL_DIORAMA_THEMES.length - 1 : idx - 1
              );
            }}
            aria-label="Previous theme"
            className="min-w-[44px] min-h-[44px] sm:min-w-[34px] sm:min-h-[34px] rounded-lg bg-[#3A2232] hover:bg-[#4B2C40] text-[#FDE68A] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex-1 flex items-center gap-1 overflow-x-auto bistro-scroll-none py-0.5">
            {WORLDS.map((w, idx) => {
              const t = ALL_DIORAMA_THEMES[idx];
              const active = idx === themeIdx;
              return (
                <button
                  key={`w-${w.worldNumber}`}
                  type="button"
                  onClick={() => {
                    soundFX.playUiNode();
                    onSelectThemeIdx(idx);
                  }}
                  className={`min-h-[36px] px-2.5 py-1 rounded-lg font-mono font-bold text-xs shrink-0 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#F7BA55] text-[#2A1824] shadow-[0_2px_0_#9A571A]'
                      : 'bg-[#311B29] text-[#E8D8C0] hover:bg-[#422638]'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-black/25 shrink-0"
                    style={{ backgroundColor: t.worldTheme.floorBase }}
                  />
                  <span>W{w.worldNumber}</span>
                </button>
              );
            })}

            <div className="w-px h-5 bg-[#5E3E4D] mx-1 shrink-0" />

            {EXPERIMENTAL_2D_THEMES.map((exp, expIdx) => {
              const targetIdx = WORLDS.length + expIdx;
              const active = targetIdx === themeIdx;
              return (
                <button
                  key={exp.id}
                  type="button"
                  onClick={() => {
                    soundFX.playUiNode();
                    onSelectThemeIdx(targetIdx);
                  }}
                  className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-xs shrink-0 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#38BDF8] text-[#0F172A] shadow-[0_2px_0_#0284C7]'
                      : 'bg-[#2B1933] text-[#E0F2FE] hover:bg-[#3F254A]'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-black/25 shrink-0"
                    style={{ backgroundColor: exp.worldTheme.floorBase }}
                  />
                  <span>{exp.name}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              onSelectThemeIdx((idx) =>
                idx >= ALL_DIORAMA_THEMES.length - 1 ? 0 : idx + 1
              );
            }}
            aria-label="Next theme"
            className="min-w-[44px] min-h-[44px] sm:min-w-[34px] sm:min-h-[34px] rounded-lg bg-[#3A2232] hover:bg-[#4B2C40] text-[#FDE68A] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Upgrade Stage Selector (x1–x10) */}
        <div className="flex items-center gap-1 overflow-x-auto bistro-scroll-none py-0.5">
          {UPGRADE_STAGES.map((st) => (
            <button
              key={st.id}
              type="button"
              title={st.desc}
              onClick={() => {
                soundFX.playUiClick();
                onSelectStageInWorld(st.id);
              }}
              className={`min-h-[32px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 transition-all cursor-pointer whitespace-nowrap ${
                stageInWorld === st.id
                  ? 'bg-[#2E856E] text-white shadow-[0_2px_0_#1D5B4A]'
                  : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>

        {/* PLAYTEST DEBUG ACTION ROW vs INSPECT CAMERA/SCENE ROW */}
        {viewerMode === 'PLAYTEST' ? (
          <div className="flex items-center gap-1.5 overflow-x-auto bistro-scroll-none py-0.5">
            <button
              type="button"
              onClick={() => onSpawnGuest(1)}
              className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#2E856E] hover:bg-[#369B80] text-white font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>+Guest</span>
            </button>

            <button
              type="button"
              onClick={() => onSpawnGuest(3)}
              className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Rush +3</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onToggleInfPatience();
              }}
              className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                infPatience
                  ? 'bg-[#EC4899] text-white'
                  : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
              }`}
            >
              <Heart className="w-3.5 h-3.5" />
              <span>{infPatience ? '∞ Patience: ON' : '∞ Patience'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onToggleAutoFillOrders();
              }}
              className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                autoFillOrders
                  ? 'bg-[#A855F7] text-white'
                  : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>{autoFillOrders ? 'Auto-Fill: ON' : 'Auto-Fill'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onToggleSimSpeed();
              }}
              className={`min-h-[36px] px-2.5 py-1 rounded-lg font-mono font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                simSpeed === 2
                  ? 'bg-[#F59E0B] text-[#2A1824]'
                  : 'bg-[#311B29] text-[#E8D8C0] hover:bg-[#422638]'
              }`}
            >
              {simSpeed === 2 ? (
                <FastForward className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              <span>{simSpeed}x</span>
            </button>

            <button
              type="button"
              onClick={onFastCook}
              className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Fast Cook</span>
            </button>

            <button
              type="button"
              onClick={onTriggerPhone}
              className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                hasActivePhoneCall
                  ? 'bg-[#38BDF8] text-[#0F172A]'
                  : 'bg-[#311B29] text-[#E8D8C0] hover:bg-[#422638]'
              }`}
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>{hasActivePhoneCall ? 'Call Active' : 'Phone'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleOutage}
              className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                electricityOutage
                  ? 'bg-[#EF4444] text-white'
                  : 'bg-[#311B29] text-[#E8D8C0] hover:bg-[#422638]'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{electricityOutage ? 'Fix Power' : 'Outage'}</span>
            </button>

            <button
              type="button"
              onClick={onBusAll}
              className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#311B29] hover:bg-[#422638] text-[#BAE6FD] font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>Bus All</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onResetPlaytest();
              }}
              className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#311B29] hover:bg-[#422638] text-[#FDE68A] font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>

            <div className="w-px h-5 bg-[#5E3E4D] mx-0.5 shrink-0" />

            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onToggleRoomSize();
              }}
              className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                roomSize === 'EXPANDED'
                  ? 'bg-[#F59E0B] text-[#2A1824]'
                  : 'bg-[#311B29] text-[#E8D8C0] hover:bg-[#422638]'
              }`}
            >
              <Expand className="w-3.5 h-3.5" />
              <span>{roomSize === 'EXPANDED' ? 'Expanded 9' : 'Std 6'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onToggleTablePerspective();
              }}
              className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                tablePerspective
                  ? 'bg-[#2E856E] text-white'
                  : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>Table 3D</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onToggleBlackoutBg();
              }}
              className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                blackoutBg && !customBgUrl
                  ? 'bg-[#09090B] text-[#FDE047] ring-1 ring-[#FDE047]/70'
                  : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
              }`}
            >
              <Contrast className="w-3 h-3" />
              <span>Black BG</span>
            </button>

            <button
              type="button"
              onClick={onOpenTableEditor}
              title="Resize room and drag tables, stations, waiting line, or chef area anywhere"
              className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#382616] hover:bg-[#4A321D] text-[#FDE68A] ring-1 ring-[#F7BA55]/60 font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <LayoutGrid className="w-3.5 h-3.5 text-[#F7BA55]" />
              <span>Room Editor</span>
            </button>

            <button
              type="button"
              onClick={onEnterAiScreenshot}
              title="Max zoomout on black background with Floor, Customer Line & Chef Area guides"
              className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#0E2A33] hover:bg-[#133A46] text-[#22D3EE] ring-1 ring-[#22D3EE]/60 font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>AI Screenshot</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onClickUploadBg();
              }}
              className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                customBgUrl
                  ? 'bg-[#38BDF8] text-[#0F172A]'
                  : 'bg-[#311B29] text-[#E8D8C0] hover:bg-[#422638]'
              }`}
            >
              <ImagePlus className="w-3.5 h-3.5" />
              <span>{customBgUrl ? 'Change BG' : 'Upload BG'}</span>
            </button>

            {customBgUrl && (
              <button
                type="button"
                onClick={onClearCustomBg}
                aria-label="Clear custom background"
                className="min-h-[36px] px-2 py-1 rounded-lg bg-[#7F1D1D] hover:bg-[#991B1B] text-white font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5" />
                <span>Clear BG</span>
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 overflow-x-auto bistro-scroll-none w-full md:w-auto pb-0.5 md:pb-0">
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onToggleCameraMode();
                }}
                className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  cameraMode === 'FOLLOW'
                    ? 'bg-[#38BDF8] text-[#0F172A]'
                    : 'bg-[#311B29] text-[#FDE68A] hover:bg-[#422638]'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>{cameraMode === 'FOLLOW' ? 'Cam: Follow' : 'Cam: Overview'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onToggleRoomSize();
                }}
                className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  roomSize === 'EXPANDED'
                    ? 'bg-[#F59E0B] text-[#2A1824]'
                    : 'bg-[#311B29] text-[#E8D8C0] hover:bg-[#422638]'
                }`}
              >
                <Expand className="w-3.5 h-3.5" />
                <span>{roomSize === 'EXPANDED' ? 'Room: Expanded 9' : 'Room: Std 6'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onToggleAutoPatrol();
                }}
                className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  autoPatrol
                    ? 'bg-[#2E856E] text-white'
                    : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                }`}
              >
                <Navigation className="w-3 h-3" />
                <span>{autoPatrol ? 'Patrol On' : 'Tap Walk'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onToggleTablePerspective();
                }}
                className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  tablePerspective
                    ? 'bg-[#2E856E] text-white'
                    : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                }`}
              >
                <Box className="w-3 h-3" />
                <span>Table 3D</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onToggleBlackoutBg();
                }}
                className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  blackoutBg && !customBgUrl
                    ? 'bg-[#09090B] text-[#FDE047] ring-1 ring-[#FDE047]/70'
                    : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                }`}
              >
                <Contrast className="w-3 h-3" />
                <span>Black BG</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onClickUploadBg();
                }}
                className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  customBgUrl
                    ? 'bg-[#38BDF8] text-[#0F172A]'
                    : 'bg-[#311B29] text-[#E8D8C0] hover:bg-[#422638]'
                }`}
              >
                <ImagePlus className="w-3 h-3" />
                <span>{customBgUrl ? 'Change BG' : 'Upload BG'}</span>
              </button>

              {customBgUrl && (
                <button
                  type="button"
                  onClick={onClearCustomBg}
                  aria-label="Clear custom background"
                  className="min-h-[36px] px-2 py-1 rounded-lg bg-[#7F1D1D] hover:bg-[#991B1B] text-white font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <X className="w-3 h-3" />
                  <span>Clear BG</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onToggleExteriorBorder();
                }}
                className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  exteriorBorder
                    ? 'bg-[#2E856E] text-white'
                    : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                }`}
              >
                <Frame className="w-3 h-3" />
                <span>Ext. Props</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onToggleStylistDecorated();
                }}
                className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  stylistDecorated
                    ? 'bg-[#D946EF] text-white'
                    : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                }`}
              >
                <Sparkles className="w-3 h-3" />
                <span>Stylist</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onToggleShowDemoGuests();
                }}
                className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  showDemoGuests
                    ? 'bg-[#38BDF8] text-[#0F172A]'
                    : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                }`}
              >
                <Users className="w-3 h-3" />
                <span>Guests</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onToggleShowAllStations();
                }}
                className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 cursor-pointer whitespace-nowrap ${
                  showAllStations
                    ? 'bg-[#F7BA55] text-[#2A1824]'
                    : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                }`}
              >
                Stations
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onToggleAnimateMotion();
                }}
                className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  animateMotion
                    ? 'bg-[#A855F7] text-white'
                    : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                }`}
              >
                <Sparkles className="w-3 h-3" />
                <span>Motion</span>
              </button>
            </div>

            <div className="hidden md:flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onToggleFrameGuide('DESKTOP');
                }}
                className={`min-h-[34px] px-2 py-1 rounded-lg font-mono font-bold text-[11px] flex items-center gap-1 cursor-pointer ${
                  frameGuide === 'DESKTOP'
                    ? 'bg-[#FDE047] text-[#2A1824]'
                    : 'bg-[#311B29] text-[#D7C4AB]'
                }`}
              >
                <Monitor className="w-3 h-3" />
                <span>16:9</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onToggleFrameGuide('MOBILE');
                }}
                className={`min-h-[34px] px-2 py-1 rounded-lg font-mono font-bold text-[11px] flex items-center gap-1 cursor-pointer ${
                  frameGuide === 'MOBILE'
                    ? 'bg-[#FDE047] text-[#2A1824]'
                    : 'bg-[#311B29] text-[#D7C4AB]'
                }`}
              >
                <Smartphone className="w-3 h-3" />
                <span>9:16</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </footer>
  );
};
