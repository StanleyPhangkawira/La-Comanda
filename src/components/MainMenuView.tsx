import React, { useRef, useState } from 'react';
import { LevelConfig, PlayerProgressState, StarDifficulty, GameScreen } from '../types/game';
import { CAMPAIGN_LEVELS, CURRICULUM_STEPS, WORLDS } from '../data/curriculum';
import { CURRICULUM_TOPICS } from '../data/topics';
import { ALMANAC_CATALOG } from '../data/vocabCatalog';
import {
  exportProgressJson,
  getTotalStars,
  getWorldStars,
  importProgressJson,
  isWorldUnlocked,
} from '../utils/progressStorage';
import { VoxelCustomerSVG } from './VoxelCustomerSVG';
import { soundFX } from '../utils/sound';
import {
  Play,
  Map as MapIcon,
  BookOpen,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  Music,
  UtensilsCrossed,
  ChevronRight,
  RotateCcw,
  Coins,
  ShoppingBag,
  Download,
  Upload,
} from 'lucide-react';

interface MainMenuViewProps {
  progress: PlayerProgressState;
  playableLevel: LevelConfig;
  selectedDifficulty: StarDifficulty;
  onSelectDifficulty: (diff: StarDifficulty) => void;
  onStartPlayableShift: () => void;
  onOpenShop: () => void;
  onNavigate: (screen: Exclude<GameScreen, 'MAIN_MENU' | 'PLAYING'>) => void;
  onResetProgress: () => void;
  onImportProgress: (imported: PlayerProgressState) => void;
  isMusicMuted: boolean;
  isSfxMuted: boolean;
  onToggleMusicMute: () => void;
  onToggleSfxMute: () => void;
}

