import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Compass,
  Eye,
  Grid,
  Layers,
  Lock,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
  Save,
  Sparkles,
  Sun,
} from 'lucide-react';
import { World1Hybrid3DFloor } from '../World1Hybrid3DFloor';
import {
  createInitialChef,
  createInitialPassSlots,
  createInitialServer,
} from '../../../engine/floorSimHelpers';
import { buildInitialTableSlots } from '../../../engine/tableProgression';
import { getShiftNumber } from '../../../data/curriculum/worldScale';
import {
  loadUserRoomLookPresets,
  NamedRoomLookPreset,
  RoomLookConfig,
  saveUserRoomLookPresets,
} from '../../../utils/roomLookConfig';
import {
  enterRoomLookLab,
  getLatestRendererPerfStats,
  getRoomLookConfig,
  getRoomLookLabVisibility,
  isRoomLookAppliedToGame,
  patchRoomLookConfig,
  patchRoomLookLabVisibility,
  RendererPerfStats,
  replaceRoomLookConfig,
  resetRoomLookConfig,
  setRoomLookAppliedToGame,
  subscribeRendererPerfStats,
  subscribeRoomLookConfig,
} from '../../../state/roomLookStore';
import { soundFX } from '../../../utils/sound';
import { LookLabPanels, LookLabTabId, RefCompareMode } from './LookLabPanels';
import { buildLookLabShowcaseCast } from './lookLabCastFixture';

const NOOP = () => {};

const TABS: ReadonlyArray<{ id: LookLabTabId; label: string; icon: React.ReactNode }> = [
  { id: 'light', label: 'Light', icon: <Sun className="w-3.5 h-3.5" /> },
  { id: 'floor', label: 'Floor', icon: <Grid className="w-3.5 h-3.5" /> },
  { id: 'walls', label: 'Walls', icon: <Layers className="w-3.5 h-3.5" /> },
  { id: 'glow', label: 'Glow', icon: <Sparkles className="w-3.5 h-3.5" /> },
  { id: 'view', label: 'View', icon: <Eye className="w-3.5 h-3.5" /> },
  { id: 'presets', label: 'Save', icon: <Save className="w-3.5 h-3.5" /> },
];

