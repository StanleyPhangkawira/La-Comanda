import React from 'react';
import {
  Box,
  Camera,
  Compass,
  Contrast,
  Eraser,
  Expand,
  Eye,
  FastForward,
  Flame,
  Frame,
  Heart,
  ImagePlus,
  LayoutGrid,
  Lock,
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
import { DioramaRoomSize } from '../dioramaPerspective';
import { soundFX } from '../../../utils/sound';
import {
  CameraMode,
  FrameGuideMode,
  StudioRenderer,
  UPGRADE_STAGES,
  ViewerMode,
} from './dioramaViewerFixtures';
import { PlaytestWorldPickerRow } from './PlaytestWorldPickerRow';

interface PlaytestStudioBottomDockProps {
  renderer: StudioRenderer;
  viewerMode: ViewerMode;
  themeIdx: number;
  onSelectThemeIdx: (updater: number | ((idx: number) => number)) => void;
  stageInWorld: number;
  onSelectStageInWorld: (stage: number) => void;
  // Shared station & visual toggles
  showAllStations: boolean;
  onToggleShowAllStations: () => void;
  // 3D Diorama specific controls
  allowOrbitInspect: boolean;
  onToggleAllowOrbitInspect: () => void;
  onReset3DCamera: () => void;
  peopleMode: '2D' | '3D';
  onTogglePeopleMode: () => void;
  forceStylizedTables: boolean;
  onToggleForceStylizedTables: () => void;
  // 2D Diorama specific controls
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
  animateMotion: boolean;
  onToggleAnimateMotion: () => void;
  frameGuide: FrameGuideMode;
  onToggleFrameGuide: (target: 'DESKTOP' | 'MOBILE') => void;
}

export const PlaytestStudioBottomDock: React.FC<PlaytestStudioBottomDockProps> = ({
  renderer,
  viewerMode,
  themeIdx,
  onSelectThemeIdx,
  stageInWorld,
  onSelectStageInWorld,
  showAllStations,
  onToggleShowAllStations,
  allowOrbitInspect,
  onToggleAllowOrbitInspect,
  onReset3DCamera,
  peopleMode,
  onTogglePeopleMode,
  forceStylizedTables,
  onToggleForceStylizedTables,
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
  animateMotion,
  onToggleAnimateMotion,
  frameGuide,
  onToggleFrameGuide,
}) => {
  const is3D = renderer === 'THREE_D';
  const is2DDiorama = renderer === 'DIORAMA_2D';

  return (
    <footer className="fixed bottom-2.5 left-2.5 right-2.5 z-30 flex justify-center pointer-events-none">
      <div className="pointer-events-auto max-w-[1180px] w-full rounded-2xl bg-[#1E1118]/94 border border-[#5E3E4D] shadow-2xl p-2 sm:p-2.5 space-y-1.5 text-[#FFFDF7]">
        {/* Row 1: World W1–W12 + 5 3D-Only Experimental PBR Worlds */}
        <PlaytestWorldPickerRow
          renderer={renderer}
          themeIdx={themeIdx}
          onSelectThemeIdx={onSelectThemeIdx}
        />

        {/* Row 2: Upgrade Stage Selector (x1–x10) + Contextual Renderer Controls */}
        <div className="flex items-center gap-1.5 overflow-x-auto bistro-scroll-none py-0.5">
          {UPGRADE_STAGES.map((st) => (
            <button
              key={st.id}
              type="button"
              title={st.desc}
              onClick={() => {
                soundFX.playUiClick();
                onSelectStageInWorld(st.id);
              }}
              className={`min-h-[32px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 transition-colors cursor-pointer whitespace-nowrap ${
                stageInWorld === st.id
                  ? 'bg-[#2E856E] text-white shadow-[0_2px_0_#1D5B4A]'
                  : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
              }`}
            >
              {st.label}
            </button>
          ))}

          <div className="w-px h-5 bg-[#5E3E4D] mx-0.5 shrink-0" />

          {/* Shared All Stations vs Level Progression Toggle */}
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              onToggleShowAllStations();
            }}
            title="Show all counter stations or follow shift-level unlock progression"
            className={`min-h-[32px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
              showAllStations
                ? 'bg-[#F7BA55] text-[#2A1824]'
                : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>{showAllStations ? 'Stations: All' : 'Stations: Shift'}</span>
          </button>

          {/* Shared Std 6 vs Expanded 9 Room Toggle (3D Diorama & 2D Diorama) */}
          {(is3D || is2DDiorama) && (
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onToggleRoomSize();
              }}
              title="Toggle Standard 6-table room or Expanded 9-table dining room"
              className={`min-h-[32px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                roomSize === 'EXPANDED'
                  ? 'bg-[#F59E0B] text-[#2A1824]'
                  : 'bg-[#311B29] text-[#E8D8C0] hover:bg-[#422638]'
              }`}
            >
              <Expand className="w-3.5 h-3.5" />
              <span>{roomSize === 'EXPANDED' ? 'Expanded 9' : 'Std 6'}</span>
            </button>
          )}

          {/* 3D Diorama Contextual Controls */}
          {is3D && (
            <>
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onToggleAllowOrbitInspect();
                }}
                className={`min-h-[32px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                  allowOrbitInspect
                    ? 'bg-[#38BDF8] text-[#0F172A]'
                    : 'bg-[#311B29] text-[#E8D8C0] hover:bg-[#422638]'
                }`}
              >
                {allowOrbitInspect ? <Eye className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                <span>{allowOrbitInspect ? 'Cam: Orbit' : 'Cam: 1:1'}</span>
              </button>

              {allowOrbitInspect && (
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    onReset3DCamera();
                  }}
                  title="Reset 3D orbit camera"
                  className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[#311B29] hover:bg-[#422638] text-[#FDE68A] font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Cam</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onTogglePeopleMode();
                }}
                className={`min-h-[32px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                  peopleMode === '3D'
                    ? 'bg-[#EC4899] text-white'
                    : 'bg-[#311B29] text-[#E8D8C0] hover:bg-[#422638]'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>People: {peopleMode}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onToggleForceStylizedTables();
                }}
                className={`min-h-[32px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                  forceStylizedTables
                    ? 'bg-[#FACC15] text-[#2A1824]'
                    : 'bg-[#311B29] text-[#E8D8C0] hover:bg-[#422638]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{forceStylizedTables ? 'Stylized: On' : 'Stylized'}</span>
              </button>
            </>
          )}

          {/* 2D Diorama Contextual Controls */}
          {is2DDiorama && (
            <>

              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onToggleTablePerspective();
                }}
                className={`min-h-[32px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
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
                className={`min-h-[32px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                  blackoutBg && !customBgUrl
                    ? 'bg-[#09090B] text-[#FDE047] ring-1 ring-[#FDE047]/70'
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
                className={`min-h-[32px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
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
                  className="min-h-[32px] px-2 py-1 rounded-lg bg-[#7F1D1D] hover:bg-[#991B1B] text-white font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Clear BG</span>
                </button>
              )}
            </>
          )}
        </div>

        {/* Row 3: Mode Action Strip (Playtest Simulation Controls vs Inspect Showcase Controls) */}
        {viewerMode === 'PLAYTEST' ? (
          <div className="flex items-center gap-1.5 overflow-x-auto bistro-scroll-none py-0.5">
            <button
              type="button"
              onClick={() => onSpawnGuest(1)}
              className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#2E856E] hover:bg-[#369B80] text-white font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>+Guest</span>
            </button>

            <button
              type="button"
              onClick={() => onSpawnGuest(3)}
              className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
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
              className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                infPatience
                  ? 'bg-[#EC4899] text-white'
                  : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
              }`}
            >
              <Heart className="w-3.5 h-3.5" />
              <span>{infPatience ? '∞ Patience: On' : '∞ Patience'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onToggleAutoFillOrders();
              }}
              className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                autoFillOrders
                  ? 'bg-[#A855F7] text-white'
                  : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>{autoFillOrders ? 'Auto-Fill: On' : 'Auto-Fill'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                onToggleSimSpeed();
              }}
              className={`min-h-[36px] px-2.5 py-1 rounded-lg font-mono font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap tabular-nums transition-colors ${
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
              className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Fast Cook</span>
            </button>

            <button
              type="button"
              onClick={onTriggerPhone}
              className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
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
              className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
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
              className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#311B29] hover:bg-[#422638] text-[#BAE6FD] font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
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
              className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#311B29] hover:bg-[#422638] text-[#FDE68A] font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>

            {(is3D || is2DDiorama) && (
              <>
                <div className="w-px h-5 bg-[#5E3E4D] mx-0.5 shrink-0" />
                <button
                  type="button"
                  onClick={onOpenTableEditor}
                  title="Customize room shape, lighting, elevations, props, tables & presets"
                  className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#382616] hover:bg-[#4A321D] text-[#FDE68A] ring-1 ring-[#F7BA55]/60 font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
                >
                  <LayoutGrid className="w-3.5 h-3.5 text-[#F7BA55]" />
                  <span>Room Editor</span>
                </button>
                {is2DDiorama && (
                  <button
                    type="button"
                    onClick={onEnterAiScreenshot}
                    title="Max zoomout on black background with Floor, Customer Line & Chef Area guides"
                    className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#0E2A33] hover:bg-[#133A46] text-[#22D3EE] ring-1 ring-[#22D3EE]/60 font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>AI Capture</span>
                  </button>
                )}
              </>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 overflow-x-auto bistro-scroll-none w-full md:w-auto pb-0.5 md:pb-0">
              {/* Universal Inspect Controls (All 3 Renderers) */}
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onToggleShowDemoGuests();
                }}
                className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                  showDemoGuests
                    ? 'bg-[#38BDF8] text-[#0F172A]'
                    : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>{showDemoGuests ? 'Guests: On' : 'Guests: Off'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  onToggleStylistDecorated();
                }}
                className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                  stylistDecorated
                    ? 'bg-[#D946EF] text-white'
                    : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{stylistDecorated ? 'Stylist: On' : 'Stylist'}</span>
              </button>

              {/* 2D Diorama Inspect-Specific Controls */}
              {is2DDiorama && (
                <>
                  <div className="w-px h-5 bg-[#5E3E4D] mx-0.5 shrink-0" />

                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      onToggleCameraMode();
                    }}
                    className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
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
                      onToggleAutoPatrol();
                    }}
                    className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                      autoPatrol
                        ? 'bg-[#2E856E] text-white'
                        : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                    }`}
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>{autoPatrol ? 'Patrol: On' : 'Tap Walk'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      onToggleExteriorBorder();
                    }}
                    className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                      exteriorBorder
                        ? 'bg-[#2E856E] text-white'
                        : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                    }`}
                  >
                    <Frame className="w-3.5 h-3.5" />
                    <span>Ext. Props</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      onToggleAnimateMotion();
                    }}
                    className={`min-h-[36px] px-2.5 py-1 rounded-lg font-display font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                      animateMotion
                        ? 'bg-[#A855F7] text-white'
                        : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Motion</span>
                  </button>
                </>
              )}
            </div>

            {is2DDiorama && (
              <div className="hidden md:flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    onToggleFrameGuide('DESKTOP');
                  }}
                  className={`min-h-[34px] px-2.5 py-1 rounded-lg font-mono font-bold text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                    frameGuide === 'DESKTOP'
                      ? 'bg-[#FDE047] text-[#2A1824]'
                      : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>16:9</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    onToggleFrameGuide('MOBILE');
                  }}
                  className={`min-h-[34px] px-2.5 py-1 rounded-lg font-mono font-bold text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                    frameGuide === 'MOBILE'
                      ? 'bg-[#FDE047] text-[#2A1824]'
                      : 'bg-[#311B29] text-[#D7C4AB] hover:bg-[#422638]'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>9:16</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </footer>
  );
};