export const MainMenuView: React.FC<MainMenuViewProps> = ({
  progress,
  playableLevel,
  selectedDifficulty,
  onSelectDifficulty,
  onStartPlayableShift,
  onOpenShop,
  onNavigate,
  onResetProgress,
  onImportProgress,
  isMusicMuted,
  isSfxMuted,
  onToggleMusicMute,
  onToggleSfxMute,
}) => {
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [backupFeedback, setBackupFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExportBackup = () => {
    const json = exportProgressJson(progress);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `la-comanda-backup-${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setBackupFeedback({ ok: true, text: 'Backup exported!' });
  };

  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const result = importProgressJson(content);
      if (result.ok) {
        onImportProgress(result.state);
        setBackupFeedback({ ok: true, text: 'Progress restored from backup!' });
      } else {
        setBackupFeedback({ ok: false, text: result.error });
      }
    };
    reader.onerror = () => {
      setBackupFeedback({ ok: false, text: 'Could not read selected file.' });
    };
    reader.readAsText(file);
  };

  const totalStars = getTotalStars(progress.starsByShift);
  const maxStars = CAMPAIGN_LEVELS.length * 3;
  const clearedCount = Object.keys(progress.starsByShift).length;
  const almanacPct = Math.round((progress.discoveredWordIds.length / ALMANAC_CATALOG.length) * 100);
  const activeWorld =
    WORLDS.find((w) => w.worldNumber === playableLevel.sector) || WORLDS[0];
  const activeWorldStars = getWorldStars(activeWorld.worldNumber, progress.starsByShift);

  const paceOptions: Array<{ diff: StarDifficulty; label: string; sub: string }> = [
    { diff: 1, label: '1★ Relaxed', sub: 'Calm service' },
    { diff: 2, label: '2★ Busy', sub: 'Steady rush' },
    { diff: 3, label: '3★ Rush', sub: 'Peak dinner' },
  ];

  return (
    <div className="min-h-screen bg-[#2A1824] text-[#FFFDF7] flex flex-col justify-between relative overflow-x-hidden select-none">
      {/* Subtle Warm Ambient Pattern & Pendant Lighting */}
      <div
        className="absolute inset-0 opacity-[0.07] pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(#F7BA55 2px, transparent 2px)',
          backgroundSize: '34px 34px',
        }}
      />
      <div className="absolute -top-40 left-1/4 w-[520px] h-[520px] rounded-full bg-[#F7BA55]/12 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 right-1/5 w-[480px] h-[480px] rounded-full bg-[#78C8BE]/10 blur-3xl pointer-events-none" />

      {/* Top Game Title Bar */}
      <header className="relative z-10 w-full max-w-[1200px] mx-auto px-4 sm:px-8 pt-5 pb-2 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-b from-[#FDE68A] via-[#F7BA55] to-[#E59835] shadow-[0_5px_0_#9A571A,inset_0_2px_0_rgba(255,255,255,0.65)] flex items-center justify-center text-[#2A1824] shrink-0">
            <UtensilsCrossed className="w-5 h-5" />
          </div>
          <span className="font-display font-bold text-2xl tracking-tight text-[#FDE68A] drop-shadow-[0_2px_0_#1D0F18] whitespace-nowrap">
            La Comanda
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="px-3.5 py-2 rounded-xl bg-gradient-to-b from-[#492C3C] to-[#341E2B] shadow-[0_4px_0_#1E1018,inset_0_1.5px_0_rgba(255,255,255,0.12)] font-mono font-bold text-xs text-[#FDE68A] flex items-center gap-1.5 tabular-nums whitespace-nowrap">
            <Coins className="w-3.5 h-3.5 text-[#F7BA55]" />
            <span>{progress.tips.toLocaleString()} Tips</span>
          </div>

          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              onToggleMusicMute();
            }}
            className={`px-3.5 py-2 rounded-xl font-display font-bold text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all active:translate-y-[3px] active:shadow-[0_1px_0_#1E1018] ${
              isMusicMuted
                ? 'bg-gradient-to-b from-[#3E2533] to-[#2F1A26] text-[#C8B28E] shadow-[0_4px_0_#1A0D14,inset_0_1.5px_0_rgba(255,255,255,0.08)]'
                : 'bg-gradient-to-b from-[#5E3E4D] to-[#482D3B] text-[#FDE68A] hover:brightness-110 shadow-[0_4px_0_#24131D,inset_0_1.5px_0_rgba(255,255,255,0.18)]'
            }`}
            aria-label={isMusicMuted ? 'Unmute background music' : 'Mute background music'}
          >
            <Music className="w-3.5 h-3.5" />
            <span>{isMusicMuted ? 'Music Off' : 'Music On'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onToggleSfxMute();
              if (isSfxMuted) {
                setTimeout(() => soundFX.playUiClick(), 20);
              }
            }}
            className={`px-3.5 py-2 rounded-xl font-display font-bold text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all active:translate-y-[3px] active:shadow-[0_1px_0_#1E1018] ${
              isSfxMuted
                ? 'bg-gradient-to-b from-[#3E2533] to-[#2F1A26] text-[#C8B28E] shadow-[0_4px_0_#1A0D14,inset_0_1.5px_0_rgba(255,255,255,0.08)]'
                : 'bg-gradient-to-b from-[#5E3E4D] to-[#482D3B] text-[#BCECE3] hover:brightness-110 shadow-[0_4px_0_#24131D,inset_0_1.5px_0_rgba(255,255,255,0.18)]'
            }`}
            aria-label={isSfxMuted ? 'Unmute sound effects' : 'Mute sound effects'}
          >
            {isSfxMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>{isSfxMuted ? 'SFX Off' : 'SFX On'}</span>
          </button>
        </div>
      </header>

      {/* Main 2-Column Bistro Title Stage */}
      <main className="relative z-10 w-full max-w-[1200px] mx-auto px-4 sm:px-8 py-4 my-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* LEFT STAGE: Lineless 2.5D Bistro Counter Diorama + Hero Play */}
          <section className="lg:col-span-7 cozy-slab-plum rounded-[34px] p-3.5 flex flex-col">
            <div className="cozy-slab-cream rounded-[26px] p-5 sm:p-7 flex-1 flex flex-col justify-between gap-5 text-[#2A1824]">
              {/* Illustrated Lineless 2.5D Bistro Counter Vignette */}
              <div className="relative rounded-2xl bg-[#341E2B] shadow-[0_5px_0_#DFD1B8,inset_0_3px_10px_rgba(18,8,15,0.45)] overflow-hidden">
                <svg
                  viewBox="0 0 640 230"
                  className="w-full h-auto block"
                  aria-label="Cozy Spanish bistro counter scene"
                >
                  <defs>
                    <pattern id="menuCheckeredFloor" width="48" height="48" patternUnits="userSpaceOnUse">
                      <rect x="0" y="0" width="24" height="24" fill="#F8C262" />
                      <rect x="24" y="0" width="24" height="24" fill="#EEAA42" />
                      <rect x="0" y="24" width="24" height="24" fill="#EEAA42" />
                      <rect x="24" y="24" width="24" height="24" fill="#F8C262" />
                    </pattern>
                    <pattern id="menuTealCounter" width="40" height="40" patternUnits="userSpaceOnUse">
                      <rect x="0" y="0" width="20" height="20" fill="#82D4CA" />
                      <rect x="20" y="0" width="20" height="20" fill="#6BBAB0" />
                      <rect x="0" y="20" width="20" height="20" fill="#6BBAB0" />
                      <rect x="20" y="20" width="20" height="20" fill="#82D4CA" />
                    </pattern>
                    <linearGradient id="menuWallGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#5B3A4B" />
                      <stop offset="100%" stopColor="#412735" />
                    </linearGradient>
                    <linearGradient id="menuWindowGlow" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#FFFBEB" />
                      <stop offset="100%" stopColor="#FDE68A" />
                    </linearGradient>
                  </defs>

                  {/* Back Wall & Recessed 2.5D Baseboard + Floor */}
                  <rect x="0" y="0" width="640" height="145" fill="url(#menuWallGrad)" />
                  <rect x="0" y="128" width="640" height="12" fill="#2E1B26" />
                  <rect x="0" y="138" width="640" height="92" fill="url(#menuCheckeredFloor)" />
                  {/* Soft wall cast shadow onto floor */}
                  <rect x="0" y="138" width="640" height="14" fill="#3B2331" opacity="0.22" />

                  {/* Warm Recessed Bistro Window (Lineless 2.5D) */}
                  <rect x="34" y="20" width="174" height="96" rx="16" fill="#2A1824" opacity="0.45" />
                  <rect x="36" y="22" width="170" height="92" rx="14" fill="#6E495A" />
                  <rect x="42" y="27" width="158" height="82" rx="10" fill="url(#menuWindowGlow)" />
                  <rect x="46" y="31" width="72" height="74" rx="7" fill="#FFFDF4" opacity="0.72" />
                  <rect x="124" y="31" width="72" height="74" rx="7" fill="#FFFDF4" opacity="0.58" />
                  {/* Window sill lip */}
                  <rect x="30" y="108" width="182" height="11" rx="5.5" fill="#8C5F42" />
                  <rect x="30" y="108" width="182" height="4" rx="2" fill="#B4815E" />

                  {/* Awning Stripes over Counter (Lineless 2.5D overhang + shadow) */}
                  <rect x="236" y="28" width="384" height="10" rx="5" fill="#2A1824" opacity="0.26" />
                  {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                    <g key={i}>
                      <rect
                        x={236 + i * 48}
                        y="0"
                        width="48"
                        height="33"
                        rx="7"
                        fill={i % 2 === 0 ? '#B83747' : '#D9CCBA'}
                      />
                      <rect
                        x={236 + i * 48}
                        y="0"
                        width="48"
                        height="26"
                        rx="7"
                        fill={i % 2 === 0 ? '#E45767' : '#FFFDF7'}
                      />
                    </g>
                  ))}

                  {/* Hanging Pendant Lamps (Lineless) */}
                  {[295, 495].map((lx, idx) => (
                    <g key={idx}>
                      <rect x={lx - 2} y="28" width="4" height="34" fill="#2A1824" />
                      <ellipse cx={lx} cy="79" rx="16" ry="6" fill="#FFF7D6" />
                      <path
                        d={`M ${lx - 22} 78 Q ${lx} 54 ${lx + 22} 78 Z`}
                        fill="#F7BA55"
                      />
                      <path
                        d={`M ${lx - 15} 72 Q ${lx} 58 ${lx + 15} 72 Z`}
                        fill="#FDE68A"
                        opacity="0.75"
                      />
                    </g>
                  ))}

                  {/* Chalkboard Menu on Back Wall (Lineless Wood Frame) */}
                  <rect x="330" y="51" width="128" height="72" rx="12" fill="#2A1824" opacity="0.35" />
                  <rect x="330" y="47" width="128" height="72" rx="12" fill="#9A5B32" />
                  <rect x="336" y="53" width="116" height="60" rx="8" fill="#1E4438" />
                  <text x="394" y="75" textAnchor="middle" fill="#FDE68A" fontSize="13.5" fontWeight="700" fontFamily="Fredoka, sans-serif">
                    MENÚ DEL DÍA
                  </text>
                  <rect x="350" y="86" width="88" height="3.5" rx="1.75" fill="#78C8BE" opacity="0.75" />
                  <rect x="358" y="98" width="72" height="3.5" rx="1.75" fill="#FFFDF7" opacity="0.55" />

                  {/* Kitchen Pass Counter (Lineless 2.5D Extruded Block + Floor Shadow) */}
                  <rect x="242" y="130" width="380" height="54" rx="16" fill="#2A1824" opacity="0.24" />
                  <rect x="235" y="114" width="380" height="58" rx="16" fill="#3B2331" />
                  <rect x="235" y="114" width="380" height="47" rx="16" fill="#523443" />
                  <rect x="242" y="118" width="366" height="33" rx="12" fill="#469A90" />
                  <rect x="242" y="118" width="366" height="29" rx="12" fill="url(#menuTealCounter)" />

                  {/* Sizzling Skillet on Pass */}
                  <g transform="translate(310, 129)">
                    <ellipse cx="3" cy="6" rx="22" ry="11" fill="#2A1824" opacity="0.32" />
                    <ellipse cx="0" cy="4" rx="21" ry="11" fill="#334155" />
                    <ellipse cx="0" cy="1.5" rx="18" ry="9" fill="#475569" />
                    <rect x="16" y="-1" width="18" height="5" rx="2.5" fill="#A66138" />
                    <ellipse cx="-3" cy="1.5" rx="9" ry="5" fill="#F4A340" />
                    <circle cx="4" cy="0.5" r="3" fill="#E45767" />
                    <g className="animate-steam-rise">
                      <path d="M -5 -10 Q -8 -18 -3 -24" fill="none" stroke="#FFFDF7" strokeWidth="2.5" strokeLinecap="round" />
                      <path d="M 5 -9 Q 8 -17 3 -23" fill="none" stroke="#FFFDF7" strokeWidth="2.5" strokeLinecap="round" />
                    </g>
                  </g>

                  {/* Ceramic Plates on Pass */}
                  <g transform="translate(415, 130)">
                    <ellipse cx="2" cy="6" rx="18" ry="9" fill="#2A1824" opacity="0.25" />
                    <ellipse cx="0" cy="4" rx="18" ry="9" fill="#DFD1B8" />
                    <ellipse cx="0" cy="2" rx="17" ry="8" fill="#FFFDF7" />
                    <ellipse cx="0" cy="1.5" rx="10" ry="5" fill="#F7BA55" />
                    <circle cx="-3" cy="0.5" r="2.5" fill="#2E856E" />
                  </g>

                  {/* Brass Service Bell */}
                  <g transform="translate(495, 131)">
                    <ellipse cx="2" cy="7" rx="14" ry="6" fill="#2A1824" opacity="0.28" />
                    <ellipse cx="0" cy="5" rx="14" ry="6" fill="#9A571A" />
                    <path d="M -11 3 C -11 -9 11 -9 11 3 Z" fill="#F7BA55" />
                    <path d="M -7 1 C -6 -5 2 -6 4 -1 Z" fill="#FDE68A" opacity="0.7" />
                    <circle cx="0" cy="-7" r="2.5" fill="#FFFDF7" />
                  </g>

                  {/* Café Regulars Seated at Foreground Table */}
                  <g transform="translate(120, 178)">
                    <ellipse cx="6" cy="15" rx="70" ry="20" fill="#2A1824" opacity="0.22" />
                    <VoxelCustomerSVG x={-48} y={-14} variant={3} facing="right" served={false} isCurrentTarget={true} seatIndex={0} />
                    <VoxelCustomerSVG x={48} y={-14} variant={5} facing="left" served={true} isCurrentTarget={false} seatIndex={1} />
                    {/* Lineless 2.5D Extruded Tabletop */}
                    <rect x="-36" y="-8" width="72" height="36" rx="14" fill="#9A6842" />
                    <rect x="-36" y="-12" width="72" height="35" rx="14" fill="#DFD1B8" />
                    <rect x="-33" y="-10" width="66" height="29" rx="12" fill="#FFFDF7" />
                    <ellipse cx="-12" cy="5" rx="9" ry="5.5" fill="#EFE4D2" />
                    <circle cx="-12" cy="4" r="4" fill="#6F4E37" />
                    <ellipse cx="14" cy="6" rx="10" ry="6" fill="#E8DCC8" />
                    <ellipse cx="14" cy="4.5" rx="9.5" ry="5.2" fill="#FFFDF7" />
                    <ellipse cx="14" cy="4" rx="6" ry="3.2" fill="#F4A340" />
                  </g>
                </svg>
              </div>

              {/* Title + Clean Unboxed Metadata */}
              <div className="space-y-2">
                <div className="text-xs font-display font-bold uppercase tracking-wider text-[#8C5B38]">
                  Everyday Spanish · CEFR A2 · {WORLDS.length} Worlds · {CAMPAIGN_LEVELS.length} Shifts
                </div>
                <h1 className="text-4xl sm:text-5xl font-display font-bold text-[#2A1824] tracking-tight leading-none text-balance">
                  La Comanda
                </h1>
                <p className="text-sm sm:text-base font-semibold text-[#5E3E4D] max-w-xl leading-relaxed">
                  Seat guests at color-matched tables, answer Spanish orders, chain Chef &amp; Server deliveries, and upgrade your bistro from zero words to A2 mastery.
                </p>
              </div>

              {/* Pace Selector + Primary Play Button */}
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-3 gap-3">
                  {paceOptions.map((opt) => {
                    const isSel = selectedDifficulty === opt.diff;
                    return (
                      <button
                        key={opt.diff}
                        type="button"
                        onClick={() => {
                          soundFX.playUiClick();
                          onSelectDifficulty(opt.diff);
                        }}
                        className={`px-3.5 py-2.5 rounded-2xl text-left transition-all cursor-pointer active:translate-y-[3px] ${
                          isSel
                            ? 'bg-gradient-to-b from-[#5A3A4A] to-[#412836] text-[#FFFDF7] shadow-[0_5px_0_#24131D,inset_0_2px_0_rgba(255,255,255,0.16)] active:shadow-[0_2px_0_#24131D]'
                            : 'bg-gradient-to-b from-[#F8EFE0] to-[#EADBC2] text-[#3D2432] hover:brightness-[1.02] shadow-[0_5px_0_#C9B390,inset_0_2px_0_rgba(255,255,255,0.8)] active:shadow-[0_2px_0_#C9B390]'
                        }`}
                      >
                        <div className={`font-display font-bold text-sm whitespace-nowrap ${isSel ? 'text-[#FDE68A]' : 'text-[#2A1824]'}`}>
                          {opt.label}
                        </div>
                        <div className={`text-[11px] font-semibold truncate ${isSel ? 'text-[#E8D8C0]' : 'text-[#694656]'}`}>
                          {opt.sub}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiNode();
                    onStartPlayableShift();
                  }}
                  className="w-full py-4 px-6 rounded-2xl bg-gradient-to-b from-[#39A086] via-[#2E856E] to-[#246E5A] hover:brightness-105 text-white font-display font-bold text-xl shadow-[0_7px_0_#17473B,0_12px_22px_rgba(23,71,59,0.32),inset_0_2px_0_rgba(255,255,255,0.35)] active:shadow-[0_2px_0_#17473B] active:translate-y-[5px] transition-all flex items-center justify-between gap-3 cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <Play className="w-6 h-6 fill-current shrink-0" />
                    <span>
                      {clearedCount > 0 ? `Play Shift ${playableLevel.levelNumber}` : 'Start Shift 1'}
                    </span>
                  </span>
                  <span className="text-xs sm:text-sm font-mono font-bold text-[#BCECE3] whitespace-nowrap">
                    {playableLevel.title.replace(/^Shift \d+ · /, '')}
                  </span>
                </button>
              </div>
            </div>
          </section>

          {/* RIGHT PANEL: Bistro Navigation & Duolingo-Inspired Faceted Stat Plaques */}
          <aside className="lg:col-span-5 flex flex-col gap-4 justify-between">
            {/* Vibrant Faceted Stat Cards */}
            <div className="cozy-slab-plum rounded-[30px] p-3">
              <div className="grid grid-cols-2 gap-3">
                {/* Service Stars Plaque */}
                <div className="relative overflow-hidden rounded-[20px] p-4 bg-gradient-to-br from-[#F7BA55] via-[#EA9A35] to-[#C86E22] text-[#2A1824] shadow-[0_5px_0_#8C4712,inset_0_2px_0_rgba(255,255,255,0.5)]">
                  <div className="absolute -right-4 -top-4 w-16 h-16 rounded-full bg-white/20 pointer-events-none" />
                  <div className="text-[11px] font-display font-extrabold uppercase tracking-wider text-[#542806]">
                    Service Stars
                  </div>
                  <div className="text-2xl font-display font-extrabold text-[#2A1824] font-mono tabular-nums flex items-center gap-1.5 mt-1">
                    <Star className="w-5 h-5 fill-[#FFFBEB] text-[#FFFBEB] drop-shadow-[0_2px_0_#9A571A]" />
                    <span>
                      {totalStars} / {maxStars}
                    </span>
                  </div>
                  <div className="mt-2.5 h-2.5 rounded-full bg-[#6E350B]/35 overflow-hidden p-[2px]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#FFFBEB] to-[#FEF3C7] transition-all duration-300"
                      style={{ width: `${Math.round((totalStars / maxStars) * 100)}%` }}
                    />
                  </div>
                </div>

                {/* Word Almanac Plaque */}
                <div className="relative overflow-hidden rounded-[20px] p-4 bg-gradient-to-br from-[#83D6CB] via-[#4FB4A7] to-[#2E856E] text-[#0D2E26] shadow-[0_5px_0_#195042,inset_0_2px_0_rgba(255,255,255,0.45)]">
                  <div className="absolute -right-4 -top-4 w-16 h-16 rounded-full bg-white/20 pointer-events-none" />
                  <div className="text-[11px] font-display font-extrabold uppercase tracking-wider text-[#0F382F]">
                    Word Almanac
                  </div>
                  <div className="text-2xl font-display font-extrabold text-[#0B2821] font-mono tabular-nums flex items-center gap-1.5 mt-1">
                    <BookOpen className="w-5 h-5 text-[#E8FCF8] drop-shadow-[0_2px_0_#1B5648]" />
                    <span>
                      {progress.discoveredWordIds.length} / {ALMANAC_CATALOG.length}
                    </span>
                  </div>
                  <div className="mt-2.5 h-2.5 rounded-full bg-[#114236]/35 overflow-hidden p-[2px]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#F0FDF9] to-[#BCECE3] transition-all duration-300"
                      style={{ width: `${almanacPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Map-Like Campaign Board Launcher */}
            <button
              type="button"
              onClick={() => {
                soundFX.playUiNode();
                onNavigate('CAMPAIGN');
              }}
              className="group cozy-slab-plum hover:brightness-105 rounded-[30px] p-3 transition-all text-left cursor-pointer active:translate-y-[3px]"
            >
              <div className="bg-gradient-to-b from-[#FFF5DF] to-[#FBE8BF] text-[#2A1824] rounded-[22px] p-5 shadow-[0_5px_0_#D8A656,inset_0_2px_0_rgba(255,255,255,0.85)] space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-b from-[#FDE68A] to-[#F59E0B] shadow-[0_4px_0_#B45309,inset_0_2px_0_rgba(255,255,255,0.6)] flex items-center justify-center text-[#2A1824] shrink-0">
                      <MapIcon className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="text-xs font-display font-bold uppercase tracking-wider text-[#9A571A]">
                        Campaign Board · {WORLDS.length} Worlds
                      </div>
                      <h2 className="text-xl font-display font-bold text-[#2A1824] leading-tight">
                        {CAMPAIGN_LEVELS.length}-Shift Service Map
                      </h2>
                    </div>
                  </div>
                  <ChevronRight className="w-6 h-6 text-[#9A571A] group-hover:translate-x-1 transition-transform shrink-0" />
                </div>

                {/* Mini World Progress Dots Preview */}
                <div className="pt-2.5 border-t-2 border-dashed border-[#E4C998] flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {WORLDS.map((w) => {
                      const unlocked = isWorldUnlocked(w.worldNumber, progress.starsByShift);
                      const isCurr = w.worldNumber === activeWorld.worldNumber;
                      return (
                        <span
                          key={w.worldNumber}
                          className={`w-6 h-6 rounded-full font-mono font-bold text-[11px] flex items-center justify-center ${
                            isCurr
                              ? 'bg-[#2E856E] text-white shadow-[0_2px_0_#17473B]'
                              : unlocked
                              ? 'bg-[#F7BA55] text-[#2A1824] shadow-[0_2px_0_#9A571A]'
                              : 'bg-[#E7D5B8] text-[#8C6275]'
                          }`}
                        >
                          {w.worldNumber}
                        </span>
                      );
                    })}
                  </div>
                  <span className="text-xs font-mono font-bold text-[#5E3E4D] whitespace-nowrap">
                    W{activeWorld.worldNumber}: {activeWorldStars}/30★
                  </span>
                </div>
              </div>
            </button>

            {/* Secondary Game Modes & Bistro Shop */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5">
              <div className="grid grid-cols-2 gap-3.5">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    onOpenShop();
                  }}
                  className="p-4 rounded-2xl bg-gradient-to-b from-[#FEF6D8] to-[#FCE59E] hover:brightness-[1.03] text-[#4A2B0A] shadow-[0_6px_0_#C9832B,inset_0_2px_0_rgba(255,255,255,0.85)] active:shadow-[0_2px_0_#C9832B] active:translate-y-[4px] transition-all flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="text-left min-w-0">
                    <div className="flex items-center gap-1.5 font-display font-bold text-base leading-tight whitespace-nowrap">
                      <ShoppingBag className="w-4 h-4 text-[#B45309] shrink-0" />
                      <span>Bistro Shop</span>
                    </div>
                    <div className="text-xs font-mono font-bold text-[#8D4B28] mt-0.5 truncate">
                      {progress.tips.toLocaleString()} Tips
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 shrink-0 text-[#8D4B28]" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    onNavigate('ALMANAC');
                  }}
                  className="p-4 rounded-2xl bg-gradient-to-b from-[#E7F8F3] to-[#C8ECE3] hover:brightness-[1.03] text-[#143D33] shadow-[0_6px_0_#469A90,inset_0_2px_0_rgba(255,255,255,0.85)] active:shadow-[0_2px_0_#469A90] active:translate-y-[4px] transition-all flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="text-left min-w-0">
                    <div className="flex items-center gap-1.5 font-display font-bold text-base leading-tight whitespace-nowrap">
                      <BookOpen className="w-4 h-4 text-[#2E856E] shrink-0" />
                      <span>Almanac</span>
                    </div>
                    <div className="text-xs font-semibold text-[#2E6F5E] mt-0.5 truncate">
                      {progress.discoveredWordIds.length}/{ALMANAC_CATALOG.length} words
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 shrink-0 text-[#2E856E]" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    onNavigate('STEPS');
                  }}
                  className="p-4 rounded-2xl bg-gradient-to-b from-[#FFFDF7] to-[#F3E8D4] hover:brightness-[1.02] text-[#2A1824] shadow-[0_6px_0_#B79F79,inset_0_2px_0_rgba(255,255,255,0.9)] active:shadow-[0_2px_0_#B79F79] active:translate-y-[4px] transition-all flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="text-left">
                    <div className="flex items-center gap-1.5 font-display font-bold text-base leading-tight">
                      <Sparkles className="w-4 h-4 text-[#C97544] shrink-0" />
                      <span>{CURRICULUM_TOPICS.length} Topics</span>
                    </div>
                    <div className="text-xs font-semibold text-[#694656] mt-0.5">Real-life situations</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    onNavigate('CODEX');
                  }}
                  className="p-4 rounded-2xl bg-gradient-to-b from-[#FFFDF7] to-[#F3E8D4] hover:brightness-[1.02] text-[#2A1824] shadow-[0_6px_0_#B79F79,inset_0_2px_0_rgba(255,255,255,0.9)] active:shadow-[0_2px_0_#B79F79] active:translate-y-[4px] transition-all flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="text-left">
                    <div className="flex items-center gap-1.5 font-display font-bold text-base leading-tight">
                      <BookOpen className="w-4 h-4 text-[#2E856E] shrink-0" />
                      <span>Recipes</span>
                    </div>
                    <div className="text-xs font-semibold text-[#694656] mt-0.5">{CURRICULUM_STEPS.length} grammar guides</div>
                  </div>
                </button>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="relative z-10 w-full max-w-[1200px] mx-auto px-4 sm:px-8 pb-5 pt-2 flex flex-wrap items-center justify-between gap-3 text-xs font-display font-bold text-[#C8B28E]">
        <div className="flex flex-wrap items-center gap-2">
          <span>Shifts Cleared: {clearedCount} / {CAMPAIGN_LEVELS.length}</span>
          <span aria-hidden="true">·</span>
          <span>Music: Bossa Town, Quaint Bistro & Wooden Inn (CC0)</span>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {backupFeedback && (
            <span className={backupFeedback.ok ? 'text-[#83D6CB]' : 'text-rose-300'}>
              {backupFeedback.text}
            </span>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={handleImportFileChange}
          />
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              handleExportBackup();
            }}
            className="inline-flex items-center gap-1 hover:text-[#FDE68A] underline cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Backup</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              fileInputRef.current?.click();
            }}
            className="inline-flex items-center gap-1 hover:text-[#FDE68A] underline cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import Backup</span>
          </button>

          {!confirmingReset ? (
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setConfirmingReset(true);
              }}
              className="inline-flex items-center gap-1 hover:text-[#FDE68A] underline cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Progress</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiBack();
                  onResetProgress();
                  setConfirmingReset(false);
                }}
                className="text-rose-300 hover:text-rose-200 underline cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.playUiClick();
                  setConfirmingReset(false);
                }}
                className="text-[#E8D8C0] hover:text-white underline cursor-pointer"
              >
                Cancel
              </button>
            </span>
          )}
        </div>
      </footer>
    </div>
  );
};