export const RoomLookLabView: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [config, setConfig] = useState<RoomLookConfig>(() => getRoomLookConfig());
  const [appliedToGame, setAppliedToGame] = useState<boolean>(() => isRoomLookAppliedToGame());
  const [labVis, setLabVis] = useState(() => getRoomLookLabVisibility());
  const [perf, setPerf] = useState<RendererPerfStats>(() => getLatestRendererPerfStats());

  const [tab, setTab] = useState<LookLabTabId>('light');
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [worldNumber, setWorldNumber] = useState<number>(1);
  const [allowOrbit, setAllowOrbit] = useState<boolean>(false);
  const [resetCamSignal, setResetCamSignal] = useState<number>(0);

  const [showTables, setShowTables] = useState<boolean>(true);
  const [showStations, setShowStations] = useState<boolean>(false);
  const [showActors, setShowActors] = useState<boolean>(true);
  const [castShowcase, setCastShowcase] = useState<boolean>(true);

  const [refImageUrl, setRefImageUrl] = useState<string | null>(null);
  const [refMode, setRefMode] = useState<RefCompareMode>('SPLIT');
  const [refSplitPct, setRefSplitPct] = useState<number>(50);
  const [refGhostAlpha, setRefGhostAlpha] = useState<number>(0.45);
  const [userPresets, setUserPresets] = useState<NamedRoomLookPreset[]>(() =>
    loadUserRoomLookPresets()
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const leaveLab = enterRoomLookLab();
    const unsubLook = subscribeRoomLookConfig(() => {
      setConfig(getRoomLookConfig());
      setAppliedToGame(isRoomLookAppliedToGame());
      setLabVis(getRoomLookLabVisibility());
    });
    const unsubPerf = subscribeRendererPerfStats(setPerf);
    return () => {
      unsubPerf();
      unsubLook();
      leaveLab();
    };
  }, []);

  useEffect(
    () => () => {
      if (refImageUrl) URL.revokeObjectURL(refImageUrl);
    },
    [refImageUrl]
  );

  const levelNumber = getShiftNumber(worldNumber, 1);
  const { demoSlots, demoWaitingQueue } = useMemo(() => {
    const base = showTables
      ? buildInitialTableSlots([2, 2, 2, 4, 2], {
          levelNumber,
          roomSize: 'STANDARD',
        })
      : [];
    if (showActors && castShowcase) {
      const cast = buildLookLabShowcaseCast(base);
      return { demoSlots: cast.slots, demoWaitingQueue: cast.waitingQueue };
    }
    return { demoSlots: base, demoWaitingQueue: [] };
  }, [showTables, showActors, castShowcase, levelNumber]);
  const demoServer = useMemo(() => {
    const s = createInitialServer();
    return {
      ...s,
      x: 760,
      y: 465,
      direction: 'down' as const,
      heldTrays: [
        {
          id: 'lab_tray_1',
          slotIndex: 99,
          tableNumber: 1,
          partyId: 'lab_t_demo',
          partyNumber: 10,
          dishName: 'Paella',
          colorId: 'GOLD' as const,
          archetype: 'REGULAR' as const,
          dishSeed: 1,
          remainingCookSec: 0,
          totalCookSec: 5,
          ready: true,
          pointsValue: 50,
          tipsValue: 10,
        },
      ],
    };
  }, []);
  const demoChef = useMemo(() => createInitialChef(), []);
  const demoPassSlots = useMemo(() => createInitialPassSlots(), []);

  const fpsColor =
    perf.fps >= 55 ? 'text-emerald-400' : perf.fps >= 35 ? 'text-amber-300' : 'text-rose-400';

  const handleSaveUserPreset = (name: string) => {
    const entry: NamedRoomLookPreset = {
      id: `user_${Date.now()}`,
      name,
      config: { ...config },
    };
    const next = [...userPresets, entry];
    setUserPresets(next);
    saveUserRoomLookPresets(next);
  };

  const handleDeleteUserPreset = (id: string) => {
    const next = userPresets.filter((p) => p.id !== id);
    setUserPresets(next);
    saveUserRoomLookPresets(next);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (refImageUrl) URL.revokeObjectURL(refImageUrl);
    const url = URL.createObjectURL(file);
    setRefImageUrl(url);
    if (refMode === 'OFF') setRefMode('SPLIT');
  };

  return (
    <div className="fixed inset-0 w-full h-[100dvh] bg-[#140B12] text-[#FFFDF7] flex overflow-hidden select-none">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* LEFT/CENTER: LIVE 3D ROOM VIEWPORT */}
      <div className="relative flex-1 min-w-0 h-full flex flex-col overflow-hidden">
        {refImageUrl && refMode === 'SIDE' && (
          <div className="h-[46%] w-full bg-black border-b border-[#4B3242] flex items-center justify-center overflow-hidden shrink-0">
            <img
              src={refImageUrl}
              alt="Reference"
              className="max-h-full max-w-full object-contain"
            />
          </div>
        )}

        <div className="relative flex-1 min-h-0 w-full overflow-hidden">
          <World1Hybrid3DFloor
            worldNumber={worldNumber}
            levelNumber={levelNumber}
            roomSize="STANDARD"
            stylizedPbrPrototype={true}
            allowOrbitInspect={allowOrbit}
            resetCameraSignal={resetCamSignal}
            showAllStations={showStations}
            stylistAvailable={showActors && castShowcase}
            hideActors={!showActors}
            slots={demoSlots}
            waitingQueue={demoWaitingQueue}
            selectedSlotIndex={null}
            selectedTrayId={null}
            isDrinkArmed={false}
            server={demoServer}
            chef={demoChef}
            passSlots={demoPassSlots}
            actionChain={{ type: null, count: 0, visibleSec: 0 }}
            onSelectReadyTray={NOOP}
            onToggleDrinkArmed={NOOP}
            onSeatPartyImmediate={NOOP}
            onClickTable={NOOP}
            onDragServeTray={NOOP}
            hasDrinkCooler={showStations}
            coolerReady={true}
            coolerCooldownProgress={1}
            onGiveDrink={NOOP}
            floatingPopups={[]}
            floorTapRing={null}
          />

          {/* Reference Image Split / Ghost Overlay */}
          {refImageUrl && refMode === 'SPLIT' && (
            <div
              className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
              style={{ clipPath: `inset(0 ${100 - refSplitPct}% 0 0)` }}
            >
              <img
                src={refImageUrl}
                alt="Reference Split"
                className="w-full h-full object-contain"
              />
            </div>
          )}
          {refImageUrl && refMode === 'SPLIT' && (
            <div
              className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-[#F7BA55] shadow-[0_0_10px_#F7BA55] z-20"
              style={{ left: `${refSplitPct}%` }}
            />
          )}
          {refImageUrl && refMode === 'GHOST' && (
            <div
              className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
              style={{ opacity: refGhostAlpha }}
            >
              <img
                src={refImageUrl}
                alt="Reference Ghost"
                className="w-full h-full object-contain"
              />
            </div>
          )}

          {/* TOP-LEFT BAR: BACK + LIVE PERF MONITOR + CAMERA */}
          <div className="absolute top-2.5 left-2.5 right-2.5 z-30 flex items-center justify-between gap-2 pointer-events-none">
            <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiBack();
                  onBack();
                }}
                className="h-9 px-3 rounded-xl bg-[#1A1019]/92 hover:bg-[#2A1927] border border-[#543749] text-[#FDE68A] font-display font-bold text-xs flex items-center gap-1.5 shadow-lg cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>

              {/* Live GPU Perf Telemetry Badge */}
              <div className="h-9 px-3 rounded-xl bg-[#160E15]/92 border border-[#4B3242] shadow-lg flex items-center gap-2.5 font-mono text-[11px] tabular-nums">
                <span className={`font-bold ${fpsColor}`}>{perf.fps} FPS</span>
                <span className="text-[#6E4D60]">·</span>
                <span className="text-[#EAD9C7]">{perf.frameMs.toFixed(1)}ms</span>
                <span className="text-[#6E4D60]">·</span>
                <span className="text-[#FDE68A]">{perf.drawCalls} calls</span>
                <span className="hidden sm:inline text-[#6E4D60]">·</span>
                <span className="hidden sm:inline text-[#C9B3A1]">
                  {(perf.triangles / 1000).toFixed(1)}k tri
                </span>
                <span className="hidden md:inline text-[#6E4D60]">·</span>
                <span className="hidden md:inline text-[#7DD3FC]">
                  {perf.activeLights}L · {perf.dpr}x{perf.bloomActive ? ' · Bloom' : ''}
                </span>
              </div>
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAllowOrbit((v) => !v)}
                className={`h-9 px-2.5 rounded-xl border font-display font-bold text-xs flex items-center gap-1.5 shadow-lg cursor-pointer ${
                  allowOrbit
                    ? 'bg-[#38BDF8] text-[#0F172A] border-[#7DD3FC]'
                    : 'bg-[#1A1019]/92 text-[#EAD9C7] border-[#543749] hover:bg-[#2A1927]'
                }`}
              >
                {allowOrbit ? <Compass className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5 text-[#F7BA55]" />}
                <span className="hidden sm:inline">{allowOrbit ? 'Orbit' : 'Locked'}</span>
              </button>
              {allowOrbit && (
                <button
                  type="button"
                  onClick={() => setResetCamSignal((n) => n + 1)}
                  className="h-9 px-2.5 rounded-xl bg-[#1A1019]/92 hover:bg-[#2A1927] border border-[#543749] text-[#FDE68A] shadow-lg cursor-pointer"
                  title="Reset camera"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setSidebarOpen((v) => !v)}
                className="h-9 px-2.5 rounded-xl bg-[#1A1019]/92 hover:bg-[#2A1927] border border-[#543749] text-[#FDE68A] shadow-lg cursor-pointer"
                title={sidebarOpen ? 'Hide editor panel' : 'Show editor panel'}
              >
                {sidebarOpen ? (
                  <PanelRightClose className="w-4 h-4" />
                ) : (
                  <PanelRightOpen className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT SIDEBAR: DEDICATED 3D LOOK LAB CONTROLS */}
      {sidebarOpen && (
        <aside className="w-[318px] max-w-[85vw] h-full bg-[#160E15]/96 border-l border-[#4B3242] flex flex-col shrink-0 z-40">
          {/* Header & Apply-to-Game Quick Actions */}
          <div className="p-2.5 border-b border-[#3D2636] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#F7BA55]" />
                <span className="font-display font-bold text-sm text-[#FFFDF7]">3D Look Lab</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setRoomLookAppliedToGame(!appliedToGame)}
                  className={`px-2 py-1 rounded-lg font-mono font-bold text-[10px] cursor-pointer transition-colors ${
                    appliedToGame
                      ? 'bg-[#39A086] text-white'
                      : 'bg-[#2E1C2B] text-[#C9B3A1] hover:bg-[#3C2538]'
                  }`}
                  title="Keep this look active in regular shifts"
                >
                  {appliedToGame ? 'Live in Game: ON' : 'Lab Only'}
                </button>
                <button
                  type="button"
                  onClick={() => resetRoomLookConfig()}
                  className="p-1.5 rounded-lg bg-[#2E1C2B] hover:bg-[#44283F] text-[#FDE68A] cursor-pointer"
                  title="Reset all sliders to default"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* 6 Visual Icon Tabs */}
            <div className="grid grid-cols-6 gap-1">
              {TABS.map((t) => {
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`py-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] font-display font-bold cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#F7BA55] text-[#22121B]'
                        : 'bg-[#261624] text-[#CDB7A6] hover:bg-[#352032]'
                    }`}
                  >
                    {t.icon}
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scrollable Tab Controls */}
          <div className="flex-1 overflow-y-auto p-2.5">
            <LookLabPanels
              tab={tab}
              config={config}
              onPatch={(patch) => patchRoomLookConfig(patch)}
              onReplace={(next) => replaceRoomLookConfig(next)}
              worldNumber={worldNumber}
              onChangeWorld={setWorldNumber}
              showTables={showTables}
              onToggleTables={setShowTables}
              showStations={showStations}
              onToggleStations={setShowStations}
              showActors={showActors}
              onToggleActors={setShowActors}
              castShowcase={castShowcase}
              onToggleCastShowcase={setCastShowcase}
              labVis={labVis}
              onPatchLabVis={(patch) => patchRoomLookLabVisibility(patch)}
              refImageUrl={refImageUrl}
              refMode={refMode}
              refSplitPct={refSplitPct}
              refGhostAlpha={refGhostAlpha}
              onChangeRefMode={setRefMode}
              onChangeRefSplitPct={setRefSplitPct}
              onChangeRefGhostAlpha={setRefGhostAlpha}
              onUploadRefImage={() => fileInputRef.current?.click()}
              onClearRefImage={() => {
                if (refImageUrl) URL.revokeObjectURL(refImageUrl);
                setRefImageUrl(null);
              }}
              userPresets={userPresets}
              onSaveUserPreset={handleSaveUserPreset}
              onDeleteUserPreset={handleDeleteUserPreset}
            />
          </div>
        </aside>
      )}
    </div>
  );
};
